/** Picks a short passage sentence that can support the answer, or nothing. */
export function readingEvidence(passage: string | undefined, answer: string): string | undefined {
  const text = passage?.trim();
  if (!text) return undefined;
  const sentences = text
    .split(/(?<=[.!?。！？])\s*/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  if (sentences.length <= 1) return text;
  const needle = answer.trim().toLowerCase();
  if (needle) {
    const matches = sentences.filter((sentence) => sentence.toLowerCase().includes(needle));
    if (matches.length === 1) return matches[0];
  }
  // Only a genuinely short passage may be shown whole; longer ones would just
  // repeat the reading card and still fail to point at one sentence.
  return text.length <= 70 ? text : undefined;
}

/** Hides the answer itself so the evidence sentence stays a scaffold, not a giveaway. */
export function redactAnswer(text: string, answer: string): string {
  const needle = answer.trim();
  if (!needle) return text;
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const asciiWord = /^[a-z0-9 ]+$/i.test(needle);
  return text.replace(new RegExp(asciiWord ? `\\b${escaped}\\b` : escaped, "gi"), "____");
}
