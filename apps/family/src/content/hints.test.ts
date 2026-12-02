import { describe, expect, it } from "vitest";
import { QUESTIONS } from "./catalog";
import { subjectLocale } from "./copy";
import { hintForQuestion } from "./hints";

describe("question-level hints", () => {
  it("gives every question a non-empty hint in both locales", () => {
    for (const question of QUESTIONS) {
      expect(hintForQuestion(question, "zh").trim(), question.id).not.toBe("");
      expect(hintForQuestion(question, "en").trim(), question.id).not.toBe("");
    }
  });

  it("names the actual numbers instead of repeating one skill-wide sentence", () => {
    const sums = QUESTIONS.filter((q) => q.skillId === "math-add-sub-100");
    const hints = new Set(sums.map((q) => hintForQuestion(q, "zh")));
    expect(hints.size).toBeGreaterThan(5);

    const first = sums.find((q) => q.prompt.startsWith("23 + 14"));
    const second = sums.find((q) => q.prompt.startsWith("52 + 31"));
    expect(first && hintForQuestion(first, "zh")).toContain("20 + 10");
    expect(second && hintForQuestion(second, "zh")).toContain("50 + 30");
  });

  it("points reading questions at the person or thing being asked about", () => {
    const colour = QUESTIONS.find((q) => q.prompt === "What colour is the ball?");
    const cat = QUESTIONS.find((q) => q.prompt === "Where is the cat?");
    expect(colour && hintForQuestion(colour, "en")).toContain("ball");
    expect(colour && hintForQuestion(colour, "en")).not.toContain("red");
    expect(cat && hintForQuestion(cat, "en")).toMatch(/the cat/i);
  });

  it("never puts the answer itself into a reading hint", () => {
    const leaks = QUESTIONS.filter((q) => {
      if (q.kind !== "choice" || !q.evidence) return false;
      const hint = hintForQuestion(q, subjectLocale(q.subject)).toLowerCase();
      return hint.includes(q.correctAnswer.toLowerCase());
    });
    expect(leaks.map((q) => q.id)).toEqual([]);
  });

  it("does not paste a whole multi-sentence passage as the hint", () => {
    const question = QUESTIONS.find((q) => q.id === "q-english-reading-13");
    expect(question && hintForQuestion(question, "en")).not.toContain("It is cold and windy");
    expect(question && hintForQuestion(question, "en")).toContain("look for the reason");
  });

  it("names the actual choices when a listening question asks which word was heard", () => {
    const listen = QUESTIONS.find((q) => q.skillId === "k2-english-listen");
    expect(listen).toBeTruthy();
    if (!listen || listen.kind !== "choice") return;
    const hint = hintForQuestion(listen, "en");
    expect(listen.options.some((option) => hint.includes(option))).toBe(true);
  });

  it("works the numbers inside a word problem", () => {
    const question = QUESTIONS.find((q) => q.prompt === "A number bond has 62 and 26. What is the total?");
    expect(question && hintForQuestion(question, "en")).toBe(
      "Split 62 and 26: tens first (60 + 20), then ones (2 + 6).",
    );
  });

  it("keeps English hints free of Chinese characters for Math and English questions", () => {
    const englishOnly = QUESTIONS.filter((q) => q.subject !== "mandarin");
    const leaked = englishOnly.filter((q) => /[\u4e00-\u9fff]/.test(hintForQuestion(q, "en")));
    expect(leaked.map((q) => q.id)).toEqual([]);
  });

  it("keeps hints short enough for a six-year-old to follow", () => {
    const tooLong = QUESTIONS.filter((q) => hintForQuestion(q, "zh").length > 120);
    expect(tooLong.map((q) => q.id)).toEqual([]);
  });
});
