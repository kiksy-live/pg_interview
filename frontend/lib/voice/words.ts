// ============================================================
// Word positions — spoken text to caption highlight
//
// Boundary events give a character index. The caption needs a word index. When
// an engine sends no boundary events at all, `estimateCharIndexAt` gives a
// usable position from characters per second, and the caller re-syncs when the
// sentence ends.
// ============================================================

export interface WordSpan {
  wordIndex: number;
  start: number;
  end: number;
}

/** Character ranges of each word in the text, whitespace excluded. */
export function wordSpans(text: string): WordSpan[] {
  const spans: WordSpan[] = [];
  const pattern = /\S+/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    spans.push({ wordIndex: spans.length, start: match.index, end: match.index + match[0].length });
  }
  return spans;
}

/** Word that contains a character index. Clamped, so it is always valid. */
export function wordIndexAt(text: string, charIndex: number): number {
  const spans = wordSpans(text);
  if (spans.length === 0) return 0;
  const index = Math.max(0, Math.min(text.length, charIndex));
  // A space between words still belongs to the word just spoken, so the
  // highlight does not jump ahead during a pause.
  for (const span of spans) {
    if (index <= span.end) return span.wordIndex;
  }
  return spans.length - 1;
}

/** 0-1 progress through the text for a character index. */
export function charRatio(text: string, charIndex: number): number {
  if (text.length === 0) return 0;
  return Math.max(0, Math.min(1, charIndex / text.length));
}

/**
 * Estimated speech length. About 14 characters per second at rate 1 is the
 * measured middle for English browser voices; slower voices just run longer and
 * the `end` event still rules.
 */
export function estimateSpeechMs(text: string, rate = 1, charsPerSecond = 14): number {
  const safeRate = Math.max(0.25, rate);
  return Math.max(400, Math.round((text.length / (charsPerSecond * safeRate)) * 1000));
}

/** Character index the voice should have reached after `elapsedMs`. */
export function estimateCharIndexAt(text: string, elapsedMs: number, rate = 1, charsPerSecond = 14): number {
  const chars = (elapsedMs / 1000) * charsPerSecond * Math.max(0.25, rate);
  return Math.max(0, Math.min(text.length, Math.round(chars)));
}
