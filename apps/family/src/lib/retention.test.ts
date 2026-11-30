import { describe, expect, it } from "vitest";

import { createChildProfile } from "./profile";
import { MAX_ATTEMPTS_PER_CHILD, MAX_ATTEMPTS_PER_HOUSEHOLD, pruneHouseholdHistory } from "./retention";
import type { Attempt, HouseholdState } from "./types";

function attempt(index: number): Attempt {
  return {
    id: `attempt-${index}`,
    childId: "child",
    questionId: "q",
    skillId: "math-count-100",
    subject: "math",
    correct: true,
    hintUsed: false,
    createdAt: new Date(Date.UTC(2026, 0, 1) + index * 60000).toISOString(),
    sessionId: "session"
  } as Attempt;
}

function householdWith(count: number): HouseholdState {
  const child = createChildProfile("小星", "star", new Date("2026-01-01T00:00:00.000Z"));
  child.attempts = Array.from({ length: count }, (_, index) => attempt(index));
  return {
    version: 4,
    uiLocale: "zh",
    householdName: "家",
    parentName: "妈妈",
    pinHash: "hash",
    pinSalt: "salt",
    createdAt: "2026-01-01T00:00:00.000Z",
    children: [child]
  };
}

describe("pruneHouseholdHistory", () => {
  it("keeps every record while the child is under the cap", () => {
    const household = householdWith(10);
    expect(pruneHouseholdHistory(household)).toBe(household);
  });

  it("drops only the oldest attempts once the cap is exceeded", () => {
    const household = householdWith(MAX_ATTEMPTS_PER_CHILD + 5);
    const pruned = pruneHouseholdHistory(household);
    const kept = pruned.children[0].attempts;
    expect(kept).toHaveLength(MAX_ATTEMPTS_PER_CHILD);
    expect(kept[0].id).toBe("attempt-5");
    expect(kept.at(-1)?.id).toBe(`attempt-${MAX_ATTEMPTS_PER_CHILD + 4}`);
  });

  it("keeps the whole family under the household budget", () => {
    const base = householdWith(MAX_ATTEMPTS_PER_CHILD);
    const sibling = createChildProfile("小月", "moon", new Date("2026-01-01T00:00:00.000Z"));
    sibling.attempts = Array.from({ length: MAX_ATTEMPTS_PER_CHILD }, (_, index) => ({ ...attempt(index), id: `sibling-${index}` }));
    const household = { ...base, children: [base.children[0], sibling] };
    const pruned = pruneHouseholdHistory(household);
    const total = pruned.children.reduce((sum, child) => sum + child.attempts.length, 0);
    expect(total).toBe(MAX_ATTEMPTS_PER_HOUSEHOLD);
  });
});
