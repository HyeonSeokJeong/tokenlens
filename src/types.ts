export type Lang = "ko" | "en";
export type Lab = "openai" | "anthropic" | "google" | "xai" | "deepseek" | "qwen";
export type ScriptClass = "hangul" | "latin" | "code" | "cjk" | "other";

export interface Prices {
  input: number;
  output: number;
  cacheRead: number | null;
  cacheWrite: number | null;
  batchInput: number | null;
  batchOutput: number | null;
}

export interface PriceChange {
  effective: string;
  scope: "applied" | "upcoming";
  before?: Partial<Prices>;
  after?: Partial<Prices>;
  source: string;
}

export interface Model {
  id: string;
  name: string;
  lab: Lab;
  tier: "flagship" | "balanced" | "budget";
  context: number;
  maxOutput: number;
  prices: Prices;
  tokenizer: { family: string; mode: "exact" | "estimate"; encoding?: string };
  source: string;
  priceUpdated: string;
  change?: PriceChange;
  longContext?: { fromInputTokens: number; prices: Prices; source: string };
}

export interface Calibration {
  label: { ko: string; en: string };
  multiplier: Record<ScriptClass, number>;
  bandPct: number;
  basis: string | null;
  basisDate: string | null;
  method: { ko: string; en: string };
}

export interface DatasetMeta {
  updatedAt: string;
  pricesCheckedAt: string;
  priceFile: string;
  priceFileNote: string;
  fx: { rate: number; asOf: string; source: string; sourceName: string };
  baseline: string;
}

export interface Dataset {
  meta: DatasetMeta;
  calibration: Record<string, Calibration>;
  models: Model[];
}

export interface Settings {
  outputTokens: number;
  callsPerDay: number;
  cacheHit: number; // 0..1
  batch: boolean;
  fx: number;
}

export interface Cost {
  input: number;
  cached: number;
  output: number;
  total: number;
  batchApplied: boolean;
  longContextApplied: boolean;
  tokens: number;
}
