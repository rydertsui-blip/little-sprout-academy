import type { ChildProfile, SpeakingCategory, SpeakingGrade, SpeakingRecord } from "../lib/types";

export interface SpeakingPromptLike {
  id: string;
  display: string;
  language: "zh-CN" | "en-US";
  category?: SpeakingCategory;
}

/** 间隔重复阶梯（天），只在到期后才允许晋级，与知识点复习同一套逻辑。 */
export const SPEAKING_INTERVALS = [1, 3, 7, 14, 30];

const DAY = 24 * 60 * 60 * 1000;

function categoryOf(prompt: SpeakingPromptLike): SpeakingCategory {
  return prompt.category ?? "word";
}

export function createSpeakingRecord(prompt: SpeakingPromptLike, at = new Date()): SpeakingRecord {
  return {
    promptId: prompt.id,
    language: prompt.language,
    category: categoryOf(prompt),
    attempts: 0,
    greatCount: 0,
    lastGrade: "retry",
    lastPracticedAt: at.toISOString(),
    firstPracticedAt: at.toISOString(),
    stage: 0,
    dueAt: at.toISOString()
  };
}

export function recordSpeakingAttempt(
  child: ChildProfile,
  prompt: SpeakingPromptLike,
  grade: SpeakingGrade,
  at = new Date()
): ChildProfile {
  const previous = child.speaking?.[prompt.id] ?? createSpeakingRecord(prompt, at);
  const great = grade === "great";
  const dueReached = at.getTime() >= new Date(previous.dueAt).getTime();
  let stage = previous.stage;
  let dueAt = previous.dueAt;
  if (great) {
    // 只有"隔了至少一个间隔还能读对"才晋级，避免一口气连读三遍就当作掌握。
    if (stage === 0 || dueReached) {
      stage = Math.min(SPEAKING_INTERVALS.length - 1, stage + 1);
      dueAt = new Date(at.getTime() + SPEAKING_INTERVALS[Math.max(0, stage - 1)] * DAY).toISOString();
    }
    // 同一时段重复练对不推迟下一次复习，保证"隔天还记得"才是真掌握
  } else {
    stage = 0;
    dueAt = new Date(at.getTime() + DAY).toISOString();
  }
  child.speaking ??= {};
  child.speaking[prompt.id] = {
    promptId: prompt.id,
    language: prompt.language,
    category: categoryOf(prompt),
    attempts: previous.attempts + 1,
    greatCount: previous.greatCount + (great ? 1 : 0),
    lastGrade: grade,
    lastPracticedAt: at.toISOString(),
    firstPracticedAt: previous.firstPracticedAt,
    stage,
    dueAt
  };
  return child;
}

/** steady = 至少隔了三个不同时间点都读对过（1 天 → 3 天 → 7 天），第二天还读得出。 */
export function speakingLevel(record: SpeakingRecord | undefined, now = new Date()): "new" | "needs-practice" | "due" | "practising" | "steady" {
  if (!record || record.attempts === 0) return "new";
  if (record.stage >= 3) return "steady";
  if (record.lastGrade === "retry") return "needs-practice";
  if (new Date(record.dueAt).getTime() <= now.getTime()) return "due";
  return "practising";
}

export interface SpeakingProgress {
  practiced: number;
  total: number;
  steady: number;
  due: number;
  needsPractice: number;
  weakPrompts: Array<{ promptId: string; display: string; category: SpeakingCategory }>;
}

export function speakingProgress(child: ChildProfile, prompts: SpeakingPromptLike[], now = new Date()): SpeakingProgress {
  const practiced = prompts.filter((prompt) => (child.speaking?.[prompt.id]?.attempts ?? 0) > 0);
  const byId = new Map(prompts.map((prompt) => [prompt.id, prompt]));
  const weak = practiced
    .map((prompt) => ({ prompt, record: child.speaking![prompt.id] }))
    .filter((item) => speakingLevel(item.record, now) === "needs-practice" || speakingLevel(item.record, now) === "due")
    .sort((a, b) => a.record.greatCount / Math.max(1, a.record.attempts) - b.record.greatCount / Math.max(1, b.record.attempts)
      || b.record.attempts - a.record.attempts);
  return {
    practiced: practiced.length,
    total: prompts.length,
    steady: practiced.filter((prompt) => speakingLevel(child.speaking![prompt.id], now) === "steady").length,
    due: practiced.filter((prompt) => speakingLevel(child.speaking![prompt.id], now) === "due").length,
    needsPractice: practiced.filter((prompt) => speakingLevel(child.speaking![prompt.id], now) === "needs-practice").length,
    weakPrompts: weak.slice(0, 3).map((item) => {
      const source = byId.get(item.prompt.id);
      return {
        promptId: item.prompt.id,
        display: source?.display ?? item.prompt.display,
        category: item.record.category
      };
    })
  };
}

/**
 * 自适应排序：先说该复习的（到期且之前读对过），再说总读不对的，
 * 然后是没说过的新句子，最后才是已经稳的。
 */
export function nextSpeakingPrompts<T extends SpeakingPromptLike>(
  child: ChildProfile,
  prompts: T[],
  now = new Date()
): T[] {
  const rank = (prompt: T): [number, number] => {
    const record = child.speaking?.[prompt.id];
    const level = speakingLevel(record, now);
    if (level === "due") return [0, new Date(record!.dueAt).getTime()];
    if (level === "needs-practice") {
      const accuracy = record ? record.greatCount / Math.max(1, record.attempts) : 0;
      return [1, accuracy];
    }
    if (level === "new") return [2, prompts.indexOf(prompt)];
    if (level === "practising") return [3, new Date(record!.dueAt).getTime()];
    return [4, new Date(record!.dueAt).getTime()];
  };
  return [...prompts]
    .map((prompt) => ({ prompt, key: rank(prompt) }))
    .sort((a, b) => a.key[0] - b.key[0] || a.key[1] - b.key[1])
    .map((item) => item.prompt);
}

export function speakingRecordFor(child: ChildProfile, promptId: string): SpeakingRecord | undefined {
  return child.speaking?.[promptId];
}
