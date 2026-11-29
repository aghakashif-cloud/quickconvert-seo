import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

const CANDIDATE_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.0-flash",
  "gemini-2.0-flash-lite",
  "gemini-1.5-flash",
  "gemini-3-flash-preview",
];

const MAX_TRANSCRIPT_CHARS = 14000;
const GEMINI_TOTAL_TIMEOUT_MS = 50000; // 50s AbortController timeout so Vercel never abruptly kills the connection with HTML
const PER_CALL_TIMEOUT_MS = 18000;

interface ViralClipResult {
  startTime: number;
  endTime: number;
  reason: string;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cleanAndParseJson(rawText: string): Partial<ViralClipResult> {
  // Strip any markdown code fences (```json ... ```) before calling JSON.parse()
  const cleaned = rawText
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  try {
    return JSON.parse(cleaned) as Partial<ViralClipResult>;
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(
        cleaned.slice(firstBrace, lastBrace + 1)
      ) as Partial<ViralClipResult>;
    }
    throw new Error("Gemini returned invalid JSON.");
  }
}

function sanitizeViralSegment(
  rawStart: unknown,
  rawEnd: unknown,
  rawReason: unknown,
  maxDuration: number
): ViralClipResult {
  const safeMax = maxDuration > 0 ? Number(maxDuration.toFixed(2)) : 300;
  const parsedStart = Number(rawStart);
  const parsedEnd = Number(rawEnd);

  let start =
    Number.isFinite(parsedStart) && parsedStart >= 0 ? parsedStart : 0;
  let end =
    Number.isFinite(parsedEnd) && parsedEnd > 0
      ? Math.min(safeMax, parsedEnd)
      : Math.min(safeMax, start + 45);

  if (end <= start) {
    start = 0;
    end = Math.min(safeMax, 45);
  }

  // Enforce practical 30-60s viral clip bounds when the source video is long enough
  const segLen = end - start;
  if (safeMax >= 35) {
    if (segLen > 62) {
      end = Math.min(safeMax, start + 60);
    } else if (segLen < 25) {
      const targetLen = Math.min(45, safeMax);
      if (start + targetLen <= safeMax) {
        end = start + targetLen;
      } else {
        end = safeMax;
        start = Math.max(0, safeMax - targetLen);
      }
    }
  } else {
    start = Math.max(0, Math.min(start, Math.max(0, safeMax - 3)));
    end = Math.min(safeMax, Math.max(end, Math.min(safeMax, start + 15)));
  }

  const reason =
    typeof rawReason === "string" && rawReason.trim().length > 0
      ? rawReason.trim()
      : "High-energy spoken segment with a clear hook and strong standalone value for short-form viewers.";

  return {
    startTime: Number(start.toFixed(2)),
    endTime: Number(end.toFixed(2)),
    reason,
  };
}

