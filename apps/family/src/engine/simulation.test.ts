import { describe, expect, it } from "vitest";
import { createChildProfile } from "../lib/profile";
import { SKILLS } from "../content/catalog";
import { buildDailyPlan, createDailySession } from "./dailyPlan";
import { completeSession, createAdaptiveSession, recordSessionAnswer, selectNextQuestion } from "./session";
import { classifyMastery } from "./bkt";
import type { ChildProfile, SessionRecord, Subject } from "../lib/types";

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function runSession(child: ChildProfile, session: SessionRecord, rng: () => number, at: Date): SessionRecord {
  let current = session;
  let guard = 0;
  while (current.attempts.length < current.length) {
    const question = selectNextQuestion(child, current);
    if (!question) break;
    expect(current.attempts.some((attempt) => attempt.questionId === question.id)).toBe(false);
    const evidence = child.evidence[question.skillId];
    const mastery = evidence ? evidence.pKnown : 0.3;
    // 掌握度越高越可能答对，但保留噪声：模拟真实孩子
    const correct = rng() < Math.min(0.95, 0.25 + mastery * 0.7);
    current = recordSessionAnswer(child, current, { questionId: question.id, correct, hintUsed: false, at });
    guard += 1;
    if (guard > 40) break;
  }
  return current;
}

describe("adaptive engine simulation", () => {
  it("never produces invalid evidence across 60 simulated days", () => {
    const rng = mulberry32(20261130);
    const child = createChildProfile("模拟", "star", new Date("2026-11-01T00:00:00Z"));
    const subjects: Subject[] = ["math", "mandarin", "english"];
    let now = new Date("2026-11-01T09:00:00Z");

    for (let day = 0; day < 60; day += 1) {
      const subject = subjects[day % 3];
      const built = buildDailyPlan({ child, subject, dateKey: now.toISOString().slice(0, 10), questionCount: 8, now });
      if (built.status === "ready") {
        expect(built.plan.items).toHaveLength(8);
        expect(new Set(built.plan.items.map((item) => item.questionId)).size).toBe(8);
        const session = createDailySession(child, subject, built.plan, now);
        const finished = runSession(child, session, rng, now);
        const completed = completeSession(finished, child);
        expect(completed?.completedAt).toBeTruthy();
        child.sessions.push(completed!);
        delete child.activeSessions[subject];
      }
      now = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    }

    for (const skill of SKILLS) {
      const evidence = child.evidence[skill.id];
      expect(Number.isFinite(evidence.pKnown)).toBe(true);
      expect(evidence.pKnown).toBeGreaterThanOrEqual(0);
      expect(evidence.pKnown).toBeLessThanOrEqual(1);
      expect(evidence.reviewStage).toBeGreaterThanOrEqual(0);
      expect(evidence.reviewStage).toBeLessThanOrEqual(5);
      expect(evidence.nEff).toBeGreaterThanOrEqual(0);
      expect(evidence.independentCorrect).toBeLessThanOrEqual(evidence.nEff);
      expect(["unknown", "developing", "likely-secure", "secure"]).toContain(classifyMastery(evidence));
      if (evidence.dueAt) expect(Number.isNaN(new Date(evidence.dueAt).getTime())).toBe(false);
    }
    expect(child.attempts.length).toBeGreaterThan(200);
  });

  it("keeps moving forward instead of circling the same few review skills", () => {
    const rng = mulberry32(20261131);
    const child = createChildProfile("前进", "leaf", new Date("2026-11-01T00:00:00Z"));
    let now = new Date("2026-11-01T09:00:00Z");
    const practiced = new Set<string>();
    let newSkillDays = 0;

    for (let day = 0; day < 10; day += 1) {
      const built = buildDailyPlan({ child, subject: "math", dateKey: now.toISOString().slice(0, 10), questionCount: 8, now });
      expect(built.status).toBe("ready");
      if (built.status !== "ready") return;
      const planSkills = new Set(built.plan.items.map((item) => item.skillId));
      if ([...planSkills].some((skillId) => (child.evidence[skillId]?.nEff ?? 0) === 0)) newSkillDays += 1;
      planSkills.forEach((skillId) => practiced.add(skillId));
      const session = createDailySession(child, "math", built.plan, now);
      const finished = runSession(child, session, rng, now);
      const completed = completeSession(finished, child);
      if (completed) child.sessions.push(completed);
      delete child.activeSessions.math;
      now = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    }

    expect(practiced.size).toBeGreaterThanOrEqual(6);
    expect(newSkillDays).toBeGreaterThanOrEqual(4);
  });

  it("completes a diagnostic ladder without repeating a question", () => {
    const rng = mulberry32(7);
    const child = createChildProfile("诊断", "moon", new Date("2026-11-01T00:00:00Z"));
    let session = createAdaptiveSession(child, "math", new Date("2026-11-01T09:00:00Z"), { kind: "diagnostic" });
    session = runSession(child, session, rng, new Date("2026-11-01T09:00:00Z"));
    const completed = completeSession(session, child);
    expect(completed).not.toBeNull();
    expect(completed!.attempts.length).toBeLessThanOrEqual(5);
  });
});
