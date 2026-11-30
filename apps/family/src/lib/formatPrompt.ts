/**
 * 纯算式题面（如 67 - 32 = ?）显示时换成真正的减号 −，
 * 眼距更接近课本排版；中英文句子题面保持原样。
 */
export function formatPromptText(text: string): string {
  if (!/^[\d\s+×÷=?-]+$/.test(text.trim())) return text;
  return text.replace(/\s*-\s*/g, " − ");
}
