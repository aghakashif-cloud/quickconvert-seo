import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

const REQUEST_TIMEOUT_MS = 12000;
const MAX_CHUNKS = 150;
const MAX_TOTAL_CHARS = 25000;

const SUPPORTED_LANG_REGEX = /^[a-z]{2}(-[A-Z]{2})?$/;

function sanitizeLang(code: string | undefined, fallback: string): string {
  if (!code) return fallback;
  const trimmed = code.trim();
  if (trimmed === "auto") return "auto";
  if (SUPPORTED_LANG_REGEX.test(trimmed)) return trimmed;
  const base = trimmed.slice(0, 2).toLowerCase();
  return /^[a-z]{2}$/.test(base) ? base : fallback;
}

async function fetchWithTimeout(
  url: string,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      method: "GET",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "application/json, text/plain, */*",
      },
      signal: controller.signal,
      cache: "no-store",
    });
  } finally {
    clearTimeout(timer);
  }
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

/**
 * Primary free translation API: MyMemory (no API key required, 500 chars max per query).
 */
async function translateViaMyMemory(
  text: string,
  sourceLang: string,
  targetLang: string
): Promise<string> {
  const effectiveSource = sourceLang === "auto" ? "en" : sourceLang;
  const langPair = `${effectiveSource}|${targetLang}`;
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
    text
  )}&langpair=${encodeURIComponent(langPair)}`;

  const res = await fetchWithTimeout(url, REQUEST_TIMEOUT_MS);
  if (!res.ok) {
    throw new Error(`MyMemory returned HTTP ${res.status}`);
  }

  const data = (await res.json()) as {
    responseStatus?: number | string;
    responseData?: { translatedText?: string };
    responseDetails?: string;
  };

  const statusNum = Number(data.responseStatus ?? 200);
  const translated = data.responseData?.translatedText?.trim() || "";

  if (
    statusNum !== 200 ||
    !translated ||
    translated.toUpperCase().includes("MYMEMORY WARNING") ||
    translated.toUpperCase().includes("QUERY LENGTH LIMIT EXCEEDED")
  ) {
    throw new Error(
      data.responseDetails || "MyMemory quota or translation warning"
    );
  }

  return decodeHtmlEntities(translated);
}

/**
 * Free fallback translation endpoint when MyMemory hits rate/length limits.
 */
async function translateViaGooglePublic(
  text: string,
  sourceLang: string,
  targetLang: string
): Promise<string> {
  const sl = sourceLang === "auto" ? "auto" : sourceLang;
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
    sl
  )}&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(text)}`;

  const res = await fetchWithTimeout(url, REQUEST_TIMEOUT_MS);
  if (!res.ok) {
    throw new Error(`Fallback translator returned HTTP ${res.status}`);
  }

  const data = (await res.json()) as unknown;
  if (!Array.isArray(data) || !Array.isArray(data[0])) {
    throw new Error("Unexpected translation payload");
  }

  const parts: string[] = [];
  for (const segment of data[0] as unknown[]) {
    if (Array.isArray(segment) && typeof segment[0] === "string") {
      parts.push(segment[0]);
    }
  }

  const combined = parts.join("").trim();
  if (!combined) {
    throw new Error("Empty translation returned");
  }
  return combined;
}

async function translateSegment(
  text: string,
  sourceLang: string,
  targetLang: string
): Promise<{ translated: string; provider: "mymemory" | "fallback" }> {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) {
    return { translated: "", provider: "mymemory" };
  }

  // MyMemory enforces a ~500-char limit per request
  if (cleaned.length <= 450 && sourceLang !== "auto") {
    try {
      const translated = await translateViaMyMemory(
        cleaned,
        sourceLang,
        targetLang
      );
      return { translated, provider: "mymemory" };
    } catch {
      // Automatically fall back without failing the user's job
    }
  }

  const translated = await translateViaGooglePublic(
    cleaned,
    sourceLang,
    targetLang
  );
  return { translated, provider: "fallback" };
}

export async function POST(req: NextRequest) {
  try {
    let body: {
      chunks?: string[];
      text?: string;
      sourceLang?: string;
      targetLang?: string;
    };

    try {
      body = (await req.json()) as typeof body;
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const targetLang = sanitizeLang(body.targetLang, "");
    if (!targetLang || targetLang === "auto") {
      return NextResponse.json(
        { error: "Please choose a valid target language (e.g., ur, hi, ar, en, es)." },
        { status: 400 }
      );
    }

    const sourceLang = sanitizeLang(body.sourceLang, "en");

    const inputChunks: string[] = Array.isArray(body.chunks)
      ? body.chunks.map((c) => (typeof c === "string" ? c.trim() : ""))
      : typeof body.text === "string"
      ? [body.text.trim()]
      : [];

    if (inputChunks.length === 0 || inputChunks.every((c) => !c)) {
      return NextResponse.json(
        { error: "No text chunks provided for translation." },
        { status: 400 }
      );
    }

    if (inputChunks.length > MAX_CHUNKS) {
      return NextResponse.json(
        {
          error: `Too many subtitle segments in one batch (${inputChunks.length}). Maximum is ${MAX_CHUNKS}.`,
        },
        { status: 400 }
      );
    }

    const totalChars = inputChunks.reduce((sum, c) => sum + c.length, 0);
    if (totalChars > MAX_TOTAL_CHARS) {
      return NextResponse.json(
        {
          error: `Total transcript length (${totalChars} chars) exceeds the ${MAX_TOTAL_CHARS}-character limit per request.`,
        },
        { status: 400 }
      );
    }

    // Short-circuit when source and target language match
    if (sourceLang !== "auto" && sourceLang === targetLang) {
      return NextResponse.json({
        translatedChunks: inputChunks,
        translatedText: inputChunks.filter(Boolean).join(" "),
        provider: "passthrough",
      });
    }

    // Translate with bounded concurrency (3 parallel requests) to preserve strict order & speed
    const results: string[] = new Array(inputChunks.length).fill("");
    let usedProvider: "mymemory" | "fallback" = "mymemory";
    const concurrency = 3;

    for (let i = 0; i < inputChunks.length; i += concurrency) {
      const slice = inputChunks.slice(i, i + concurrency);
      const batchOut = await Promise.all(
        slice.map(async (chunk) => {
          if (!chunk) return "";
          const { translated, provider } = await translateSegment(
            chunk,
            sourceLang,
            targetLang
          );
          if (provider === "fallback") {
            usedProvider = "fallback";
          }
          return translated;
        })
      );
      for (let j = 0; j < batchOut.length; j++) {
        results[i + j] = batchOut[j];
      }
    }

    return NextResponse.json({
      translatedChunks: results,
      translatedText: results.filter(Boolean).join(" ").trim(),
      provider: usedProvider,
    });
  } catch (error: unknown) {
    console.error("Translate API Error:", error);
    return NextResponse.json(
      {
        error:
          "Translation service is temporarily busy. Please try again in a few seconds.",
      },
      { status: 502 }
    );
  }
}
