import { describe, expect, it } from "vitest";
import { readingEvidence, redactAnswer } from "./readingEvidence";

describe("reading evidence", () => {
  it("returns a one-sentence passage as-is", () => {
    expect(readingEvidence("Tom has a red ball.", "red")).toBe("Tom has a red ball.");
  });

  it("returns the single sentence that contains the answer", () => {
    const passage = "Ben is at the park with his dog. The wind blows his red cap under a bench. He finds it.";
    expect(readingEvidence(passage, "red")).toBe("The wind blows his red cap under a bench.");
  });

  it("keeps a short multi-sentence passage whole when no sentence matches", () => {
    expect(readingEvidence("Tom sees dark clouds. He takes an umbrella.", "it may rain")).toBe("Tom sees dark clouds. He takes an umbrella.");
  });

  it("does not repeat a long multi-sentence passage", () => {
    const passage = "The library is quiet. Two boys run in and talk loudly. The librarian points at the sign. Everyone calms down.";
    expect(readingEvidence(passage, "keep quiet")).toBeUndefined();
  });

  it("hides the answer so the sentence remains a scaffold", () => {
    expect(redactAnswer("Tom has a red ball.", "red")).toBe("Tom has a ____ ball.");
    expect(redactAnswer("The cat is on the mat.", "on the mat")).toBe("The cat is ____.");
    expect(redactAnswer("小猫轻轻走。", "小猫")).toBe("____轻轻走。");
  });

  it("does not guess for long passages without a matching sentence", () => {
    const passage = Array.from({ length: 8 }, (_, index) => `Sentence number ${index} has unrelated details.`).join(" ");
    expect(readingEvidence(passage, "a fox")).toBeUndefined();
  });
});
