import { NextRequest, NextResponse } from "next/server";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

const MAX_SCRIPT_CHARS = 2000;
const CHUNK_TIMEOUT_MS = 35000;
const DAILY_IP_LIMIT = Math.max(
  1,
  Number.parseInt(process.env.TTS_DAILY_IP_LIMIT || "20", 10) || 20
);
const MAX_TRACKED_IPS = 5000;

interface DailyIpRecord {
  day: string;
  count: number;
}

// Per-instance daily IP rate limit store (resets automatically each UTC day)
const dailyIpUsage = new Map<string, DailyIpRecord>();

function getUtcDayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getClientIp(req: NextRequest): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  return "unknown";
}

function checkAndIncrementDailyIpLimit(ip: string): {
  allowed: boolean;
  remaining: number;
  resetSeconds: number;
} {
  const today = getUtcDayKey();

  // Prune stale days if map grows large
  if (dailyIpUsage.size > MAX_TRACKED_IPS) {
    for (const [k, rec] of dailyIpUsage.entries()) {
      if (rec.day !== today) dailyIpUsage.delete(k);
    }
  }

  const now = new Date();
  const nextUtcMidnight = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1
  );
  const resetSeconds = Math.max(
    60,
    Math.ceil((nextUtcMidnight - now.getTime()) / 1000)
  );

  const existing = dailyIpUsage.get(ip);
  if (!existing || existing.day !== today) {
    dailyIpUsage.set(ip, { day: today, count: 1 });
    return { allowed: true, remaining: DAILY_IP_LIMIT - 1, resetSeconds };
  }

  if (existing.count >= DAILY_IP_LIMIT) {
    return { allowed: false, remaining: 0, resetSeconds };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, DAILY_IP_LIMIT - existing.count),
    resetSeconds,
  };
}

/**
 * Verified Microsoft Edge Neural voices (free, natural Male & Female voices across languages).
 */
const ALLOWED_EDGE_VOICES = new Set([
  // Urdu
  "ur-PK-AsadNeural",
  "ur-PK-UzmaNeural",
  "ur-IN-SalmanNeural",
  "ur-IN-GulNeural",
  // Hindi
  "hi-IN-MadhurNeural",
  "hi-IN-SwaraNeural",
  // Arabic
  "ar-SA-HamedNeural",
  "ar-SA-ZariyahNeural",
  "ar-EG-ShakirNeural",
  "ar-EG-SalmaNeural",
  // English
  "en-US-GuyNeural",
  "en-US-AriaNeural",
  "en-US-ChristopherNeural",
  "en-US-JennyNeural",
  "en-GB-RyanNeural",
  "en-GB-SoniaNeural",
  "en-AU-WilliamNeural",
  "en-AU-NatashaNeural",
  "en-IN-PrabhatNeural",
  "en-IN-NeerjaNeural",
  // Spanish
  "es-ES-AlvaroNeural",
  "es-ES-ElviraNeural",
  "es-MX-JorgeNeural",
  "es-MX-DaliaNeural",
  // Additional languages for AI Voiceover tool
  "fr-FR-HenriNeural",
  "fr-FR-DeniseNeural",
  "de-DE-ConradNeural",
  "de-DE-KatjaNeural",
  "tr-TR-AhmetNeural",
  "tr-TR-EmelNeural",
  "pt-BR-AntonioNeural",
  "pt-BR-FranciscaNeural",
]);

/**
 * Maps legacy StreamElements / Polly short names (e.g. Brian, Amy) to equivalent
 * Edge Neural Male/Female voices so existing callers continue working with real genders.
 */
const LEGACY_VOICE_TO_EDGE: Record<string, string> = {
  Brian: "en-GB-RyanNeural",
  Matthew: "en-US-GuyNeural",
  Joey: "en-US-ChristopherNeural",
  Justin: "en-US-GuyNeural",
  Russell: "en-AU-WilliamNeural",
  Amy: "en-GB-SoniaNeural",
  Emma: "en-GB-SoniaNeural",
  Joanna: "en-US-AriaNeural",
  Salli: "en-US-JennyNeural",
  Kimberly: "en-US-AriaNeural",
  Nicole: "en-AU-NatashaNeural",
  Raveena: "en-IN-NeerjaNeural",
  Aditi: "hi-IN-SwaraNeural",
  Zeina: "ar-SA-ZariyahNeural",
  Miguel: "es-ES-AlvaroNeural",
  Lucia: "es-ES-ElviraNeural",
  Mathieu: "fr-FR-HenriNeural",
  Celine: "fr-FR-DeniseNeural",
  Hans: "de-DE-ConradNeural",
  Marlene: "de-DE-KatjaNeural",
  Filiz: "tr-TR-EmelNeural",
  Ricardo: "pt-BR-AntonioNeural",
};

