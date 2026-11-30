import { describe, expect, it } from "vitest";

import { formatPromptText } from "./formatPrompt";

describe("formatPromptText", () => {
  it("uses a typographic minus in pure arithmetic prompts", () => {
    expect(formatPromptText("67 - 32 = ?")).toBe("67 − 32 = ?");
    expect(formatPromptText("7-2")).toBe("7 − 2");
  });

  it("leaves word problems and reading prompts untouched", () => {
    expect(formatPromptText("How many sides does a square have?")).toBe("How many sides does a square have?");
    expect(formatPromptText("What is 67 - 32?")).toBe("What is 67 - 32?");
    expect(formatPromptText("《静夜思》")).toBe("《静夜思》");
  });
});
