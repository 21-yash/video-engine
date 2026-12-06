// Shared phrase-boundary caption grouping for 9:16 Shorts & Reels across styles.
export type WordTiming = { word: string; start: number; end: number; breakAfter?: boolean };

const CLAUSE_STARTERS = new Set([
  "and",
  "but",
  "or",
  "while",
  "until",
  "when",
  "because",
  "if",
  "yet",
  "even",
  "into",
  "from",
  "with",
  "beneath",
  "without",
  "then",
  "that",
]);

/** Groups words at phrase/pause boundaries (punctuation, breakAfter, >=85ms gaps, or clause starters). */
export const buildPhraseChunks = (
  words: WordTiming[],
  maxWords = 4
): { startIdx: number; items: WordTiming[] }[] => {
  const chunks: { startIdx: number; items: WordTiming[] }[] = [];
  let i = 0;
  while (i < words.length) {
    const items: WordTiming[] = [];
    const startIdx = i;
    let chars = 0;
    while (i < words.length && items.length < maxWords) {
      const w = words[i];
      const next = words[i + 1];
      const cleanCurr = w.word.toLowerCase().replace(/[^a-z']/g, "");
      const cleanNext = next?.word.toLowerCase().replace(/[^a-z']/g, "") ?? "";
      if (items.length >= 2 && (chars + w.word.length > 23 || CLAUSE_STARTERS.has(cleanCurr))) {
        break;
      }
      items.push(w);
      chars += w.word.length + 1;
      i++;
      const hasPunct = /[.,!?;:—]$/.test(w.word);
      const gap = next ? next.start - w.end : 1;
      if (w.breakAfter || hasPunct || gap >= 0.085) break;
      if (items.length >= 2 && next && CLAUSE_STARTERS.has(cleanNext)) break;
    }
    chunks.push({ startIdx, items });
  }
  return chunks;
};
