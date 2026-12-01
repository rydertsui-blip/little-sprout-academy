import type { ChildProfile, ErrorTag, Locale, Question } from "../lib/types";
import { borrowAcrossZero, parseArithmeticPrompt, smallerFromLarger } from "../lib/distractorTags";

/**
 * 从"孩子实际选了什么"反推错因。不是诊断结论，是给大人看的高频模式提示：
 * 同一个技能上同一种错因反复出现，比"这题错了"更有用。
 */
export function classifyError(question: Question, chosenAnswer: string): ErrorTag {
  const chosen = chosenAnswer.trim();
  if (!chosen) return "guess";

  if (question.kind === "choice") {
    const correct = question.correctAnswer.trim();
    if (correct && chosen === correct) return "guess";
    const authored = question.distractorTags?.[chosen];
    if (authored) return authored;
    const tone = toneTag(question, chosen, correct);
    if (tone) return tone;
    const number = numberTag(question, chosen, correct);
    if (number) return number;
    const spelling = spellingTag(question, chosen, correct);
    if (spelling) return spelling;
    if (/inference/i.test(question.skillId)) return "inference-gap";
    if (isReadingSkill(question.skillId)) return "keyword-miss";
    return "guess";
  }
  if (question.kind === "order") return "keyword-miss";
  return "guess";
}

function isReadingSkill(skillId: string): boolean {
  return /reading|inference|comprehension|story|cloze/.test(skillId);
}

function parseNumber(value: string): number | null {
  const match = value.replace(/\s/g, "").match(/-?\d+(?:\.\d+)?/);
  if (!match) return null;
  const parsed = Number(match[0]);
  return Number.isFinite(parsed) ? parsed : null;
}

function digitsOf(value: number): string {
  return String(Math.abs(Math.trunc(value)));
}

function isDigitReversal(a: number, b: number): boolean {
  if (a === b) return false;
  const left = digitsOf(a);
  const right = digitsOf(b);
  return left.length === right.length && left === [...right].reverse().join("");
}

function numberTag(question: Question, chosen: string, correct: string): ErrorTag | null {
  const chosenValue = parseNumber(chosen);
  const correctValue = parseNumber(correct);
  if (chosenValue === null || correctValue === null) return null;
  const expression = parseArithmeticPrompt(question.prompt);
  if (expression) {
    if (expression.op === "-") {
      const sfl = smallerFromLarger(expression.a, expression.b);
      if (sfl !== null && sfl !== correctValue && chosenValue === sfl) return "smaller-from-larger";
      const baz = borrowAcrossZero(expression.a, expression.b);
      if (baz !== null && baz !== correctValue && chosenValue === baz) return "borrow-across-zero";
      if (chosenValue === expression.a + expression.b) return "operation-swap";
    } else if (chosenValue === Math.abs(expression.a - expression.b)) {
      return "operation-swap";
    }
  }
  if (isDigitReversal(chosenValue, correctValue)) return "digit-order";
  const diff = chosenValue - correctValue;
  if (Math.abs(diff) === 1) return "off-by-one";
  if (chosenValue === -correctValue) return "operation-swap";
  // 选成了题面里的某一个已知数（把加法当减法、把总数当成部分）
  const promptNumbers = (question.prompt.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  if (promptNumbers.includes(chosenValue) && !promptNumbers.includes(correctValue)) return "operation-swap";
  if (diff !== 0 && diff % 10 === 0) return "place-value";
  if (diff !== 0 && Math.abs(diff) % 100 === 0) return "place-value";
  // 个位正确、十位错乱（如 62-26 算成 44 之外的情况）：末位相同但差值是十的倍数已被上面覆盖
  if (diff !== 0 && Math.abs(diff) < 5) return "regroup";
  return "guess";
}

const TONE_MAP: Record<string, string> = {
  "ā": "a", "á": "a", "ǎ": "a", "à": "a",
  "ē": "e", "é": "e", "ě": "e", "è": "e",
  "ī": "i", "í": "i", "ǐ": "i", "ì": "i",
  "ō": "o", "ó": "o", "ǒ": "o", "ò": "o",
  "ū": "u", "ú": "u", "ǔ": "u", "ù": "u",
  "ǖ": "ü", "ǘ": "ü", "ǚ": "ü", "ǜ": "ü",
  "ń": "n", "ň": "n", "ǹ": "n"
};

function stripTone(value: string): string {
  return [...value].map((char) => TONE_MAP[char] ?? char).join("").toLowerCase().replace(/[^a-zü]/g, "");
}

function hasToneMark(value: string): boolean {
  return [...value].some((char) => char in TONE_MAP);
}

function toneTag(question: Question, chosen: string, correct: string): ErrorTag | null {
  const isPinyinSkill = /pinyin|tone|hanzi|sound/.test(question.skillId) || hasToneMark(correct) || hasToneMark(chosen);
  if (!isPinyinSkill) return null;
  if (!correct || /[\u4e00-\u9fff]/.test(correct)) return null;
  const chosenBase = stripTone(chosen);
  const correctBase = stripTone(correct);
  if (!chosenBase || !correctBase) return null;
  if (chosenBase === correctBase && chosen !== correct) return "tone";
  if (chosenBase !== correctBase && (hasToneMark(correct) || hasToneMark(chosen))) return "sound-confusion";
  return null;
}

function spellingTag(question: Question, chosen: string, correct: string): ErrorTag | null {
  const isWordSkill = /spelling|vocabulary|word|listen|choose/.test(question.skillId);
  if (!isWordSkill) return null;
  const a = chosen.toLowerCase().replace(/[^a-z]/g, "");
  const b = correct.toLowerCase().replace(/[^a-z]/g, "");
  if (!a || !b) return null;
  if (a.length === b.length && a !== b) {
    let diff = 0;
    for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) diff += 1;
    if (diff <= 2) return "spelling";
  }
  return null;
}

