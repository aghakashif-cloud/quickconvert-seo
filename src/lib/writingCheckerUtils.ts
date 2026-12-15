export const MAX_WRITING_CHECKER_CHARS = 10_000;

export const AI_DISCLAIMER_TEXT =
  "This tool measures style and readability. It cannot tell whether text was written by a human or an AI.";

export const FILLER_PHRASES: readonly string[] = [
  "in today's world",
  "it is important to note",
  "in conclusion",
  "delve into",
  "tapestry",
  "testament",
  "navigate the landscape",
  "furthermore",
  "moreover",
  "at the end of the day",
  "needless to say",
  "in summary",
  "ultimately",
  "crucial",
  "pivotal",
];

const STOP_WORDS = new Set([
  "the", "a", "an", "is", "are", "was", "were", "be", "been", "being", "am",
  "and", "or", "but", "nor", "so", "yet", "to", "of", "in", "on", "at", "for",
  "with", "by", "from", "as", "into", "about", "like", "through", "after",
  "over", "between", "out", "against", "during", "without", "before", "under",
  "around", "among", "it", "its", "this", "that", "these", "those", "i", "me",
  "my", "myself", "we", "our", "ours", "us", "you", "your", "yours", "he",
  "him", "his", "she", "her", "hers", "they", "them", "their", "theirs",
  "what", "which", "who", "whom", "whose", "where", "when", "why", "how",
  "all", "any", "both", "each", "few", "more", "most", "other", "some", "such",
  "no", "not", "only", "own", "same", "than", "too", "very", "just", "can",
  "will", "would", "should", "could", "may", "might", "must", "shall", "have",
  "has", "had", "having", "do", "does", "did", "doing", "if", "then", "else",
  "because", "while", "until", "up", "down", "off", "above", "below", "there",
  "here", "again", "further", "once", "also", "even", "still", "well", "back",
  "now", "way", "into", "onto", "upon", "per", "via", "don't", "doesn't",
  "didn't", "won't", "wouldn't", "can't", "couldn't", "shouldn't", "isn't",
  "aren't", "wasn't", "weren't", "it's", "that's", "there's", "i'm", "you're",
  "we're", "they're", "i've", "you've", "we've", "they've",
]);

const IRREGULAR_PARTICIPLES = [
  "known", "seen", "done", "given", "taken", "made", "written", "spoken",
  "chosen", "broken", "built", "bought", "brought", "caught", "drawn",
  "driven", "eaten", "fallen", "felt", "found", "forgotten", "forgiven",
  "frozen", "gotten", "grown", "heard", "held", "hidden", "hit", "kept",
  "laid", "led", "left", "lent", "lost", "meant", "met", "paid", "put",
  "read", "ridden", "risen", "run", "said", "sent", "set", "shaken", "shown",
  "shut", "sung", "sat", "slept", "sold", "spent", "stood", "stolen", "struck",
  "sworn", "taught", "thought", "thrown", "told", "understood", "worn", "won",
  "begun", "bent", "bound", "bitten", "blown", "borne", "dealt", "dug", "fed",
  "fought", "flown", "forbidden", "hung", "hurt", "lit", "proven", "sought",
  "shot", "shrunk", "sunk", "slid", "split", "spread", "strung", "swept",
  "swollen", "torn", "woken", "woven", "wound",
];

// Matches auxiliary (is/are/was/were/be/been/being/am) + optional adverb + past participle
const PASSIVE_VOICE_REGEX = new RegExp(
  `\\b(?:is|are|was|were|be|been|being|am)\\s+(?:(?:not|never|always|often|usually|already|easily|widely|frequently|commonly|quickly|slowly|carefully|clearly|directly|actively|currently|recently|being)\\s+)?(?:[a-z]+ed|${IRREGULAR_PARTICIPLES.join("|")})\\b`,
  "gi"
);

export interface RepeatedWordItem {
  word: string;
  count: number;
}

export interface FillerPhraseMatch {
  phrase: string;
  count: number;
}

export interface SentenceVarietyStats {
  shortCount: number; // < 12 words
  mediumCount: number; // 12 - 20 words
  longCount: number; // > 20 words
  shortPct: number;
  mediumPct: number;
  longPct: number;
  label: string;
  tip: string;
}

