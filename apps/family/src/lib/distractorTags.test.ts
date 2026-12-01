import { describe, expect, it } from "vitest";
import { QUESTIONS } from "../content/catalog";
import { borrowAcrossZero, classifyNumericMistake, findSolvedSubtraction, inferDistractorTags, parseArithmeticPrompt, smallerFromLarger } from "./distractorTags";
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

  it("finds only subtractions whose stated result is the answer", () => {
    expect(findSolvedSubtraction("48 − 15 = 33 apples.", "33")).toEqual({ a: 48, b: 15, result: 33 });
    expect(findSolvedSubtraction("45 − 18 = 27, then 27 + 12 = 39.", "39")).toBeNull();
    expect(findSolvedSubtraction("6 + 6 − 1 = 11 runners.", "11")).toBeNull();
  });

  it("gives every borrow-subtraction question a named diagnostic option", () => {
    let applicable = 0;
    let covered = 0;
    for (const question of QUESTIONS) {
      if (question.kind !== "choice" || question.subject !== "math") continue;
      const choice = question as ChoiceQuestion;
      const solved = findSolvedSubtraction(`${choice.prompt}. ${choice.explanation}`, choice.correctAnswer);
      if (!solved) continue;
      const diagnostic = borrowAcrossZero(solved.a, solved.b) ?? smallerFromLarger(solved.a, solved.b);
      if (diagnostic === null || diagnostic === solved.result) continue;
      applicable += 1;
      if (choice.options.includes(String(diagnostic))) covered += 1;
      expect(choice.distractorTags?.[String(diagnostic)]).toBe(
        borrowAcrossZero(solved.a, solved.b) !== null ? "borrow-across-zero" : "smaller-from-larger"
      );
    }
    expect(applicable).toBeGreaterThan(5);
    expect(covered).toBe(applicable);
  });

  it("tags every cloze distractor with a language reason", () => {
    const cloze = QUESTIONS.filter((question) => question.kind === "choice" && question.skillId === "english-cloze-passage") as ChoiceQuestion[];
    expect(cloze).toHaveLength(17);
    for (const question of cloze) {
      for (const option of question.options) {
        if (option === question.correctAnswer) continue;
        expect(question.distractorTags?.[option], `${question.id} ${option}`).toBeTruthy();
      }
    }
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
