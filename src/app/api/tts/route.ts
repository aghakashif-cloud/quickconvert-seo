import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

const MAX_SCRIPT_CHARS = 2500;
const CHUNK_TIMEOUT_MS = 12000;

const ALLOWED_SE_VOICES = new Set([
  "Brian",
  "Amy",
  "Emma",
  "Matthew",
  "Joanna",
  "Joey",
  "Salli",
  "Kimberly",
  "Justin",
  "Russell",
  "Nicole",
  "Raveena",
  "Aditi",
  "Miguel",
  "Lucia",
  "Celine",
  "Mathieu",
  "Hans",
  "Marlene",
  "Zeina",
  "Filiz",
  "Ricardo",
]);

function splitIntoChunks(text: string, maxLen: number): string[] {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return [];

  const sentences = cleaned.match(/[^.!?؟۔]+[.!?؟۔]*|\S+/g) || [cleaned];
  const chunks: string[] = [];
  let current = "";

  for (const rawSentence of sentences) {
    const sentence = rawSentence.trim();
    if (!sentence) continue;

    if ((current + " " + sentence).trim().length <= maxLen) {
      current = (current + " " + sentence).trim();
    } else {
      if (current) chunks.push(current);
      if (sentence.length <= maxLen) {
        current = sentence;
      } else {
        // Hard-wrap very long sentences cleanly on spaces
        const words = sentence.split(" ");
        let wordBuf = "";
        for (const word of words) {
          if ((wordBuf + " " + word).trim().length <= maxLen) {
            wordBuf = (wordBuf + " " + word).trim();
          } else {
            if (wordBuf) chunks.push(wordBuf);
            wordBuf = word.slice(0, maxLen);
          }
        }
        current = wordBuf;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

async function fetchWithTimeout(
  url: string,
  headers: Record<string, string>,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      method: "GET",
      headers,
      signal: controller.signal,
      cache: "no-store",
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchStreamElementsMp3(
  text: string,
  voice: string
): Promise<Uint8Array> {
  const chunks = splitIntoChunks(text, 300);
  const buffers: Uint8Array[] = [];

  for (const chunk of chunks) {
    const url = `https://api.streamelements.com/kappa/v2/speech?voice=${encodeURIComponent(
      voice
    )}&text=${encodeURIComponent(chunk)}`;

    const res = await fetchWithTimeout(
      url,
      {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Referer: "https://streamelements.com/",
        Accept: "audio/mpeg, audio/*;q=0.9, */*;q=0.8",
      },
      CHUNK_TIMEOUT_MS
    );

    if (!res.ok) {
      throw new Error(`StreamElements TTS returned HTTP ${res.status}`);
    }

    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("audio") && !contentType.includes("octet-stream")) {
      throw new Error("StreamElements TTS did not return an audio stream.");
    }

    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.byteLength < 100) {
      throw new Error("StreamElements TTS returned an empty audio chunk.");
    }
    buffers.push(bytes);
  }

  return concatUint8Arrays(buffers);
}

async function fetchGoogleTranslateMp3(
  text: string,
  lang: string
): Promise<Uint8Array> {
  const safeLang = /^[a-z]{2}(-[A-Z]{2})?$/.test(lang) ? lang : "en-US";
  const chunks = splitIntoChunks(text, 180);
  const buffers: Uint8Array[] = [];

  for (const chunk of chunks) {
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(
      safeLang
    )}&q=${encodeURIComponent(chunk)}`;

    const res = await fetchWithTimeout(
      url,
      {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Referer: "https://translate.google.com/",
        Accept: "audio/mpeg, audio/*;q=0.9, */*;q=0.8",
      },
      CHUNK_TIMEOUT_MS
    );

    if (!res.ok) {
      throw new Error(`Google TTS returned HTTP ${res.status}`);
    }

    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.byteLength < 100) {
      throw new Error("Google TTS returned an empty audio chunk.");
    }
    buffers.push(bytes);
  }

  return concatUint8Arrays(buffers);
}

function concatUint8Arrays(arrays: Uint8Array[]): Uint8Array {
  const totalLength = arrays.reduce((sum, arr) => sum + arr.byteLength, 0);
  const merged = new Uint8Array(totalLength);
  let offset = 0;
  for (const arr of arrays) {
    merged.set(arr, offset);
    offset += arr.byteLength;
  }
  return merged;
}

export async function POST(req: NextRequest) {
  try {
    let body: {
      text?: string;
      voice?: string;
      lang?: string;
      provider?: "streamelements" | "google";
    };

    try {
      body = (await req.json()) as typeof body;
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const rawText = typeof body.text === "string" ? body.text.trim() : "";
    if (!rawText) {
      return NextResponse.json(
        { error: "Please enter a script to convert into speech." },
        { status: 400 }
      );
    }

    if (rawText.length > MAX_SCRIPT_CHARS) {
      return NextResponse.json(
        {
          error: `Script is too long (${rawText.length} characters). Please keep it under ${MAX_SCRIPT_CHARS} characters per generation.`,
        },
        { status: 400 }
      );
    }

    const requestedVoice =
      typeof body.voice === "string" && ALLOWED_SE_VOICES.has(body.voice)
        ? body.voice
        : "Brian";
    const requestedLang =
      typeof body.lang === "string" && body.lang.trim()
        ? body.lang.trim()
        : "en-US";
    const preferredProvider =
      body.provider === "google" ? "google" : "streamelements";

    let mp3Bytes: Uint8Array | null = null;
    let usedProvider = preferredProvider;
    let lastErr: unknown = null;

    if (preferredProvider === "streamelements") {
      try {
        mp3Bytes = await fetchStreamElementsMp3(rawText, requestedVoice);
        usedProvider = "streamelements";
      } catch (seErr) {
        lastErr = seErr;
        // Seamless automatic fallback to Google TTS if StreamElements is temporarily busy
        try {
          mp3Bytes = await fetchGoogleTranslateMp3(rawText, requestedLang);
          usedProvider = "google";
        } catch (gErr) {
          lastErr = gErr;
        }
      }
    } else {
      try {
        mp3Bytes = await fetchGoogleTranslateMp3(rawText, requestedLang);
        usedProvider = "google";
      } catch (gErr) {
        lastErr = gErr;
      }
    }

    if (!mp3Bytes || mp3Bytes.byteLength === 0) {
      console.error("TTS generation failed across providers:", lastErr);
      return NextResponse.json(
        {
          error:
            "The free Text-to-Speech service is temporarily busy. Please try again in a few seconds or choose another voice.",
        },
        { status: 502 }
      );
    }

    return new NextResponse(Buffer.from(mp3Bytes), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Length": String(mp3Bytes.byteLength),
        "Content-Disposition": 'inline; filename="ai-voiceover.mp3"',
        "Cache-Control": "no-store",
        "X-TTS-Provider": usedProvider,
      },
    });
  } catch (error: unknown) {
    console.error("TTS API Route Error:", error);
    return NextResponse.json(
      {
        error:
          "Failed to generate voiceover audio. Please check your script and try again.",
      },
      { status: 500 }
    );
  }
}