export interface WritingAnalysisResult {
  charCount: number;
  wordCount: number;
  sentenceCount: number;
  syllableCount: number;
  fleschReadingEase: number;
  fleschLabel: string;
  fleschTone: "emerald" | "cyan" | "amber" | "rose";
  fleschTip: string;
  fleschKincaidGrade: number;
  gradeLabel: string;
  gradeTip: string;
  avgSentenceLength: number;
  avgSentenceTip: string;
  sentenceVariety: SentenceVarietyStats;
  topRepeatedWords: RepeatedWordItem[];
  repeatedWordsTip: string;
  fillerPhrases: FillerPhraseMatch[];
  fillerPhraseTotal: number;
  fillerPhrasesTip: string;
  passiveSentenceCount: number;
  passiveMatchCount: number;
  passiveVoicePct: number;
  passiveVoiceTip: string;
}

/**
 * Extracts word tokens, preserving contractions like "today's" or "don't".
 */
export function extractWords(text: string): string[] {
  const normalized = text.replace(/[\u2018\u2019]/g, "'");
  const matches = normalized.match(/[a-zA-Z0-9]+(?:'[a-zA-Z0-9]+)*/g);
  return matches ? matches : [];
}

/**
 * Splits text into sentences while protecting common English abbreviations.
 */
export function extractSentences(text: string): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];

  // Temporarily protect common abbreviations so periods inside them don't split sentences
  const protectedText = trimmed.replace(
    /\b(Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc|e\.g|i\.e|U\.S|U\.K)\./gi,
    (m) => m.replace(/\./g, "__DOT__")
  );

  const rawChunks = protectedText
    .split(/(?:[.!?]+(?:\s+|$)|\n{2,})/)
    .map((s) => s.replace(/__DOT__/g, ".").trim())
    .filter((s) => extractWords(s).length > 0);

  if (rawChunks.length === 0 && extractWords(trimmed).length > 0) {
    return [trimmed];
  }
  return rawChunks;
}

/**
 * Heuristic English syllable counter for Flesch readability formulas.
 */
export function countWordSyllables(rawWord: string): number {
  const clean = rawWord.toLowerCase().replace(/[^a-z]/g, "");
  if (!clean) return 0;
  if (clean.length <= 3) return 1;

  let word = clean;
  // Remove silent trailing -es, -ed (unless preceded by t/d), or silent -e (unless consonant + le)
  if (word.endsWith("es") && !/(?:s|sh|ch|x|z|c|g)es$/.test(word)) {
    word = word.slice(0, -2);
  } else if (word.endsWith("ed") && !/(?:t|d)ed$/.test(word)) {
    word = word.slice(0, -2);
  } else if (word.endsWith("e") && !/[^aeiouy]le$/.test(word)) {
    word = word.slice(0, -1);
  }

  const vowelGroups = word.match(/[aeiouy]+/g);
  let count = vowelGroups ? vowelGroups.length : 1;

  // Add syllable for vowel hiatus pairs pronounced as two syllables (e.g., "create", "idea", "radio")
  const hiatusMatches = word.match(/(?:ia|io|eo|ua|uo|iu)/g);
  if (hiatusMatches) {
    count += hiatusMatches.length;
  }

  return Math.max(1, count);
}

export function getFleschReadabilityMeta(score: number): {
  label: string;
  tone: "emerald" | "cyan" | "amber" | "rose";
  tip: string;
} {
  if (score >= 80) {
    return {
      label: "Very Easy",
      tone: "emerald",
      tip: "Clear and conversational—easy for almost any reader to scan quickly.",
    };
  }
  if (score >= 70) {
    return {
      label: "Easy",
      tone: "emerald",
      tip: "Very accessible flow; ideal for blog posts, emails, and landing pages.",
    };
  }
  if (score >= 60) {
    return {
      label: "Standard",
      tone: "cyan",
      tip: "Solid general-audience readability; shorten a few multi-syllable words to make it even punchier.",
    };
  }
  if (score >= 50) {
    return {
      label: "Fairly Difficult",
      tone: "amber",
      tip: "Swap complex multi-syllable words for simpler equivalents and break up dense lines.",
    };
  }
  if (score >= 30) {
    return {
      label: "Difficult",
      tone: "amber",
      tip: "Aim for a 60–70 score by shortening long sentences and replacing jargon with plain words.",
    };
  }
  return {
    label: "Very Difficult",
    tone: "rose",
    tip: "Text is very dense—split long sentences over 20 words and simplify technical phrasing.",
  };
}

