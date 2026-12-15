import type { SummaryMessage } from "@/lib/protocol";

/**
 * Small label shown next to an extractive summary, saying why the AI summary was not used;
 * null when nothing needs saying.
 */
export function summaryLabel(
  backend: SummaryMessage["backend"],
  fallbackReason?: SummaryMessage["fallback_reason"],
): string | null {
  if (backend !== "extractive") return null;
  return fallbackReason === "ai_failed"
    ? "Basic summary (AI summary failed)"
    : "Basic summary (no AI key)";
}
