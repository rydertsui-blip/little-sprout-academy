import { describe, expect, it } from "vitest";
import { SPEAKING_PROMPTS } from "../content/speaking";
import { createChildProfile } from "../lib/profile";
import {
  nextSpeakingPrompts,
  recordSpeakingAttempt,
  speakingLevel,
  speakingProgress,
  SPEAKING_INTERVALS
} from "./speaking";

const prompt = SPEAKING_PROMPTS[0];

describe("speaking evidence", () => {
  it("records a retry as needs-practice and schedules it for tomorrow", () => {
    const child = createChildProfile("小星", "star");
    const at = new Date("2026-11-20T10:00:00Z");
    recordSpeakingAttempt(child, prompt, "retry", at);
    const record = child.speaking![prompt.id];
    expect(record.attempts).toBe(1);
    expect(record.greatCount).toBe(0);
    expect(record.stage).toBe(0);
    expect(record.dueAt).toBe(new Date(at.getTime() + 24 * 60 * 60 * 1000).toISOString());
    expect(speakingLevel(record, at)).toBe("needs-practice");
  });

  it("only advances the stage when the due time has been reached", () => {
    const child = createChildProfile("小星", "star");
    const first = new Date("2026-11-20T10:00:00Z");
    recordSpeakingAttempt(child, prompt, "great", first);
    expect(child.speaking![prompt.id].stage).toBe(1);
    // same sitting: repeated praise must not fast-forward mastery
    recordSpeakingAttempt(child, prompt, "great", new Date("2026-11-20T10:05:00Z"));
    expect(child.speaking![prompt.id].stage).toBe(1);
    // next day, after the due time: it advances
    const nextDay = new Date(first.getTime() + SPEAKING_INTERVALS[0] * 24 * 60 * 60 * 1000 + 60_000);
    recordSpeakingAttempt(child, prompt, "great", nextDay);
    expect(child.speaking![prompt.id].stage).toBe(2);
  });

  it("a retry after a good run resets the stage and asks for it again tomorrow", () => {
    const child = createChildProfile("小星", "star");
    const first = new Date("2026-11-20T10:00:00Z");
    recordSpeakingAttempt(child, prompt, "great", first);
    const later = new Date("2026-11-25T10:00:00Z");
    recordSpeakingAttempt(child, prompt, "retry", later);
    expect(child.speaking![prompt.id].stage).toBe(0);
    expect(speakingLevel(child.speaking![prompt.id], later)).toBe("needs-practice");
  });

  it("orders the queue: due first, then shaky, then new, steady last", () => {
    const child = createChildProfile("小星", "star");
    const base = new Date("2026-11-20T10:00:00Z");
    const [a, b, c, d] = SPEAKING_PROMPTS;
    recordSpeakingAttempt(child, a, "great", base); // due eventually
    recordSpeakingAttempt(child, b, "retry", base); // needs practice
    // c stays new
    // d becomes steady in the future
    child.speaking![d.id] = {
      promptId: d.id,
      language: d.language,
      category: d.category ?? "word",
      attempts: 4,
      greatCount: 4,
      lastGrade: "great",
      firstPracticedAt: base.toISOString(),
      lastPracticedAt: base.toISOString(),
      stage: 3,
      dueAt: new Date(base.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString()
    };
    const now = new Date(base.getTime() + 2 * 24 * 60 * 60 * 1000);
    const order = nextSpeakingPrompts(child, [a, b, c, d], now).map((item) => item.id);
    expect(order[0]).toBe(a.id);
    expect(order[1]).toBe(b.id);
    expect(order[2]).toBe(c.id);
    expect(order[3]).toBe(d.id);
  });

  it("reports progress and the weakest prompts for the grown-ups", () => {
    const child = createChildProfile("小星", "star");
    const base = new Date("2026-11-20T10:00:00Z");
    const [a, b] = SPEAKING_PROMPTS;
    recordSpeakingAttempt(child, a, "great", base);
    recordSpeakingAttempt(child, b, "retry", base);
    recordSpeakingAttempt(child, b, "retry", base);
    const progress = speakingProgress(child, SPEAKING_PROMPTS.slice(0, 4), base);
    expect(progress.practiced).toBe(2);
    expect(progress.total).toBe(4);
    expect(progress.needsPractice).toBe(1);
    expect(progress.weakPrompts[0].promptId).toBe(b.id);
  });
});