const LANG_DEFAULT_EDGE_VOICE: Record<string, string> = {
  ur: "ur-PK-AsadNeural",
  hi: "hi-IN-MadhurNeural",
  ar: "ar-SA-HamedNeural",
  en: "en-US-GuyNeural",
  "en-US": "en-US-GuyNeural",
  "en-GB": "en-GB-RyanNeural",
  es: "es-ES-AlvaroNeural",
};

/**
 * Defensively strips SRT sequence numbers, timecodes (00:00:01,000 --> 00:00:04,500),
 * bracketed timestamps ([00:01]), arrows, and Whisper control tokens so the TTS
 * voice NEVER reads timestamps or SRT formatting out loud.
 */
function sanitizeSpokenText(input: string): string {
  const lines = input.replace(/\r\n/g, "\n").split("\n");
  const cleanedLines: string[] = [];

  for (const rawLine of lines) {
    let line = rawLine.trim();
    if (!line) continue;

    // Skip pure SRT cue index lines (e.g. "1", "23")
    if (/^\d{1,5}$/.test(line)) continue;

    // Skip SRT timestamp range lines (e.g. "00:00:01,200 --> 00:00:04,500")
    if (
      /^\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d{1,3})?\s*(?:-->|->|→|-)\s*\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d{1,3})?$/.test(
        line
      )
    ) {
      continue;
    }

    // Remove inline timestamps, arrows, and Whisper special tokens
    line = line
      .replace(/<\|[^|]*\|>/g, " ")
      .replace(
        /\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d{1,3})?\s*(?:-->|->|→)\s*\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d{1,3})?/g,
        " "
      )
      .replace(/[\[(]\s*\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d{1,3})?\s*[\])]/g, " ")
      .replace(/\b\d{2}:\d{2}:\d{2}[.,]\d{3}\b/g, " ")
      .replace(/-->|->|→/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    if (line) cleanedLines.push(line);
  }

  return cleanedLines.join(" ").replace(/\s+/g, " ").trim();
}

function escapeXmlForSsml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function splitIntoChunks(text: string, maxLen: number): string[] {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return [];

  const sentences = cleaned.match(/[^.!?؟۔।]+[.!?؟۔।]*|\S+/g) || [cleaned];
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

function resolveEdgeVoice(requestedVoice: string, requestedLang: string): string {
  if (ALLOWED_EDGE_VOICES.has(requestedVoice)) {
    return requestedVoice;
  }
  if (LEGACY_VOICE_TO_EDGE[requestedVoice]) {
    return LEGACY_VOICE_TO_EDGE[requestedVoice];
  }
  const baseLang = requestedLang.split("-")[0].toLowerCase();
  return (
    LANG_DEFAULT_EDGE_VOICE[requestedLang] ||
    LANG_DEFAULT_EDGE_VOICE[baseLang] ||
    "en-US-GuyNeural"
  );
}

async function synthesizeEdgeChunkOnce(
  chunkText: string,
  voiceName: string
): Promise<Uint8Array> {
  const tts = new MsEdgeTTS({ enableLogger: false });
  try {
    await tts.setMetadata(
      voiceName,
      OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
    );

    const safeText = escapeXmlForSsml(chunkText);
    const { audioStream } = tts.toStream(safeText);

    const buffers: Buffer[] = [];
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error("Edge TTS synthesis timed out."));
      }, CHUNK_TIMEOUT_MS);

      audioStream.on("data", (chunk: Buffer) => {
        buffers.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      });
      audioStream.on("end", () => {
        clearTimeout(timer);
        resolve();
      });
      audioStream.on("error", (err: Error) => {
        clearTimeout(timer);
        reject(err);
      });
    });

    const combined = Buffer.concat(buffers);
    if (combined.byteLength < 100) {
      throw new Error("Edge TTS returned empty audio.");
    }
    return new Uint8Array(combined);
  } finally {
    try {
      tts.close();
    } catch {
      // ignore close error
    }
  }
}

