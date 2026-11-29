import { describe, expect, it } from "vitest";
import { HANDWRITING_CHARACTERS } from "../content/handwriting";
import { createChildProfile } from "../lib/profile";
import {
  handwritingLevel,
  handwritingProgress,
  nextHandwritingCharacter,
  recordHandwritingPractice
} from "./handwriting";

const DAY = 24 * 60 * 60 * 1000;

describe("handwriting evidence", () => {
  it("records a complete trace as evidence for character recognition", () => {
    const child = createChildProfile("小星", "star");
    const entry = HANDWRITING_CHARACTERS[0];
    const updated = recordHandwritingPractice(child, entry, 0, new Date("2026-11-20T10:00:00Z"));
    expect(updated.handwriting[entry.character].bestMistakes).toBe(0);
    expect(updated.handwriting[entry.character].attempts).toBe(1);
    expect(updated.attempts.at(-1)?.questionId).toBe(`trace-${entry.character}`);
    expect(updated.evidence["mandarin-characters"].questionIds).toContain(`trace-${entry.character}`);
    expect(updated.evidence["mandarin-characters"].templates).toContain("handwriting-trace");
  });

  it("keeps the best result and does not inflate evidence for a repeated character", () => {
    const child = createChildProfile("小月", "moon");
    const entry = HANDWRITING_CHARACTERS[1];
    recordHandwritingPractice(child, entry, 3, new Date("2026-11-20T10:00:00Z"));
    const probabilityAfterFirst = child.evidence["mandarin-characters"].pKnown;
    recordHandwritingPractice(child, entry, 0, new Date("2026-11-21T10:00:00Z"));
    expect(child.handwriting[entry.character]).toMatchObject({ bestMistakes: 0, attempts: 2 });
    expect(child.evidence["mandarin-characters"].pKnown).toBe(probabilityAfterFirst);
  });

  it("marks a character as needing practice after a messy trace", () => {
    const child = createChildProfile("小星", "star");
    const entry = HANDWRITING_CHARACTERS[0];
    const at = new Date("2026-11-20T10:00:00Z");
    recordHandwritingPractice(child, entry, 3, at);
    const record = child.handwriting[entry.character];
    expect(record.cleanRuns).toBe(0);
    expect(record.stage).toBe(0);
    expect(handwritingLevel(record, at)).toBe("needs-practice");
  });

  it("only reaches steady after three spaced clean traces", () => {
    const child = createChildProfile("小星", "star");
    const entry = HANDWRITING_CHARACTERS[0];
    const start = new Date("2026-11-20T10:00:00Z");
    recordHandwritingPractice(child, entry, 0, start);
    recordHandwritingPractice(child, entry, 0, new Date(start.getTime() + 60_000));
    expect(child.handwriting[entry.character].stage).toBe(1);
    recordHandwritingPractice(child, entry, 0, new Date(start.getTime() + 2 * DAY));
    recordHandwritingPractice(child, entry, 0, new Date(start.getTime() + 6 * DAY));
    expect(child.handwriting[entry.character].stage).toBe(3);
    expect(handwritingLevel(child.handwriting[entry.character], new Date(start.getTime() + 6 * DAY))).toBe("steady");
  });

  it("puts a shaky character ahead of an unseen one", () => {
    const child = createChildProfile("小星", "star");
    const [first, second] = HANDWRITING_CHARACTERS;
    recordHandwritingPractice(child, second, 4, new Date("2026-11-20T10:00:00Z"));
    const next = nextHandwritingCharacter(child, HANDWRITING_CHARACTERS, new Date("2026-11-21T10:00:00Z"));
    expect(next.character).toBe(second.character);
    expect(next.character).not.toBe(first.character);
  });

  it("keeps moving forward through the curriculum after finishing a character", () => {
    const child = createChildProfile("小星", "star");
    const start = new Date("2026-11-20T10:00:00Z");
    recordHandwritingPractice(child, HANDWRITING_CHARACTERS[1], 5, start);
    const next = nextHandwritingCharacter(child, HANDWRITING_CHARACTERS, start, HANDWRITING_CHARACTERS[1].character, HANDWRITING_CHARACTERS[1].character);
    expect(next.character).toBe(HANDWRITING_CHARACTERS[2].character);
  });

  it("falls back to the curriculum order for brand-new characters", () => {
    const child = createChildProfile("小星", "star");
    const next = nextHandwritingCharacter(child, HANDWRITING_CHARACTERS, new Date("2026-11-20T10:00:00Z"));
    expect(next.character).toBe(HANDWRITING_CHARACTERS[0].character);
  });

  it("reports practised, steady and shaky counts", () => {
    const child = createChildProfile("小星", "star");
    const [a, b] = HANDWRITING_CHARACTERS;
    const start = new Date("2026-11-20T10:00:00Z");
    recordHandwritingPractice(child, a, 0, start);
    recordHandwritingPractice(child, a, 0, new Date(start.getTime() + 2 * DAY));
    recordHandwritingPractice(child, a, 0, new Date(start.getTime() + 6 * DAY));
    recordHandwritingPractice(child, b, 2, start);
    const progress = handwritingProgress(child, HANDWRITING_CHARACTERS.slice(0, 4), start);
    expect(progress.practised).toBe(2);
    expect(progress.steady).toBe(1);
    expect(progress.needsPractice).toBe(1);
    expect(progress.total).toBe(4);
  });
});