export async function POST(req: NextRequest) {
  const overallController = new AbortController();
  const overallTimer = setTimeout(
    () => overallController.abort(),
    GEMINI_TOTAL_TIMEOUT_MS
  );

  try {
    let body: {
      timestampedTranscript?: string;
      videoDurationSeconds?: number;
    };

    try {
      body = (await req.json()) as {
        timestampedTranscript?: string;
        videoDurationSeconds?: number;
      };
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const { timestampedTranscript, videoDurationSeconds = 0 } = body;

    if (
      !timestampedTranscript ||
      typeof timestampedTranscript !== "string" ||
      !timestampedTranscript.trim()
    ) {
      return NextResponse.json(
        {
          error:
            "Please provide a timestamped transcript so AI can find the most engaging viral segment.",
        },
        { status: 400 }
      );
    }

    const rawEnvKey =
      process.env.GEMINI_API_KEY &&
      process.env.GEMINI_API_KEY !== "your_gemini_api_key_here"
        ? process.env.GEMINI_API_KEY
        : process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    const apiKey = rawEnvKey?.trim();

    if (!apiKey || apiKey === "your_gemini_api_key_here") {
      return NextResponse.json(
        {
          error:
            "Server configuration error: GEMINI_API_KEY is not configured in the server environment.",
        },
        { status: 500 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    const duration =
      typeof videoDurationSeconds === "number" && videoDurationSeconds > 0
        ? Number(videoDurationSeconds.toFixed(2))
        : 0;

    // Trim oversized transcripts to keep Gemini response latency fast
    const trimmedTranscript = timestampedTranscript
      .trim()
      .slice(0, MAX_TRANSCRIPT_CHARS);

    const promptText = `You are a viral content expert. Analyze this transcript and find the most engaging 30-60 second segment. Return ONLY a JSON object with startTime and endTime (in seconds) and a reason for choosing this part.

CONSTRAINTS:
- Analyzed video duration: ${duration > 0 ? `${duration} seconds` : "infer from timestamps"}.
- startTime and endTime MUST be numeric values in seconds with 0 <= startTime < endTime${
      duration > 0 ? ` <= ${duration}` : ""
    }.
- Target clip length: between 30 and 60 seconds (or the strongest complete highlight if the entire video is shorter than 35 seconds).
- Start cleanly at the beginning of a hook or sentence and end cleanly at a natural punchline or takeaway.
- Explain clearly in "reason" why this exact segment will hook viewers on YouTube Shorts, TikTok, or Instagram Reels.

TIMESTAMPED TRANSCRIPT:
"""
${trimmedTranscript}
"""`;

    let lastError: unknown = null;

    // Strict try...catch around Gemini API calls so we ALWAYS return pure JSON
    try {
      for (const modelName of CANDIDATE_MODELS) {
        if (overallController.signal.aborted) {
          throw new Error("Gemini analysis timed out after 50 seconds.");
        }

        for (let attempt = 1; attempt <= 2; attempt++) {
          if (overallController.signal.aborted) {
            throw new Error("Gemini analysis timed out after 50 seconds.");
          }

          const callController = new AbortController();
          const onOverallAbort = () => callController.abort();
          overallController.signal.addEventListener("abort", onOverallAbort, {
            once: true,
          });
          const callTimer = setTimeout(
            () => callController.abort(),
            PER_CALL_TIMEOUT_MS
          );

          try {
            const response = await ai.models.generateContent({
              model: modelName,
              contents: [{ role: "user", parts: [{ text: promptText }] }],
              // In @google/genai, config.responseMimeType is the strict JSON generationConfig equivalent
              config: {
                temperature: 0.3,
                responseMimeType: "application/json",
                responseSchema: {
                  type: Type.OBJECT,
                  properties: {
                    startTime: {
                      type: Type.NUMBER,
                      description:
                        "Start time in seconds of the most engaging 30-60 second viral segment.",
                    },
                    endTime: {
                      type: Type.NUMBER,
                      description:
                        "End time in seconds of the most engaging 30-60 second viral segment.",
                    },
                    reason: {
                      type: Type.STRING,
                      description:
                        "Clear explanation of why this segment makes a strong viral short-form clip.",
                    },
                  },
                  required: ["startTime", "endTime", "reason"],
                },
                abortSignal: callController.signal,
              },
            });

            const text = response.text;
            if (!text) throw new Error("Empty response from Gemini API.");

            const parsed = cleanAndParseJson(text);
            const sanitized = sanitizeViralSegment(
              parsed.startTime,
              parsed.endTime,
              parsed.reason,
              duration
            );

            return NextResponse.json({
              ...sanitized,
              modelUsed: modelName,
            });
          } catch (err: unknown) {
            lastError = err;
            const errMsg = err instanceof Error ? err.message : String(err);
            const isOverloaded =
              errMsg.includes("503") ||
              errMsg.includes("UNAVAILABLE") ||
              errMsg.includes("high demand") ||
              errMsg.includes("429");
            const isNotFound =
              errMsg.includes("404") || errMsg.includes("NOT_FOUND");

            if (isNotFound) break;
            if (isOverloaded && attempt === 1 && !overallController.signal.aborted) {
              await sleep(800);
              continue;
            }
            break;
          } finally {
            clearTimeout(callTimer);
            overallController.signal.removeEventListener(
              "abort",
              onOverallAbort
            );
          }
        }
      }
    } catch (geminiErr: unknown) {
      console.error("Gemini Viral Clip Analysis Failed:", geminiErr);
      return NextResponse.json(
        { error: "AI failed to analyze the clip. Please try again." },
        { status: 500 }
      );
    }

    console.error("All Gemini models failed for viral clip:", lastError);
    return NextResponse.json(
      { error: "AI failed to analyze the clip. Please try again." },
      { status: 500 }
    );
  } catch (error: unknown) {
    console.error("Generate Viral Clip API Error:", error);
    return NextResponse.json(
      { error: "AI failed to analyze the clip. Please try again." },
      { status: 500 }
    );
  } finally {
    clearTimeout(overallTimer);
  }
}
