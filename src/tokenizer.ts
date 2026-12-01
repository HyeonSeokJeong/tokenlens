import type { Tiktoken, TiktokenBPE } from "js-tiktoken/lite";
import type { ScriptClass } from "./types";

export type Encoding = "o200k_base" | "cl100k_base";

const MAX_CHARS = 200_000;

let tiktokenCtor: Promise<new (ranks: TiktokenBPE) => Tiktoken> | null = null;
const encoders = new Map<Encoding, Promise<Tiktoken>>();

function getCtor() {
  if (!tiktokenCtor) {
    tiktokenCtor = import("js-tiktoken/lite").then((m) => m.Tiktoken);
  }
  return tiktokenCtor;
}

/** Loads an encoding's BPE ranks as their own chunk, only when first needed. */
export function loadEncoding(enc: Encoding): Promise<Tiktoken> {
  let p = encoders.get(enc);
  if (!p) {
    p = (async () => {
      const [Ctor, ranks] = await Promise.all([
        getCtor(),
        enc === "o200k_base"
          ? import("js-tiktoken/ranks/o200k_base").then((m) => m.default as TiktokenBPE)
          : import("js-tiktoken/ranks/cl100k_base").then((m) => m.default as TiktokenBPE),
      ]);
      return new Ctor(ranks);
    })();
    encoders.set(enc, p);
  }
  return p;
}

export function isLoaded(enc: Encoding): boolean {
  return encoders.has(enc);
}

const RE_HANGUL = /[\u1100-\u11FF\u3131-\u318E\uA960-\uA97F\uAC00-\uD7A3]/;
const RE_CJK = /[\u2E80-\u2FDF\u3005-\u3007\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/;
const RE_LATIN = /[A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u024F\u0370-\u03FF\u0400-\u04FF]/;
const RE_DIGIT = /[0-9]/;

function classify(ch: string): ScriptClass {
  if (RE_HANGUL.test(ch)) return "hangul";
  if (RE_CJK.test(ch)) return "cjk";
  if (RE_LATIN.test(ch) || RE_DIGIT.test(ch)) return "latin";
  if (/\s/.test(ch)) return "other"; // spaces join the current run
  return "code";
}

export interface Analysis {
  chars: number;
  charsNoSpace: number;
  words: number;
  lines: number;
  truncated: boolean;
  o200k: number;
  cl100k: number | null;
  classTokens: Record<ScriptClass, number>;
  classChars: Record<ScriptClass, number>;
}

const EMPTY_CLASSES = (): Record<ScriptClass, number> => ({ hangul: 0, latin: 0, code: 0, cjk: 0, other: 0 });

function splitRuns(text: string): Array<{ cls: ScriptClass; text: string }> {
  const runs: Array<{ cls: ScriptClass; text: string }> = [];
  let currentCls: ScriptClass | null = null;
  let current = "";
  for (const ch of text) {
    const cls = classify(ch);
    const nextCls: ScriptClass = cls === "other" && currentCls ? currentCls : cls;
    if (nextCls !== currentCls && current) {
      runs.push({ cls: currentCls!, text: current });
      current = "";
    }
    currentCls = nextCls;
    current += ch;
  }
  if (current && currentCls) runs.push({ cls: currentCls, text: current });
  return runs;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

const analysisCache = new Map<string, Analysis>();

/** Counts characters, words and tokens, and records how the text splits across scripts. */
export async function analyze(text: string, withCl100k = false): Promise<Analysis> {
  const key = text + (withCl100k ? "\u0000c" : "");
  const cached = analysisCache.get(key);
  if (cached) return cached;

  const source = text.slice(0, MAX_CHARS);
  const truncated = text.length > MAX_CHARS;
  const o200kEnc = await loadEncoding("o200k_base");
  const cl100kEnc = withCl100k ? await loadEncoding("cl100k_base") : null;

  const classTokens = EMPTY_CLASSES();
  const classChars = EMPTY_CLASSES();
  let o200k = 0;

  for (const run of splitRuns(source)) {
    const n = o200kEnc.encode(run.text, [], []).length;
    o200k += n;
    if (run.cls !== "other") {
      classTokens[run.cls] += n;
      classChars[run.cls] += run.text.length;
    } else {
      classTokens.other += n;
      classChars.other += run.text.length;
    }
  }

  const result: Analysis = {
    chars: text.length,
    charsNoSpace: (text.match(/\S/g) || []).length,
    words: countWords(source),
    lines: source ? source.split("\n").length : 0,
    truncated,
    o200k,
    cl100k: cl100kEnc ? cl100kEnc.encode(source, [], []).length : null,
    classTokens,
    classChars,
  };

  if (analysisCache.size > 6) analysisCache.clear();
  analysisCache.set(key, result);
  return result;
}

export interface Estimate {
  tokens: number;
  band: number; // ± fraction, e.g. 0.07
}

/** Applies a family's measured per-script multipliers to the o200k baseline. */
export function estimateTokens(
  analysis: Pick<Analysis, "o200k" | "classTokens">,
  family: string,
  calibration: Record<string, { multiplier: Record<ScriptClass, number>; bandPct: number }>,
): Estimate {
  const cal = calibration[family];
  if (!cal) return { tokens: analysis.o200k, band: 0 };
  const m = cal.multiplier;
  let sum = 0;
  for (const cls of Object.keys(m) as ScriptClass[]) {
    sum += (analysis.classTokens[cls] || 0) * m[cls];
  }
  // The "other" bucket (spaces, punctuation runs) follows the family's mixed-text multiplier.
  return { tokens: Math.max(1, Math.round(sum)), band: cal.bandPct / 100 };
}

export const SAMPLE_TEXTS = {
  ko: "우리 서비스의 결제 실패 로그를 분석해 줘. 지난 7일 동안 카드 거절이 3.2% 늘었고, 그중 60%는 해외 발급 카드에서 발생했어. 원인 후보를 정리하고 재시도 로직을 어떻게 바꿔야 하는지 코드 예시와 함께 알려 줘. 특히 idempotency key 처리는 꼭 포함해 줘.",
  en: "Analyze the payment failure logs for our service. Card declines rose 3.2% over the past seven days, and 60% of them came from foreign-issued cards. List the likely causes and show how to change our retry logic, with a code example. Please cover idempotency keys as well.",
  code: `async function chargeWithRetry(order: Order, attempts = 3) {
  for (let i = 0; i < attempts; i++) {
    try {
      return await payments.charge({
        amount: order.amount,
        currency: "usd",
        source: order.token,
      }, { idempotencyKey: \`\${order.id}:\${i}\` });
    } catch (err) {
      if (err.code !== "rate_limit") throw err;
      await sleep(2 ** i * 250);
    }
  }
  throw new Error("charge failed");
}`,
} as const;

/** A Korean/English pair with the same meaning, used for the language comparison table. */
export const PARALLEL_SENTENCE = {
  ko: "지난 분기 대비 매출이 12% 늘었지만, 신규 고객 확보 비용은 오히려 8% 줄었습니다. 다음 분기에는 재구매율을 끌어올리는 데 집중할 계획입니다.",
  en: "Revenue grew 12% compared with last quarter, while the cost of acquiring new customers actually fell 8%. Next quarter we plan to focus on raising the repurchase rate.",
};
