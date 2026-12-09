/**
 * Reading level (PLAN line 81: "Grade 6–8 reading level (checked by a tool)"; platform spec §4.2 step 5).
 * Flesch–Kincaid grade = 0.39 × (words / sentences) + 11.8 × (syllables / words) − 15.59, over an article's prose
 * units (each paragraph, list item and step paragraph, and the quick answer). The build leaves out on-screen labels,
 * code, link targets and glossary term names before it gets here.
 */
import { syllable } from "syllable";

export const READING = {
  /** Articles under this many prose words are not graded (too short for the formula to mean much). */
  minWords: 80,
  maxGrade: 8.0,
} as const;

export interface ProseUnit {
  text: string;
  line: number | null;
}

export interface ReadingScore {
  words: number;
  sentences: number;
  syllables: number;
  grade: number;
  /** The sentence with the most syllables per word (≥ 4 words), to point the writer at. */
  hardest: { text: string; line: number | null } | null;
}

const WORD = /\p{L}[\p{L}'’]*/gu;

export function wordsIn(text: string): string[] {
  return text.match(WORD) ?? [];
}

/** Splits on . ! ? followed by a space or the end; a unit with words and no end mark is still one sentence. */
function sentencesIn(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => wordsIn(s).length > 0);
}

export function readingScore(units: ProseUnit[]): ReadingScore {
  let words = 0;
  let sentences = 0;
  let syllables = 0;
  let hardest: ReadingScore["hardest"] = null;
  let hardestRate = 0;
  for (const u of units) {
    for (const s of sentencesIn(u.text)) {
      const w = wordsIn(s);
      const syl = w.reduce((n, x) => n + Math.max(1, syllable(x)), 0);
      words += w.length;
      syllables += syl;
      sentences += 1;
      const rate = syl / w.length;
      if (w.length >= 4 && rate > hardestRate) {
        hardestRate = rate;
        hardest = { text: s, line: u.line };
      }
    }
  }
  const grade = words === 0 || sentences === 0 ? 0 : 0.39 * (words / sentences) + 11.8 * (syllables / words) - 15.59;
  return { words, sentences, syllables, grade: Math.round(grade * 10) / 10, hardest };
}