async function fetchEdgeNeuralMp3(
  text: string,
  voiceName: string
): Promise<Uint8Array> {
  // Synthesize the full paragraph in ONE continuous neural stream whenever under 5000 chars
  // so playback is completely smooth without unnatural mid-sentence splices.
  const chunks = text.length <= 5000 ? [text] : splitIntoChunks(text, 4500);
  const buffers: Uint8Array[] = [];

  for (const chunk of chunks) {
    let lastError: unknown = null;
    let synthesized: Uint8Array | null = null;

    // Retry once on transient WebSocket close / clock-skew handshake
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        synthesized = await synthesizeEdgeChunkOnce(chunk, voiceName);
        break;
      } catch (err) {
        lastError = err;
        if (attempt < 2) {
          await new Promise((r) => setTimeout(r, 250));
        }
      }
    }

    if (!synthesized) {
      throw lastError || new Error("Edge Neural TTS failed.");
    }
    buffers.push(synthesized);
  }

  return concatUint8Arrays(buffers);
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

export async function POST(req: NextRequest) {
  try {
    const clientIp = getClientIp(req);
    const rateCheck = checkAndIncrementDailyIpLimit(clientIp);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error: `Daily voiceover limit reached (${DAILY_IP_LIMIT} requests per IP per day). Please try again tomorrow.`,
        },
        {
          status: 429,
          headers: {
            "Cache-Control": "no-store",
            "Retry-After": String(rateCheck.resetSeconds),
            "X-RateLimit-Limit": String(DAILY_IP_LIMIT),
            "X-RateLimit-Remaining": "0",
          },
        }
      );
    }

    let body: {
      text?: string;
      voice?: string;
      lang?: string;
      provider?: "edge" | "streamelements" | "google";
    };

    try {
      body = (await req.json()) as typeof body;
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const rawText = typeof body.text === "string" ? body.text : "";
    const cleanedText = sanitizeSpokenText(rawText);

    if (!cleanedText) {
      return NextResponse.json(
        { error: "Please provide spoken text to convert into speech." },
        { status: 400 }
      );
    }

    if (cleanedText.length > MAX_SCRIPT_CHARS) {
      return NextResponse.json(
        {
          error: `Script is too long (${cleanedText.length} characters). Please keep it under ${MAX_SCRIPT_CHARS} characters per generation.`,
        },
        { status: 400 }
      );
    }

    const queryVoice = req.nextUrl.searchParams.get("voice")?.trim() || "";
    const queryLang = req.nextUrl.searchParams.get("lang")?.trim() || "";

    const requestedLang =
      queryLang ||
      (typeof body.lang === "string" && body.lang.trim()
        ? body.lang.trim()
        : "en-US");
    const requestedVoice =
      queryVoice ||
      (typeof body.voice === "string" && body.voice.trim()
        ? body.voice.trim()
        : "");
    const edgeVoice = resolveEdgeVoice(requestedVoice, requestedLang);

    let mp3Bytes: Uint8Array | null = null;
    let usedProvider = "edge-neural";
    let lastErr: unknown = null;

    // Primary: Microsoft Edge Neural TTS (supports true Male & Female voices for Urdu, Hindi, Arabic, English, Spanish)
    try {
      mp3Bytes = await fetchEdgeNeuralMp3(cleanedText, edgeVoice);
      usedProvider = "edge-neural";
    } catch (edgeErr) {
      lastErr = edgeErr;
      // Seamless automatic fallback to Google Translate TTS if Edge TTS is temporarily unreachable
      try {
        mp3Bytes = await fetchGoogleTranslateMp3(cleanedText, requestedLang);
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
        "X-TTS-Voice": edgeVoice,
        "X-RateLimit-Limit": String(DAILY_IP_LIMIT),
        "X-RateLimit-Remaining": String(rateCheck.remaining),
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
