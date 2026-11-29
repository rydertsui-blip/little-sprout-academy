import { HANDWRITING_CHARACTERS, type HandwritingCharacter } from "../content/handwriting";
import { createSkillEvidence, updateBktEvidence } from "./bkt";
import type { Attempt, ChildProfile, HandwritingRecord } from "../lib/types";

const DAY = 24 * 60 * 60 * 1000;
/** 每个字自己的复习阶梯（天）：干净写完一次晋级，写乱一次回到原点。 */
export const HANDWRITING_INTERVALS = [1, 3, 7, 14];

export type HandwritingLevel = "new" | "needs-practice" | "due" | "practising" | "steady";

export function handwritingLevel(record: HandwritingRecord | undefined, now = new Date()): HandwritingLevel {
  if (!record || record.attempts === 0) return "new";
  const stage = record.stage ?? (record.bestMistakes <= 1 ? 1 : 0);
  if (stage >= 3) return "steady";
  if ((record.cleanRuns ?? 0) === 0) return "needs-practice";
  if (!record.dueAt || new Date(record.dueAt).getTime() <= now.getTime()) return "due";
  return "practising";
}

export function recordHandwritingPractice(
  child: ChildProfile,
  entry: Pick<HandwritingCharacter, "character">,
  mistakes: number,
  at = new Date()
): ChildProfile {
  const skillId = "mandarin-characters";
  const questionId = `trace-${entry.character}`;
  const clean = mistakes <= 1;
  const attempt: Attempt = {
    id: `handwriting-${at.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
    childId: child.id,
    questionId,
    skillId,
    subject: "mandarin",
    correct: clean,
    hintUsed: false,
    createdAt: at.toISOString(),
    sessionId: "handwriting-practice"
  };
  child.evidence[skillId] ??= createSkillEvidence(skillId, at);
  child.evidence[skillId] = updateBktEvidence(child.evidence[skillId], {
    correct: clean,
    hintUsed: false,
    template: "handwriting-trace",
    templateFamily: "handwriting-trace",
    responseMode: "voice-practice",
    transferLevel: "same-context",
    contextKey: "handwriting",
    questionId,
    at
  });
  child.attempts.push(attempt);
  const previous = child.handwriting[entry.character];
  const previousStage = previous?.stage ?? 0;
  const dueReached = !previous?.dueAt || at.getTime() >= new Date(previous.dueAt).getTime();
  const stage = clean
    ? (previousStage === 0 || dueReached ? Math.min(HANDWRITING_INTERVALS.length - 1, previousStage + 1) : previousStage)
    : 0;
  const intervalDays = clean ? HANDWRITING_INTERVALS[Math.max(0, stage - 1)] : 1;
  child.handwriting[entry.character] = {
    character: entry.character,
    lastCompletedAt: at.toISOString(),
    bestMistakes: previous ? Math.min(previous.bestMistakes, mistakes) : mistakes,
    attempts: (previous?.attempts ?? 0) + 1,
    cleanRuns: clean ? (previous?.cleanRuns ?? 0) + 1 : 0,
    stage,
    dueAt: new Date(at.getTime() + intervalDays * DAY).toISOString()
  };
  return child;
}

/** 下一个该写的字：先补"写过但写乱的"，再按课程顺序上新字，再轮到复习，最后才是已稳的重温。 */
export function nextHandwritingCharacter(
  child: ChildProfile,
  characters: HandwritingCharacter[] = HANDWRITING_CHARACTERS,
  now = new Date(),
  exclude?: string,
  forwardFrom?: string
): HandwritingCharacter {
  const forwardOrder = forwardFrom ? characters.findIndex((entry) => entry.character === forwardFrom) : -1;
  const scored = characters
    .map((entry, order) => ({ entry, order, record: child.handwriting[entry.character] }))
    .filter((item) => item.entry.character !== exclude || characters.length === 1)
    .map((item) => {
      const level = handwritingLevel(item.record, now);
      const rank = level === "needs-practice" ? 0 : level === "new" ? 1 : level === "due" ? 2 : level === "practising" ? 3 : 4;
      const difficulty = item.record ? item.record.bestMistakes : 0;
      // 顺着课程往后写：从当前字点"写下一个"时，优先它后面的新字，而不是回头写第一个没写过的
      const flowOrder = forwardOrder >= 0 && item.order <= forwardOrder ? item.order + characters.length : item.order;
      return { ...item, rank, difficulty, flowOrder };
    })
    .sort((a, b) => a.rank - b.rank
      || (a.rank === 0 ? b.difficulty - a.difficulty : 0)
      || a.flowOrder - b.flowOrder
      || a.order - b.order);
  return scored[0]?.entry ?? characters[0];
}

export interface HandwritingProgress {
  practised: number;
  steady: number;
  needsPractice: number;
  total: number;
}

export function handwritingProgress(
  child: ChildProfile,
  characters: HandwritingCharacter[] = HANDWRITING_CHARACTERS,
  now = new Date()
): HandwritingProgress {
  const practised = characters.filter((entry) => child.handwriting[entry.character]?.attempts);
  return {
    practised: practised.length,
    steady: practised.filter((entry) => handwritingLevel(child.handwriting[entry.character], now) === "steady").length,
    needsPractice: practised.filter((entry) => handwritingLevel(child.handwriting[entry.character], now) === "needs-practice").length,
    total: characters.length
  };
}

export function getHandwritingEntry(character: string): HandwritingCharacter | undefined {
  return HANDWRITING_CHARACTERS.find((entry) => entry.character === character);
}
