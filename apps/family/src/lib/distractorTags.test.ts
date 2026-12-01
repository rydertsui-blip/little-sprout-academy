import { describe, expect, it } from "vitest";
import { QUESTIONS } from "../content/catalog";
import { borrowAcrossZero, classifyNumericMistake, inferDistractorTags, parseArithmeticPrompt, smallerFromLarger } from "./distractorTags";
import type { ChoiceQuestion } from "./types";

describe("distractor mistake tags", () => {
  it("recognises smaller-from-larger subtraction", () => {
    expect(smallerFromLarger(52, 27)).toBe(35);
    expect(classifyNumericMistake("52 - 27 = ?", 25, 35)).toBe("smaller-from-larger");
  });

  it("recognises borrowing across a zero without reducing the next column", () => {
    expect(borrowAcrossZero(602, 437)).toBe(265);
    expect(classifyNumericMistake("602 - 437 = ?", 165, 265)).toBe("borrow-across-zero");
  });

  it("keeps ordinary place-value and operation slips distinct", () => {
    expect(classifyNumericMistake("34 + 25 = ?", 59, 49)).toBe("place-value");
    expect(classifyNumericMistake("52 - 27 = ?", 25, 79)).toBe("operation-swap");
  });

  it("parses both equation and worded arithmetic prompts", () => {
    expect(parseArithmeticPrompt("67 - 32 = ?")).toEqual({ a: 67, b: 32, op: "-" });
    expect(parseArithmeticPrompt("What is 34 + 25?")).toEqual({ a: 34, b: 25, op: "+" });
    expect(parseArithmeticPrompt("A shop has 45 apples and sells 18.")).toBeNull();
  });

  it("only labels options that are actually present", () => {
    const tags = inferDistractorTags("52 - 27 = ?", "25", ["25", "35", "79"]);
    expect(tags).toEqual({ 35: "smaller-from-larger", 79: "operation-swap" });
  });

  it("keeps every authored tag valid across the whole question bank", () => {
    let tagged = 0;
    for (const question of QUESTIONS) {
      if (question.kind !== "choice") continue;
      const tags = (question as ChoiceQuestion).distractorTags;
      if (!tags) continue;
      tagged += 1;
      for (const [option, tag] of Object.entries(tags)) {
        expect(question.options, `${question.id} option ${option}`).toContain(option);
        expect(option).not.toBe(question.correctAnswer);
        expect(tag).not.toBe("guess");
      }
    }
    expect(tagged).toBeGreaterThan(80);
  });
});
