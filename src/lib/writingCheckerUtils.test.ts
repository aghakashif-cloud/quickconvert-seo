import { describe, it, expect } from "vitest";
import {
  analyzeWriting,
  countWordSyllables,
  extractSentences,
  MAX_WRITING_CHECKER_CHARS,
} from "./writingCheckerUtils";

describe("writingCheckerUtils", () => {
  it("counts English syllables accurately for readability formulas", () => {
    expect(countWordSyllables("cat")).toBe(1);
    expect(countWordSyllables("simple")).toBe(2);
    expect(countWordSyllables("jumped")).toBe(1);
    expect(countWordSyllables("wanted")).toBe(2);
    expect(countWordSyllables("readability")).toBeGreaterThanOrEqual(4);
  });

  it("computes Flesch Reading Ease and Flesch-Kincaid Grade using the exact formulas", () => {
    const sample = "The cat sat on the mat. The dog ran fast.";
    const res = analyzeWriting(sample);

    expect(res.wordCount).toBe(10);
    expect(res.sentenceCount).toBe(2);
    expect(res.avgSentenceLength).toBe(5);
    // 10 words, 2 sentences (5 wps), 10 syllables (1 spw)
    // FRE = 206.835 - 1.015*5 - 84.6*1 = 117.16 -> 117.2
    expect(res.fleschReadingEase).toBeCloseTo(117.2, 1);
    expect(res.fleschLabel).toBe("Very Easy");
    // FKGL = 0.39*5 + 11.8*1 - 15.59 = -1.84 -> clamped to 0
    expect(res.fleschKincaidGrade).toBe(0);
  });

  it("classifies sentence variety into Short (<12), Medium (12-20), and Long (>20)", () => {
    const shortSent = "Short sentence here."; // 3 words
    const medSent =
      "This medium length sentence has exactly fourteen clear words for testing purposes."; // 12 words
    const longSent =
      "This is a deliberately long sentence with far more than twenty words so that we can verify the long sentence bucket detects it accurately every time."; // 26 words
    const res = analyzeWriting(`${shortSent} ${medSent} ${longSent}`);

    expect(res.sentenceCount).toBe(3);
    expect(res.sentenceVariety.shortCount).toBe(1);
    expect(res.sentenceVariety.mediumCount).toBe(1);
    expect(res.sentenceVariety.longCount).toBe(1);
  });

  it("filters stop words and ranks top repeated content words", () => {
    const text =
      "Writing clear writing improves writing clarity. Good writing helps readers enjoy clear guides.";
    const res = analyzeWriting(text);

    expect(res.topRepeatedWords[0]).toEqual({ word: "writing", count: 4 });
    expect(res.topRepeatedWords.some((w) => w.word === "the")).toBe(false);
    expect(res.topRepeatedWords.length).toBeLessThanOrEqual(10);
  });

  it("detects filler and generic phrases including smart apostrophes", () => {
    const text =
      "In today’s world, it is important to note that we must delve into this tapestry. Furthermore, this is crucial and pivotal. In conclusion, it is crucial.";
    const res = analyzeWriting(text);

    const foundMap = new Map(res.fillerPhrases.map((f) => [f.phrase, f.count]));
    expect(foundMap.get("in today's world")).toBe(1);
    expect(foundMap.get("it is important to note")).toBe(1);
    expect(foundMap.get("delve into")).toBe(1);
    expect(foundMap.get("tapestry")).toBe(1);
    expect(foundMap.get("furthermore")).toBe(1);
    expect(foundMap.get("crucial")).toBe(2);
    expect(foundMap.get("pivotal")).toBe(1);
    expect(foundMap.get("in conclusion")).toBe(1);
    expect(res.fillerPhraseTotal).toBe(9);
  });

  it("estimates passive voice percentage across regular and irregular past participles", () => {
    const text =
      "The report was written yesterday. The window was broken during the storm. Sarah fixed the roof. The team shipped the update.";
    const res = analyzeWriting(text);

    expect(res.sentenceCount).toBe(4);
    expect(res.passiveSentenceCount).toBe(2);
    expect(res.passiveVoicePct).toBe(50);
  });

  it("protects common abbreviations when splitting sentences and enforces 10,000-char limit", () => {
    expect(extractSentences("Dr. Smith met Mr. Jones at 5 PM. They agreed.")).toHaveLength(2);
    const oversized = "word ".repeat(3000);
    const res = analyzeWriting(oversized);
    expect(res.charCount).toBe(MAX_WRITING_CHECKER_CHARS);
  });
});