export function getGradeLevelMeta(grade: number): {
  label: string;
  tip: string;
} {
  if (grade <= 6) {
    return {
      label: "Elementary (Grade 1–6)",
      tip: "Very accessible reading level—great for broad consumer audiences.",
    };
  }
  if (grade <= 9) {
    return {
      label: "Middle School (Grade 7–9)",
      tip: "Sweet spot for web articles, newsletters, and marketing copy.",
    };
  }
  if (grade <= 12) {
    return {
      label: "High School (Grade 10–12)",
      tip: "Readable for educated readers; trim complex clauses if targeting a general web audience.",
    };
  }
  return {
    label: "College / Academic (Grade 13+)",
    tip: "Target Grade 7–9 for online content by shortening sentences and choosing everyday words.",
  };
}

/**
 * Runs complete 100% client-side style and readability analysis on up to 10,000 characters.
 */
export function analyzeWriting(rawText: string): WritingAnalysisResult {
  const clipped = rawText.slice(0, MAX_WRITING_CHECKER_CHARS);
  const charCount = clipped.length;
  const words = extractWords(clipped);
  const wordCount = words.length;
  const sentences = extractSentences(clipped);
  const sentenceCount = sentences.length;

  if (wordCount === 0 || sentenceCount === 0) {
    return {
      charCount,
      wordCount: 0,
      sentenceCount: 0,
      syllableCount: 0,
      fleschReadingEase: 0,
      fleschLabel: "No Text",
      fleschTone: "cyan",
      fleschTip: "Paste or type at least one complete sentence to calculate readability.",
      fleschKincaidGrade: 0,
      gradeLabel: "N/A",
      gradeTip: "Enter a paragraph to see the estimated US grade reading level.",
      avgSentenceLength: 0,
      avgSentenceTip: "Aim for an average of 12–18 words per sentence for smooth reading.",
      sentenceVariety: {
        shortCount: 0,
        mediumCount: 0,
        longCount: 0,
        shortPct: 0,
        mediumPct: 0,
        longPct: 0,
        label: "No Sentences",
        tip: "Mix short punchy sentences with medium ones.",
      },
      topRepeatedWords: [],
      repeatedWordsTip: "Analyze a longer draft to spot overused content words.",
      fillerPhrases: [],
      fillerPhraseTotal: 0,
      fillerPhrasesTip: "Remove generic phrases to sound more direct.",
      passiveSentenceCount: 0,
      passiveMatchCount: 0,
      passiveVoicePct: 0,
      passiveVoiceTip: "Use active voice for stronger clarity.",
    };
  }

  // Syllables
  let syllableCount = 0;
  for (const w of words) {
    const s = countWordSyllables(w);
    syllableCount += s > 0 ? s : 1;
  }

  const wordsPerSentence = wordCount / sentenceCount;
  const syllablesPerWord = syllableCount / wordCount;

  // Exact Flesch formulas
  const rawFlesch =
    206.835 - 1.015 * wordsPerSentence - 84.6 * syllablesPerWord;
  const fleschReadingEase = Math.round(rawFlesch * 10) / 10;
  const fleschMeta = getFleschReadabilityMeta(fleschReadingEase);

  const rawGrade =
    0.39 * wordsPerSentence + 11.8 * syllablesPerWord - 15.59;
  const fleschKincaidGrade = Math.max(0, Math.round(rawGrade * 10) / 10);
  const gradeMeta = getGradeLevelMeta(fleschKincaidGrade);

  const avgSentenceLength = Math.round(wordsPerSentence * 10) / 10;
  const avgSentenceTip =
    avgSentenceLength > 20
      ? "Try splitting sentences over 20 words to make your points easier to scan."
      : avgSentenceLength < 8 && sentenceCount >= 3
      ? "Very choppy rhythm—combine a few short thoughts into medium sentences for smoother flow."
      : "Healthy average sentence length for clear, scannable writing.";

  // Sentence length variety
  let shortCount = 0;
  let mediumCount = 0;
  let longCount = 0;
  for (const s of sentences) {
    const wc = extractWords(s).length;
    if (wc < 12) shortCount++;
    else if (wc <= 20) mediumCount++;
    else longCount++;
  }
  const shortPct = Math.round((shortCount / sentenceCount) * 100);
  const mediumPct = Math.round((mediumCount / sentenceCount) * 100);
  const longPct = Math.max(0, 100 - shortPct - mediumPct);

  const bucketsUsed = [shortCount, mediumCount, longCount].filter((c) => c > 0).length;
  let varietyLabel = "Balanced Variety";
  let varietyTip = "Great rhythm—your mix of sentence lengths keeps readers engaged.";
  if (longPct >= 40) {
    varietyLabel = "Heavy Long Sentences";
    varietyTip = "Try splitting sentences over 20 words to reduce reader fatigue.";
  } else if (bucketsUsed <= 1 && sentenceCount >= 3) {
    varietyLabel = "Low Variety";
    varietyTip = "Mix short punchy sentences with medium ones for a more engaging rhythm.";
  } else if (shortPct >= 75 && sentenceCount >= 3) {
    varietyLabel = "Mostly Short";
    varietyTip = "Mix short punchy sentences with medium ones to avoid sounding abrupt.";
  }

  // Top 10 repeated content words (lowercase, punctuation stripped, stop words ignored)
  const freqMap = new Map<string, number>();
  for (const w of words) {
    const cleanWord = w.toLowerCase().replace(/^'+|'+$/g, "");
    if (
      cleanWord.length < 2 ||
      /^\d+$/.test(cleanWord) ||
      STOP_WORDS.has(cleanWord)
    ) {
      continue;
    }
    freqMap.set(cleanWord, (freqMap.get(cleanWord) || 0) + 1);
  }

  const topRepeatedWords: RepeatedWordItem[] = Array.from(freqMap.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 10)
    .map(([word, count]) => ({ word, count }));

  const highestRepeat = topRepeatedWords[0]?.count ?? 0;
  const repeatedWordsTip =
    highestRepeat >= 4
      ? `Replace repeated uses of "${topRepeatedWords[0].word}" (${highestRepeat}×) with concrete synonyms or pronouns.`
      : "Good word variety—no single content word dominates your draft.";

  // Filler / generic phrases detection
  const normalizedForPhrases = clipped
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'");
  const fillerPhrases: FillerPhraseMatch[] = [];
  let fillerPhraseTotal = 0;

  for (const phrase of FILLER_PHRASES) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`\\b${escaped}\\b`, "gi");
    const matches = normalizedForPhrases.match(regex);
    if (matches && matches.length > 0) {
      fillerPhrases.push({ phrase, count: matches.length });
      fillerPhraseTotal += matches.length;
    }
  }
  fillerPhrases.sort((a, b) => b.count - a.count || a.phrase.localeCompare(b.phrase));

  const fillerPhrasesTip =
    fillerPhraseTotal > 0
      ? "Remove generic phrases to sound more direct and specific."
      : "Clean wording—no common generic filler phrases were detected.";

  // Passive voice heuristic estimate (%)
  let passiveSentenceCount = 0;
  let passiveMatchCount = 0;

  for (const s of sentences) {
    const matches = s.match(PASSIVE_VOICE_REGEX);
    if (matches && matches.length > 0) {
      passiveSentenceCount++;
      passiveMatchCount += matches.length;
    }
  }

  const passiveVoicePct = Math.min(
    100,
    Math.round((passiveSentenceCount / sentenceCount) * 1000) / 10
  );

  const passiveVoiceTip =
    passiveVoicePct > 20
      ? "Use active voice for stronger clarity—put the subject performing the action first."
      : passiveVoicePct > 10
      ? "Use active voice for stronger clarity in a few key sentences."
      : "Strong active voice—most sentences clearly name who performs the action.";

  return {
    charCount,
    wordCount,
    sentenceCount,
    syllableCount,
    fleschReadingEase,
    fleschLabel: fleschMeta.label,
    fleschTone: fleschMeta.tone,
    fleschTip: fleschMeta.tip,
    fleschKincaidGrade,
    gradeLabel: gradeMeta.label,
    gradeTip: gradeMeta.tip,
    avgSentenceLength,
    avgSentenceTip,
    sentenceVariety: {
      shortCount,
      mediumCount,
      longCount,
      shortPct,
      mediumPct,
      longPct,
      label: varietyLabel,
      tip: varietyTip,
    },
    topRepeatedWords,
    repeatedWordsTip,
    fillerPhrases,
    fillerPhraseTotal,
    fillerPhrasesTip,
    passiveSentenceCount,
    passiveMatchCount,
    passiveVoicePct,
    passiveVoiceTip,
  };
}
