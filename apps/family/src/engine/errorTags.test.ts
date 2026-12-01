import { describe, expect, it } from "vitest";
import { QUESTIONS } from "../content/catalog";
import { createChildProfile } from "../lib/profile";
import { classifyError, errorTagLine, recordErrorTag, topErrorTag } from "./errorTags";
import type { ChoiceQuestion, Question } from "../lib/types";

function choice(partial: Partial<ChoiceQuestion> & Pick<ChoiceQuestion, "prompt" | "correctAnswer" | "options">): Question {
  return {
    id: "q-test",
    subject: "math",
    skillId: "math-two-digit-addition",
    instruction: "",
    explanation: "",
    difficulty: 2,
    template: "test",
    transferLevel: "same-context",
    contextKey: "test",
    diagnostic: false,
    reviewStatus: "verified",
    audit: {
      contentVersion: "test",
      author: "test",
      sourceRefs: [],
      automatedReview: "passed",
      humanLanguageReview: "approved",
      humanPedagogyReview: "approved",
      provenanceScope: "supplementary-practice"
    },
    kind: "choice",
    ...partial
  } as Question;
}

describe("error tags", () => {
  it("catches a place-value slip (off by exactly ten)", () => {
    const question = choice({ prompt: "What is 34 + 25?", correctAnswer: "59", options: ["59", "49", "69", "510"] });
    expect(classifyError(question, "49")).toBe("place-value");
  });

  it("catches swapped digits", () => {
    const question = choice({ prompt: "What is 12 + 11?", correctAnswer: "23", options: ["23", "32", "13", "21"] });
    expect(classifyError(question, "32")).toBe("digit-order");
  });

  it("catches using one of the numbers in the prompt instead of the answer", () => {
    const question = choice({ prompt: "A basket has 18 apples. 7 are eaten. How many are left?", correctAnswer: "11", options: ["11", "18", "7", "25"] });
    expect(classifyError(question, "18")).toBe("operation-swap");
  });

  it("catches an off-by-one count", () => {
    const question = choice({ prompt: "How many dots? 1 2 3 4 5 6", correctAnswer: "6", options: ["5", "6", "7", "8"] });
    expect(classifyError(question, "5")).toBe("off-by-one");
  });

  it("names smaller-from-larger subtraction instead of a generic tens slip", () => {
    const question = choice({ prompt: "What is 52 - 27?", correctAnswer: "25", options: ["25", "35", "79"] });
    expect(classifyError(question, "35")).toBe("smaller-from-larger");
  });

  it("names borrowing across a zero", () => {
    const question = choice({ prompt: "What is 602 - 437?", correctAnswer: "165", options: ["165", "265", "175"] });
    expect(classifyError(question, "265")).toBe("borrow-across-zero");
  });

  it("prefers an authored distractor tag over the generic heuristic", () => {
    const question = choice({
      prompt: "What is 52 - 27?",
      correctAnswer: "25",
      options: ["25", "35", "79"],
      distractorTags: { "35": "regroup" }
    });
    expect(classifyError(question, "35")).toBe("regroup");
  });

  it("names grammar, logic and vocabulary slips in cloze passages", () => {
    const cloze = QUESTIONS.filter((item) => item.kind === "choice" && item.skillId === "english-cloze-passage") as ChoiceQuestion[];
    const byAnswer = (answer: string) => cloze.find((item) => item.correctAnswer === answer)!;
    expect(classifyError(byAnswer("played"), "play")).toBe("grammar-tense");
    expect(classifyError(byAnswer("gives"), "give")).toBe("grammar-form");
    expect(classifyError(byAnswer("so"), "but")).toBe("connector-logic");
    expect(classifyError(byAnswer("hot"), "cold")).toBe("vocabulary-context");
    expect(errorTagLine("grammar-tense", "zh")).toContain("时态");
    expect(errorTagLine("connector-logic", "en")).toContain("contrast");
  });

  it("catches tone confusion in pinyin", () => {
    const question = choice({
      prompt: "Which pinyin is correct for 妈?",
      correctAnswer: "mā",
      options: ["mā", "má", "mǎ", "mà"],
      subject: "mandarin",
      skillId: "mandarin-pinyin-tones"
    });
    expect(classifyError(question, "mǎ")).toBe("tone");
  });

  it("catches a near-miss spelling", () => {
    const question = choice({
      prompt: "Which word is spelled correctly?",
      correctAnswer: "because",
      options: ["because", "becuase", "becose", "becouse"],
      subject: "english",
      skillId: "english-spelling"
    });
    expect(classifyError(question, "becuase")).toBe("spelling");
  });

  it("uses an inference hint instead of a keyword hint on inference questions", () => {
    const inference = QUESTIONS.find((item) => item.kind === "choice" && /inference/.test(item.skillId)) as ChoiceQuestion;
    const wrong = inference.options.find((option) => option !== inference.correctAnswer)!;
    expect(classifyError(inference, wrong)).toBe("inference-gap");
    expect(errorTagLine("inference-gap", "zh")).toContain("线索");
    expect(errorTagLine("inference-gap", "en")).toContain("clues");
  });

  it("falls back to keyword-miss on reading questions", () => {
    const reading = QUESTIONS.find((item) => item.kind === "choice" && /reading|inference/.test(item.skillId));
    expect(reading).toBeTruthy();
    const wrong = (reading as ChoiceQuestion).options.find((option) => option !== (reading as ChoiceQuestion).correctAnswer)!;
    expect(classifyError(reading!, wrong)).toBe("keyword-miss");
  });

  it("counts patterns per skill and exposes the dominant one", () => {
    const child = createChildProfile("小星", "star");
    recordErrorTag(child, "math-two-digit-addition", "place-value");
    expect(topErrorTag(child, "math-two-digit-addition")).toBeNull();
    recordErrorTag(child, "math-two-digit-addition", "place-value");
    recordErrorTag(child, "math-two-digit-addition", "guess");
    expect(topErrorTag(child, "math-two-digit-addition")).toEqual({ tag: "place-value", count: 2 });
    expect(errorTagLine("place-value", "zh")).toContain("十位");
    expect(errorTagLine("place-value", "en")).toContain("tens");
    expect(errorTagLine("smaller-from-larger", "zh")).toContain("借");
    expect(errorTagLine("borrow-across-zero", "en")).toContain("hundreds");
  });
});
