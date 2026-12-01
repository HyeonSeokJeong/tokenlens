import type { Lang } from "./types";

/** [Korean, English] — kept side by side so both languages stay in sync. */
const S: Record<string, [string, string]> = {
  skip: ["본문으로 건너뛰기", "Skip to content"],

  "hero.eyebrow": ["AI API 비용 계산기", "AI API cost calculator"],
  "hero.title": [
    "프롬프트의 <em>진짜</em> 토큰과 비용을, 실측으로",
    "The <em>real</em> token count and cost of your prompt",
  ],
  "hero.sub": [
    "OpenAI 공개 토크나이저(<code>o200k_base</code>·<code>cl100k_base</code>)로 브라우저에서 직접 세고, Claude·Gemini·Grok·DeepSeek·Qwen은 실측 보정값으로 추정합니다. 입력한 글은 어디로도 전송되지 않습니다.",
    "Count tokens right in your browser with OpenAI's public encodings (<code>o200k_base</code>, <code>cl100k_base</code>), and estimate Claude, Gemini, Grok, DeepSeek and Qwen from measured calibration ratios. Nothing you paste leaves your device.",
  ],
  "hero.badge1": ["20개 모델 · 2026-12-01 단가", "20 models · prices checked Dec 1, 2026"],
  "hero.badge2": ["캐시·배치·환율 반영", "Cache, batch and FX included"],
  "hero.badge3": ["한/영 · 모바일 지원", "Korean + English · mobile ready"],

  "input.title": ["프롬프트 / 텍스트", "Prompt / text"],
  "input.sampleKo": ["한국어 예시", "Korean sample"],
  "input.sampleEn": ["English", "English sample"],
  "input.sampleCode": ["코드", "Code"],
  "input.clear": ["지우기", "Clear"],
  "input.label": ["분석할 텍스트를 입력하세요", "Text to analyze"],
  "input.placeholder": [
    "프롬프트나 문서를 붙여 넣으세요. 입력하는 즉시 토큰과 비용이 계산됩니다.",
    "Paste a prompt or document. Tokens and cost update as you type.",
  ],
  "input.hint": ["브라우저 안에서만 계산됩니다 · 최대 200,000자", "Calculated locally · up to 200,000 characters"],
  "input.loading": ["토크나이저 불러오는 중…", "Loading tokenizer…"],

  "stat.chars": ["문자 수", "Characters"],
  "stat.charsNote": ["공백 포함", "including spaces"],
  "stat.words": ["단어 수", "Words"],
  "stat.wordsNote": ["공백 기준", "whitespace split"],
  "stat.tokensNote": ["GPT-5·6 계열 인코딩", "encoding of GPT-5 / GPT-6"],
  "stat.altTokens": ["cl100k_base", "cl100k_base"],
  "stat.altNote": ["GPT-4 세대 인코딩", "GPT-4 generation encoding"],
  "stat.ratio": ["문자당 토큰", "Tokens per character"],
  "stat.ratioNote": ["낮을수록 효율적", "lower is more efficient"],
  "stat.script": ["구성", "Script mix"],
  "stat.scriptNote": ["한글·영문·코드 비율", "Korean / Latin / code"],

  "badge.exact": ["실측", "measured"],
  "badge.est": ["추정", "estimated"],
  "badge.change": ["12/1 인상 반영", "Dec 1 increase applied"],
  "badge.best": ["최저가", "cheapest"],
  "badge.upcoming": ["2027-01-01 인상 예정", "price rise on 2027-01-01"],

  "set.output": ["응답 토큰 수", "Output tokens"],
  "set.outputHint": ["max_tokens / 예상 답변 길이", "max_tokens / expected answer length"],
  "set.calls": ["하루 호출 수", "Calls per day"],
  "set.cache": ["캐시 적중률", "Cache hit rate"],
  "set.cacheHint": ["프롬프트 캐시로 재사용되는 입력 비율", "share of input served from prompt cache"],
  "set.batch": ["배치(Batch) 단가", "Batch pricing"],
  "set.batchHint": ["50% 할인, 응답 지연 감수", "50% off, higher latency"],
  "set.fx": ["환율 (1 USD = ? KRW)", "FX rate (1 USD = ? KRW)"],
  "set.fxNote": ["{date} 기준 · 직접 수정 가능", "as of {date} · editable"],

  "table.title": ["모델별 토큰·비용 비교", "Tokens and cost, model by model"],
  "table.sub": [
    "입력 토큰은 지금 넣은 텍스트, 출력 토큰은 위에서 정한 값 기준입니다. 단가는 100만 토큰당 USD입니다.",
    "Input tokens are the text above; output tokens are the value you set. Prices are USD per million tokens.",
  ],
  "table.loading": ["토크나이저와 단가를 불러오는 중…", "Loading tokenizer and prices…"],
  "table.note": [
    "단가 출처: LiteLLM 모델 가격표 · 2026-12-01 확인. Gemini 4 Argon·Carbon은 12월 1일 인상가 반영.",
    "Prices: LiteLLM model price file, checked Dec 1, 2026. Dec 1 Gemini 4 Argon/Carbon increase applied.",
  ],
  "table.sources": ["출처 보기 ↓", "See sources ↓"],
  "table.disclaimer": [
    "<strong>≈ 표시는 추정값입니다.</strong> Claude·Gemini·Grok·DeepSeek·Qwen은 토크나이저가 공개되지 않아 실측 비율로 보정한 값이며, 실제 청구액에는 시스템 프롬프트·도구 정의·메시지 형식·추론(thinking) 토큰이 더해집니다.",
    "<strong>Values marked ≈ are estimates.</strong> Claude, Gemini, Grok, DeepSeek and Qwen do not publish browser-usable tokenizers, so their counts are calibrated from measurements. Real bills also include system prompts, tool definitions, message formatting and thinking tokens.",
  ],

  "filter.all": ["전체", "All"],
  "filter.other": ["기타", "Others"],
  "filter.exactOnly": ["실측 모델만", "Measured only"],

  "col.model": ["모델", "Model"],
  "col.input": ["입력 $/1M", "Input $/1M"],
  "col.output": ["출력 $/1M", "Output $/1M"],
  "col.cache": ["캐시 읽기", "Cache read"],
  "col.batch": ["배치 입/출력", "Batch in/out"],
  "col.cacheBatch": ["캐시 읽기 / 배치", "Cache read / Batch"],
  "col.context": ["컨텍스트", "Context"],
  "col.tokens": ["이 글의 토큰", "Tokens in this text"],
  "col.request": ["1회 요청", "Per request"],
  "col.daily": ["일일 비용", "Per day"],
  "col.monthly": ["월간 (30일)", "Per month (30d)"],
  "col.usage": ["컨텍스트 사용률", "Context used"],

  "footer.note": [
    "모든 계산은 방문자의 브라우저에서 실행됩니다. 입력한 텍스트는 수집·전송하지 않습니다.",
    "Every calculation runs in your browser. The text you paste is never collected or sent.",
  ],
  "footer.updated": ["단가 갱신", "Prices updated"],
  "footer.guide": ["계산 근거", "Method"],

  "js.copy": ["복사", "Copy"],
  "js.copied": ["복사됨", "Copied"],
  "js.truncated": [
    "200,000자까지만 계산합니다.",
    "Only the first 200,000 characters are counted.",
  ],
  "js.noCache": ["캐시 단가 없음", "no cache price"],
  "js.noBatch": ["배치 단가 없음", "no batch price"],
  "js.lab.openai": ["OpenAI", "OpenAI"],
  "js.lab.anthropic": ["Anthropic", "Anthropic"],
  "js.lab.google": ["Google", "Google"],
  "js.lab.other": ["기타", "Others"],
  "js.tier.flagship": ["플래그십", "flagship"],
  "js.tier.balanced": ["균형", "balanced"],
  "js.tier.budget": ["경량·저가", "budget"],
  "js.estTitle": [
    "실측 보정 추정값 · 오차 ±{band}% · 근거: {basis}",
    "Calibrated estimate · ±{band}% · basis: {basis}",
  ],
  "js.fx": ["환율 1 USD = ₩{rate}", "FX 1 USD = ₩{rate}"],
  "js.perRequest": ["1회", "per request"],
  "js.month": ["월", "mo"],
};

export function t(lang: Lang, key: string): string {
  const row = S[key];
  if (!row) {
    if (import.meta.env.DEV) console.warn("missing i18n key", key);
    return key;
  }
  return lang === "ko" ? row[0] : row[1];
}

export function has(lang: Lang, key: string): string | null {
  const row = S[key];
  return row ? (lang === "ko" ? row[0] : row[1]) : null;
}

export function fill(lang: Lang, key: string, vars: Record<string, string | number>): string {
  return t(lang, key).replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`));
}

/** Applies the dictionary to every [data-i18n] / [data-i18n-html] / [data-i18n-placeholder] node. */
export function applyI18n(lang: Lang, root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => {
    el.textContent = t(lang, el.dataset.i18n!);
  });
  root.querySelectorAll<HTMLElement>("[data-i18n-html]").forEach((el) => {
    el.innerHTML = t(lang, el.dataset.i18nHtml!);
  });
  root.querySelectorAll<HTMLElement>("[data-i18n-placeholder]").forEach((el) => {
    el.setAttribute("placeholder", t(lang, el.dataset.i18nPlaceholder!));
  });
}
