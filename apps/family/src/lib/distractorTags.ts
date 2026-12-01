import type { ErrorTag } from "./types";

export interface ArithmeticExpression {
  a: number;
  b: number;
  op: "+" | "-";
}

const ARITHMETIC_PATTERN = /(\d+)\s*([+\-−–])\s*(\d+)(?=\s*(?:=\s*\?|\?|\.(?:\s|$)|$))/;

export function parseArithmeticPrompt(prompt: string): ArithmeticExpression | null {
  const match = prompt.match(ARITHMETIC_PATTERN);
  if (!match) return null;
  const a = Number(match[1]);
  const b = Number(match[3]);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return { a, b, op: match[2] === "+" ? "+" : "-" };
}

export interface SolvedSubtraction {
  a: number;
  b: number;
  result: number;
}

/** Finds a written subtraction whose stated result really is the question's answer. */
export function findSolvedSubtraction(text: string, answer: string): SolvedSubtraction | null {
  if (!/^\d+$/.test(answer.trim())) return null;
  const target = Number(answer);
  const pattern = /(\d+)\s*[−\-–]\s*(\d+)\s*=\s*(\d+)/g;
  let best: SolvedSubtraction | null = null;
  for (const match of text.matchAll(pattern)) {
    const prefix = text.slice(0, match.index ?? 0).trimEnd();
    // Do not read the tail of "6 + 6 - 1 = 11" as "6 - 1 = 11".
    if (/[+\-−–×÷]\s*$/.test(prefix) || /\d\s*$/.test(prefix)) continue;
    const a = Number(match[1]);
    const b = Number(match[2]);
    const result = Number(match[3]);
    if (result !== target || b > a) continue;
    const candidate = { a, b, result };
    const diagnostic = borrowAcrossZero(a, b) ?? smallerFromLarger(a, b);
    if (diagnostic !== null && diagnostic !== result) return candidate;
    best ??= candidate;
  }
  return best;
}

