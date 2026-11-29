import { describe, expect, it } from "vitest";
import { UI_COPY, UI_COPY_EN } from "./copy";

function shapeKeys(value: unknown, prefix = ""): string[] {
  if (value === null || typeof value !== "object") return [];
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return [path, ...shapeKeys(child, path)];
  });
}

describe("ui copy parity", () => {
  it("keeps the Chinese and English dictionaries structurally identical", () => {
    const zh = shapeKeys(UI_COPY).sort();
    const en = shapeKeys(UI_COPY_EN).sort();
    const missingInEn = zh.filter((key) => !en.includes(key));
    const missingInZh = en.filter((key) => !zh.includes(key));
    expect(missingInEn, `missing in English copy: ${missingInEn.join(", ")}`).toEqual([]);
    expect(missingInZh, `missing in Chinese copy: ${missingInZh.join(", ")}`).toEqual([]);
  });

  it("never ships an empty user-facing string", () => {
    const empties: string[] = [];
    const walk = (value: unknown, path: string) => {
      if (typeof value === "string") {
        if (!value.trim()) empties.push(path);
        return;
      }
      if (value && typeof value === "object") {
        for (const [key, child] of Object.entries(value as Record<string, unknown>)) walk(child, path ? `${path}.${key}` : key);
      }
    };
    walk(UI_COPY, "zh");
    walk(UI_COPY_EN, "en");
    expect(empties).toEqual([]);
  });
});