export function recordErrorTag(child: ChildProfile, skillId: string, tag: ErrorTag): ChildProfile {
  child.errorPatterns ??= {};
  const bucket = child.errorPatterns[skillId] ?? {};
  bucket[tag] = (bucket[tag] ?? 0) + 1;
  child.errorPatterns[skillId] = bucket;
  return child;
}

export function topErrorTag(child: ChildProfile, skillId: string, minCount = 2): { tag: ErrorTag; count: number } | null {
  const bucket = child.errorPatterns?.[skillId];
  if (!bucket) return null;
  const entries = (Object.entries(bucket) as Array<[ErrorTag, number]>)
    .filter(([tag]) => tag !== "guess")
    .sort((a, b) => b[1] - a[1]);
  const top = entries[0];
  if (!top || top[1] < minCount) return null;
  return { tag: top[0], count: top[1] };
}

const TAG_LINES: Record<Exclude<ErrorTag, "guess">, { zh: string; en: string }> = {
  "place-value": { zh: "小提示：这题的数字分十位和个位，先分开算再加起来。", en: "Tip: split the numbers into tens and ones before adding." },
  regroup: { zh: "小提示：个位不够减时，先向十位借一个十。", en: "Tip: when the ones are not enough, borrow a ten first." },
  "smaller-from-larger": { zh: "小提示：个位不够减时，别总用大数减小数，要向十位借一个十。", en: "Tip: when a ones digit is too small, regroup a ten instead of always subtracting the smaller digit from the larger." },
  "borrow-across-zero": { zh: "小提示：十位是 0 时，要向百位借，十位留下 9 再减。", en: "Tip: when the tens digit is 0, borrow from the hundreds and leave 9 in the tens." },
  "operation-swap": { zh: "小提示：先看清楚是合起来还是拿走，别把加法做成减法。", en: "Tip: check whether the story joins or takes away before choosing plus or minus." },
  "off-by-one": { zh: "小提示：数一数的时候别漏掉第一个或最后一个。", en: "Tip: count carefully — don't skip the first or last one." },
  "digit-order": { zh: "小提示：写完答案反过来读一遍，看看位置有没有写反。", en: "Tip: read your answer backwards to check the digits are not swapped." },
  "keyword-miss": { zh: "小提示：回到短文里找题目问的那个词，答案就在它旁边。", en: "Tip: go back to the passage and find the exact word the question asks about." },
  "inference-gap": { zh: "小提示：答案没有直接写出来，把短文里的两条线索连起来想一想。", en: "Tip: the answer is not stated directly — connect two clues from the passage." },
  spelling: { zh: "小提示：慢慢把每个字母读出来，再看看少了哪一个。", en: "Tip: sound out each letter slowly and spot the missing one." },
  tone: { zh: "小提示：这个音节的字母对了，声调记号再看一次。", en: "Tip: the letters are right — check the tone mark once more." },
  "sound-confusion": { zh: "小提示：这两个音开头不一样，听清楚第一个音再选。", en: "Tip: these two sounds start differently — listen to the first sound." },
  "grammar-tense": { zh: "小提示：先找 yesterday、right now 这样的时间词，再决定动词时态。", en: "Tip: find the time words like yesterday or right now before choosing the verb tense." },
  "grammar-form": { zh: "小提示：把选项放回句子，检查词形、单复数和搭配。", en: "Tip: put the option back into the sentence and check its form, number and partner words." },
  "connector-logic": { zh: "小提示：看看前后两句是原因、转折还是先后，再选连接词。", en: "Tip: check whether the two parts give a reason, a contrast or a sequence before choosing the connector." },
  "vocabulary-context": { zh: "小提示：把每个词放回句子里读一遍，看看意思通不通。", en: "Tip: read each word inside the sentence to see which meaning fits." }
};

export function errorTagLine(tag: ErrorTag, locale: Locale = "zh"): string | null {
  if (tag === "guess") return null;
  return TAG_LINES[tag][locale];
}