export function parseNumericOption(value: string): number | null {
  const trimmed = value.trim();
  if (!/^-?\d+(?:\.\d+)?$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function digits(value: number): number[] {
  return String(Math.abs(value)).split("").map(Number);
}

/** 52 - 27 -> 35: each column subtracts the smaller digit from the larger. */
export function smallerFromLarger(a: number, b: number): number | null {
  if (b > a) return null;
  const left = digits(a);
  const right = digits(b);
  if (left.length !== right.length) return null;
  let result = 0;
  for (let i = 0; i < left.length; i += 1) {
    result = result * 10 + Math.abs(left[i] - right[i]);
  }
  return result;
}

/** 602 - 437 -> 265: borrow across a zero without reducing the hundreds digit. */
export function borrowAcrossZero(a: number, b: number): number | null {
  if (b > a) return null;
  const left = digits(a);
  const right = digits(b);
  if (left.length !== right.length || left.length < 2) return null;
  const working = left.slice();
  const out: number[] = new Array(working.length).fill(0);
  let touchedZero = false;
  for (let i = working.length - 1; i >= 0; i -= 1) {
    let top = working[i];
    const bottom = right[i];
    if (top < bottom) {
      if (i === 0) return null;
      if (working[i - 1] === 0) {
        // A child borrowing from a zero often treats the zero as 10, lends one
        // to the right, and forgets to reduce the column beyond it.
        working[i - 1] = 9;
        touchedZero = true;
      } else {
        working[i - 1] -= 1;
      }
      top += 10;
    }
    out[i] = top - bottom;
    if (out[i] < 0) return null;
  }
  if (!touchedZero) return null;
  return out.reduce((total, digit) => total * 10 + digit, 0);
}

function isDigitReversal(a: number, b: number): boolean {
  if (a === b) return false;
  const left = String(Math.abs(Math.trunc(a)));
  const right = String(Math.abs(Math.trunc(b)));
  return left.length === right.length && left === [...right].reverse().join("");
}

/**
 * Tries to name the mistake behind a wrong numeric option. Only returns tags we
 * are confident about; an unnamed option is deliberately left untagged.
 */
export function classifyNumericMistake(prompt: string, correct: number, chosen: number): ErrorTag | null {
  if (chosen === correct) return null;
  const expression = parseArithmeticPrompt(prompt);
  const counting = /\bhow many\b|\bcount\b/i.test(prompt);
  const placeValue = /\btens?\b|\bones?\b|\bhundreds?\b|\bdigit\b|place value|expanded form/i.test(prompt);
  const ordering = /smallest|largest|order from|ascending|descending/i.test(prompt);
  if (expression) {
    if (expression.op === "-") {
      const sfl = smallerFromLarger(expression.a, expression.b);
      if (sfl !== null && sfl !== correct && chosen === sfl) return "smaller-from-larger";
      const baz = borrowAcrossZero(expression.a, expression.b);
      if (baz !== null && baz !== correct && chosen === baz) return "borrow-across-zero";
      if (chosen === expression.a + expression.b) return "operation-swap";
    } else if (chosen === Math.abs(expression.a - expression.b)) {
      return "operation-swap";
    }
    if (isDigitReversal(chosen, correct)) return "digit-order";
    const diff = chosen - correct;
    if (Math.abs(diff) === 1) return "off-by-one";
    if (diff !== 0 && diff % 10 === 0) return "place-value";
    if (diff !== 0 && diff % 100 === 0) return "place-value";
    if (chosen === -correct) return "operation-swap";
    return null;
  }
  if (counting) {
    return Math.abs(chosen - correct) === 1 ? "off-by-one" : null;
  }
  if (placeValue || ordering) {
    if (isDigitReversal(chosen, correct)) return "digit-order";
    const diff = chosen - correct;
    if (diff !== 0 && (diff % 10 === 0 || diff % 100 === 0)) return "place-value";
  }
  return null;
}

export interface TaggedOptions {
  options: string[];
  distractorTags: Record<string, ErrorTag>;
}

/**
 * Keeps a named borrow mistake in the choices. If the question already has it,
 * nothing changes; otherwise the last wrong option is replaced.
 */
export function attachDiagnosticDistractor(prompt: string, answer: string, explanation: string, options: string[]): TaggedOptions {
  const solved = findSolvedSubtraction(`${prompt}. ${explanation}`, answer);
  let next = options;
  let injected: { value: number; tag: ErrorTag } | null = null;
  if (solved) {
    const baz = borrowAcrossZero(solved.a, solved.b);
    const sfl = smallerFromLarger(solved.a, solved.b);
    const value = baz ?? sfl;
    const tag: ErrorTag | null = baz !== null ? "borrow-across-zero" : sfl !== null ? "smaller-from-larger" : null;
    if (value !== null && tag && value !== solved.result) {
      if (!options.includes(String(value))) {
        const wrongIndex = options.map((option, index) => (option === answer ? -1 : index)).filter((index) => index >= 0).at(-1);
        if (wrongIndex !== undefined) {
          next = options.slice();
          next[wrongIndex] = String(value);
        }
      }
      injected = { value, tag };
    }
  }
  const distractorTags = inferDistractorTags(prompt, answer, next);
  if (injected) distractorTags[String(injected.value)] = injected.tag;
  return { options: next, distractorTags };
}

/** Builds an authored mistake-tag map for a choice question's wrong options. */
export function inferDistractorTags(prompt: string, correctAnswer: string, options: string[]): Record<string, ErrorTag> {
  const correct = parseNumericOption(correctAnswer);
  if (correct === null) return {};
  const tags: Record<string, ErrorTag> = {};
  for (const option of options) {
    if (option === correctAnswer) continue;
    const value = parseNumericOption(option);
    if (value === null) continue;
    const tag = classifyNumericMistake(prompt, correct, value);
    if (tag && tag !== "guess") tags[option] = tag;
  }
  return tags;
}
