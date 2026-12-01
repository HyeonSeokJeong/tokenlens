import type { Cost, Model, Prices, Settings } from "./types";

export const MONTH_DAYS = 30;

export function normalizeSettings(s: Partial<Settings>, fxDefault: number): Settings {
  const num = (v: unknown, fallback: number) => {
    const n = typeof v === "string" ? Number(v.replace(/,/g, "")) : Number(v);
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  };
  return {
    outputTokens: Math.min(1_000_000, Math.round(num(s.outputTokens, 500))),
    callsPerDay: Math.min(100_000_000, Math.round(num(s.callsPerDay, 1000))),
    cacheHit: Math.min(0.95, Math.max(0, num(s.cacheHit, 0))),
    batch: Boolean(s.batch),
    fx: num(s.fx, fxDefault) || fxDefault,
  };
}

/** Prices that actually apply to a request of this input size (long-context tiers included). */
export function applicablePrices(model: Model, inputTokens: number): { prices: Prices; longContext: boolean } {
  if (model.longContext && inputTokens > model.longContext.fromInputTokens) {
    return { prices: model.longContext.prices, longContext: true };
  }
  return { prices: model.prices, longContext: false };
}

/**
 * Cost of one request. Cached input is billed at the cache-read price, the rest at the
 * (optionally batch) input price, and output at the (optionally batch) output price.
 */
export function costPerRequest(model: Model, inputTokens: number, settings: Settings): Cost {
  const { prices: p, longContext } = applicablePrices(model, inputTokens);
  const batchOk = !longContext && settings.batch && p.batchInput != null && p.batchOutput != null;
  const inPrice = batchOk ? p.batchInput! : p.input;
  const outPrice = batchOk ? p.batchOutput! : p.output;
  const hit = p.cacheRead != null ? settings.cacheHit : 0;
  const cachedTokens = inputTokens * hit;
  const freshTokens = inputTokens - cachedTokens;

  const input = (freshTokens * inPrice) / 1e6;
  const cached = (cachedTokens * (p.cacheRead ?? 0)) / 1e6;
  const output = (settings.outputTokens * outPrice) / 1e6;

  return {
    input,
    cached,
    output,
    total: input + cached + output,
    batchApplied: batchOk,
    longContextApplied: longContext,
    tokens: inputTokens,
  };
}

export function dailyCost(model: Model, inputTokens: number, settings: Settings): number {
  return costPerRequest(model, inputTokens, settings).total * settings.callsPerDay;
}

export function monthlyCost(model: Model, inputTokens: number, settings: Settings): number {
  return dailyCost(model, inputTokens, settings) * MONTH_DAYS;
}

export function monthlyWithHit(model: Model, inputTokens: number, settings: Settings, hit: number): number {
  return monthlyCost(model, inputTokens, { ...settings, cacheHit: hit });
}

export function contextUsage(model: Model, inputTokens: number, settings: Settings): number {
  if (!model.context) return 0;
  return (inputTokens + settings.outputTokens) / model.context;
}
