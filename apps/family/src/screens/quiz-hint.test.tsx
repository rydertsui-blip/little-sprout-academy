import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QuizScreen } from "../App";
import { QUESTIONS } from "../content/catalog";
import { hintForQuestion } from "../content/hints";
import type { ChoiceQuestion } from "../lib/types";

const sumQuestion = QUESTIONS.find((q) => q.skillId === "math-add-sub-100" && q.kind === "choice") as ChoiceQuestion;
const mandarinQuestion = QUESTIONS.find((q) => q.subject === "mandarin" && q.kind === "choice" && !q.passage) as ChoiceQuestion;

describe("quiz hints only appear when the child is stuck", () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("hides the hint before the first attempt", () => {
    render(<QuizScreen question={sumQuestion} feedback={null} onAnswer={async () => true} onNext={() => {}} isNewSkill={false} />);
    expect(screen.queryByRole("button", { name: "Hint" })).not.toBeInTheDocument();
  });

  it("opens the question-specific hint after a wrong answer", async () => {
    const wrong = sumQuestion.options.find((option) => option !== sumQuestion.correctAnswer)!;
    render(<QuizScreen question={sumQuestion} feedback={null} onAnswer={async () => true} onNext={() => {}} isNewSkill={false} />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: wrong }));
    });
    expect(screen.getByText("Sprout's hint")).toBeInTheDocument();
    expect(screen.getAllByText(hintForQuestion(sumQuestion, "en")).length).toBeGreaterThan(0);
  });

  it("shows the Chinese hint card for a Chinese question", async () => {
    const wrong = mandarinQuestion.options.find((option) => option !== mandarinQuestion.correctAnswer)!;
    render(<QuizScreen question={mandarinQuestion} feedback={null} onAnswer={async () => true} onNext={() => {}} isNewSkill={false} />);
    expect(screen.queryByRole("button", { name: "提示" })).not.toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: wrong }));
    });
    expect(screen.getByText("小芽提示")).toBeInTheDocument();
    expect(screen.getAllByText(hintForQuestion(mandarinQuestion, "zh")).length).toBeGreaterThan(0);
  });

  it("offers the hint after 25 seconds without an answer", () => {
    vi.useFakeTimers();
    render(<QuizScreen question={sumQuestion} feedback={null} onAnswer={async () => true} onNext={() => {}} isNewSkill={false} />);
    expect(screen.queryByRole("button", { name: "Hint" })).not.toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(26000);
    });
    expect(screen.getByRole("button", { name: "Hint" })).toBeInTheDocument();
    expect(screen.queryByText("Sprout's hint")).not.toBeInTheDocument();
  });
});
