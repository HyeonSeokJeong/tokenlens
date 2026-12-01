import "./styles.css";
import rawData from "./data/models.json";
import type { Dataset, Lang, Model, ScriptClass, Settings } from "./types";
import { applyI18n, fill, t } from "./i18n";
import { articleHtml, faqItems } from "./content";
import {
  analyze,
  estimateTokens,
  isLoaded,
  loadEncoding,
  PARALLEL_SENTENCE,
  SAMPLE_TEXTS,
  type Analysis,
} from "./tokenizer";
import {
  contextUsage,
  costPerRequest,
  monthlyCost,
  monthlyWithHit,
  normalizeSettings,
} from "./pricing";
import { compact, krw, num, pct, pricePerM, usd } from "./format";

const dataset = rawData as unknown as Dataset;
const models = dataset.models;
const FALLBACK_TEXT: Record<Lang, string> = { ko: SAMPLE_TEXTS.ko, en: SAMPLE_TEXTS.en };

type SortKey = "input" | "output" | "context" | "tokens" | "request" | "daily" | "monthly" | "usage";
type LabFilter = "all" | "openai" | "anthropic" | "google" | "other";

const STORE = {
  lang: "tl.lang",
  theme: "tl.theme",
  settings: "tl.settings",
  filter: "tl.filter",
  sort: "tl.sort",
  text: "tl.text",
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

const queryLang = new URLSearchParams(location.search).get("lang");
const initialLang: Lang =
  queryLang === "en" || queryLang === "ko" ? queryLang : document.documentElement.lang === "en" ? "en" : "ko";
const savedSettings = readJson<Partial<Settings>>(STORE.settings, {});
const savedFilter = readJson<{ lab: LabFilter; exactOnly: boolean }>(STORE.filter, { lab: "all", exactOnly: false });
const savedSort = readJson<{ key: SortKey; dir: 1 | -1 }>(STORE.sort, { key: "daily", dir: 1 });

const state = {
  lang: initialLang,
  text: localStorage.getItem(STORE.text) ?? FALLBACK_TEXT[initialLang],
  settings: normalizeSettings(savedSettings, dataset.meta.fx.rate),
  lab: savedFilter.lab ?? "all",
  exactOnly: Boolean(savedFilter.exactOnly),
  sort: { key: savedSort.key ?? "daily", dir: savedSort.dir === -1 ? -1 : 1 } as { key: SortKey; dir: 1 | -1 },
};

let analysis: Analysis | null = null;
let cl100kReady = false;
let renderToken = 0;

const $ = <T extends HTMLElement = HTMLElement>(sel: string): T => {
  const el = document.querySelector<T>(sel);
  if (!el) throw new Error(`missing element ${sel}`);
  return el;
};

const promptEl = $<HTMLTextAreaElement>("#prompt");
const bodyEl = $<HTMLTableSectionElement>("#models-body");
const loadingEl = $("#tok-loading");

/* ------------------------------------------------------------------ *
 * Initial paint
 * ------------------------------------------------------------------ */

function boot(): void {
  if (queryLang === "en" || queryLang === "ko") {
    localStorage.setItem(STORE.lang, queryLang);
    document.documentElement.lang = queryLang;
  }
  applyI18n(state.lang);
  syncLanguageUi();
  applyThemeUi();
  fillStaticText();
  renderArticle();
  wireEvents();
  promptEl.value = state.text;
  renderStats(null);
  renderTable();

  void initTokenizer();
}

function fillStaticText(): void {
  const fxSource = $<HTMLElement>("#fx-note");
  fxSource.textContent = fill(state.lang, "set.fxNote", { date: dataset.meta.fx.asOf });
  $("#footer-updated").textContent = dataset.meta.pricesCheckedAt;
  $("#year").textContent = String(new Date().getFullYear());
  $<HTMLInputElement>("#output-tokens").value = String(state.settings.outputTokens);
  $<HTMLInputElement>("#calls-day").value = String(state.settings.callsPerDay);
  $<HTMLInputElement>("#cache-hit").value = String(Math.round(state.settings.cacheHit * 100));
  $("#cache-hit-out").textContent = pct(state.settings.cacheHit);
  $<HTMLInputElement>("#batch-mode").checked = state.settings.batch;
  $<HTMLInputElement>("#fx-rate").value = String(state.settings.fx);
  $<HTMLInputElement>("#exact-only").checked = state.exactOnly;
}

async function initTokenizer(): Promise<void> {
  loadingEl.hidden = false;
  try {
    await loadEncoding("o200k_base");
  } catch (err) {
    loadingEl.hidden = true;
    console.error("tokenizer failed to load", err);
    bodyEl.innerHTML = `<tr><td colspan="10" class="table-empty">Tokenizer failed to load. Check the network and reload / 토크나이저를 불러오지 못했습니다. 새로고침해 주세요.</td></tr>`;
    return;
  }
  loadingEl.hidden = true;
  await recompute();

  // cl100k is only needed for the secondary tile and the language comparison table;
  // load it after the first useful paint so it never blocks the input.
  setTimeout(async () => {
    try {
      await loadEncoding("cl100k_base");
      cl100kReady = true;
      await recompute();
      void renderKoreanTable();
    } catch (err) {
      console.error("cl100k failed", err);
    }
  }, 900);
}

async function recompute(): Promise<void> {
  const token = ++renderToken;
  const text = state.text;
  const result = await analyze(text, cl100kReady);
  if (token !== renderToken) return;
  analysis = result;
  renderStats(result);
  renderTable();
  renderLive();
}

/* ------------------------------------------------------------------ *
 * Stats
 * ------------------------------------------------------------------ */

function renderStats(a: Analysis | null): void {
  const chars = a?.chars ?? state.text.length;
  const words = a?.words ?? (state.text.trim() ? state.text.trim().split(/\s+/).length : 0);
  $("#stat-chars").textContent = num(chars, state.lang);
  $("#stat-words").textContent = num(words, state.lang);

  const tokens = a?.o200k ?? null;
  $("#stat-tokens").textContent = tokens == null ? "—" : num(tokens, state.lang);
  $("#stat-tokens-alt").textContent = a?.cl100k != null ? num(a.cl100k, state.lang) : isLoaded("cl100k_base") ? "—" : "…";
  $("#stat-ratio").textContent =
    tokens && chars ? (tokens / chars).toFixed(2) : tokens === 0 ? "0.00" : "—";
  $("#stat-script").textContent = a ? scriptMix(a) : "—";

  const hint = $("#input-hint");
  hint.textContent = a?.truncated ? t(state.lang, "js.truncated") : t(state.lang, "input.hint");
  hint.style.color = a?.truncated ? "var(--warn)" : "";
}

function scriptMix(a: Analysis): string {
  const total = (Object.values(a.classChars) as number[]).reduce((x, y) => x + y, 0) || 1;
  const share = (cls: ScriptClass) => Math.round((a.classChars[cls] / total) * 100);
  const ko = state.lang === "ko";
  const parts: Array<[string, number]> = [
    [ko ? "한" : "KO", share("hangul")],
    [ko ? "영" : "EN", share("latin")],
    [ko ? "코드" : "code", share("code")],
  ];
  if (a.classChars.cjk > 0) parts.push(["CJK", share("cjk")]);
  const el = document.getElementById("stat-script");
  if (el) {
    el.title = parts.map(([k, v]) => `${k} ${v}%`).join(" · ");
  }
  return parts
    .filter(([, v]) => v > 0)
    .map(([k, v]) => `${k}${v}`)
    .join("·");
}

/* ------------------------------------------------------------------ *
 * Table
 * ------------------------------------------------------------------ */

interface Row {
  model: Model;
  tokens: number;
  band: number;
  exact: boolean;
  cost: ReturnType<typeof costPerRequest>;
  daily: number;
  monthly: number;
  usage: number;
}

function visibleModels(): Model[] {
  return models.filter((m) => {
    if (state.lab !== "all") {
      const group = m.lab === "openai" || m.lab === "anthropic" || m.lab === "google" ? m.lab : "other";
      if (group !== state.lab) return false;
    }
    if (state.exactOnly && m.tokenizer.mode !== "exact") return false;
    return true;
  });
}

function buildRows(): Row[] {
  const a = analysis;
  const rows: Row[] = visibleModels().map((model) => {
    let tokens = 0;
    let band = 0;
    const exact = model.tokenizer.mode === "exact";
    if (a) {
      if (exact) {
        tokens = a.o200k;
      } else {
        const est = estimateTokens(a, model.tokenizer.family, dataset.calibration);
        tokens = est.tokens;
        band = est.band;
      }
    }
    const cost = costPerRequest(model, tokens, state.settings);
    return {
      model,
      tokens,
      band,
      exact,
      cost,
      daily: cost.total * state.settings.callsPerDay,
      monthly: cost.total * state.settings.callsPerDay * 30,
      usage: contextUsage(model, tokens, state.settings),
    };
  });

  const { key, dir } = state.sort;
  const value = (r: Row): number => {
    switch (key) {
      case "input":
        return r.model.prices.input;
      case "output":
        return r.model.prices.output;
      case "context":
        return -r.model.context;
      case "tokens":
        return r.tokens;
      case "request":
        return r.cost.total;
      case "daily":
        return r.daily;
      case "monthly":
        return r.monthly;
      case "usage":
        return r.usage;
    }
  };
  rows.sort((x, y) => (value(x) - value(y)) * dir);
  return rows;
}

function labLabel(lab: Model["lab"]): string {
  return lab === "openai" ? "OpenAI" : lab === "anthropic" ? "Anthropic" : lab === "google" ? "Google" : lab === "xai" ? "xAI" : lab === "deepseek" ? "DeepSeek" : "Alibaba";
}

function tierLabel(model: Model): string {
  return t(state.lang, `js.tier.${model.tier}`);
}

function estTitle(model: Model, band: number): string {
  const cal = dataset.calibration[model.tokenizer.family];
  return fill(state.lang, "js.estTitle", {
    band: Math.round(band * 100),
    basis: cal?.basis ?? "—",
  });
}

function renderTable(): void {
  if (!analysis && state.text.length > 0) {
    bodyEl.innerHTML = `<tr><td colspan="10" class="table-empty">${t(state.lang, "table.loading")}</td></tr>`;
    return;
  }
  const rows = buildRows();
  const best = rows.reduce<Row | null>((acc, r) => (!acc || r.daily < acc.daily ? r : acc), null);
  const labels = {
    input: t(state.lang, "col.input"),
    output: t(state.lang, "col.output"),
    cacheBatch: t(state.lang, "col.cacheBatch"),
    context: t(state.lang, "col.context"),
    tokens: t(state.lang, "col.tokens"),
    request: t(state.lang, "col.request"),
    daily: t(state.lang, "col.daily"),
    monthly: t(state.lang, "col.monthly"),
    usage: t(state.lang, "col.usage"),
  };

  bodyEl.innerHTML = rows
    .map((r) => {
      const m = r.model;
      const p = m.prices;
      const isBest = best === r && rows.length > 1;
      const flags: string[] = [];
      if (r.exact) flags.push(`<span class="badge badge-exact">${t(state.lang, "badge.exact")}</span>`);
      else flags.push(`<span class="badge badge-est" title="${estTitle(m, r.band)}">≈ ±${Math.round(r.band * 100)}%</span>`);
      if (m.change?.scope === "applied") flags.push(`<span class="badge badge-change">${t(state.lang, "badge.change")}</span>`);
      if (m.change?.scope === "upcoming") flags.push(`<span class="badge badge-change">${t(state.lang, "badge.upcoming")}</span>`);
      if (isBest) flags.push(`<span class="badge badge-best">${t(state.lang, "badge.best")}</span>`);
      if (r.cost.longContextApplied) flags.push(`<span class="badge badge-est" title="Long-context surcharge applied">272K+</span>`);

      const usageClass = r.usage > 1 ? "danger" : r.usage > 0.8 ? "warn" : "";
      const usageWidth = Math.min(100, r.usage * 100);

      return `<tr class="${isBest ? "is-best" : ""}" data-model="${m.id}">
  <td class="col-model">
    <div class="model-name">${m.name}</div>
    <span class="model-lab">${labLabel(m.lab)} · ${tierLabel(m)} · <a href="${m.source}" target="_blank" rel="noopener nofollow">${num(m.context, state.lang)} ctx</a></span>
    <div class="model-flags">${flags.join("")}</div>
  </td>
  <td data-label="${labels.input}"><span class="num">${pricePerM(p.input)}</span></td>
  <td data-label="${labels.output}"><span class="num">${pricePerM(p.output)}</span></td>
  <td class="col-price-cache" data-label="${labels.cacheBatch}"><span class="num">${p.cacheRead == null ? "—" : pricePerM(p.cacheRead)}</span><span class="cost-krw">${
    p.batchInput == null || p.batchOutput == null
      ? t(state.lang, "js.noBatch")
      : `${pricePerM(p.batchInput)} / ${pricePerM(p.batchOutput)}`
  }</span></td>
  <td data-label="${labels.context}"><span class="num-sm">${compact(m.context, state.lang)}</span><span class="sub">out ${compact(m.maxOutput, state.lang)}</span></td>
  <td data-label="${labels.tokens}">
    <span class="num ${r.exact ? "" : "est"}" title="${r.exact ? "o200k_base exact count" : estTitle(m, r.band)}">${r.exact ? "" : "≈ "}${num(r.tokens, state.lang)}</span>
    <span class="sub">${r.band ? `±${Math.round(r.band * 100)}%` : t(state.lang, "badge.exact")}</span>
  </td>
  <td data-label="${labels.request}"><span class="num cost-usd">${usd(r.cost.total)}</span><span class="cost-krw">${krw(r.cost.total * state.settings.fx, state.lang)}</span></td>
  <td data-label="${labels.daily}"><span class="num">${usd(r.daily)}</span><span class="cost-krw">${krw(r.daily * state.settings.fx, state.lang)}</span></td>
  <td data-label="${labels.monthly}"><span class="num">${usd(r.monthly)}</span><span class="cost-krw">${krw(r.monthly * state.settings.fx, state.lang)}</span></td>
  <td class="col-usage" data-label="${labels.usage}">
    <div class="usage">
      <span class="usage-bar"><span class="usage-fill ${usageClass}" style="width:${usageWidth.toFixed(1)}%"></span></span>
      <span class="usage-pct ${usageClass}">${r.usage > 9 ? ">900%" : pct(r.usage)}</span>
    </div>
  </td>
</tr>`;
    })
    .join("\n");

  if (!rows.length) {
    bodyEl.innerHTML = `<tr><td colspan="10" class="table-empty">—</td></tr>`;
  }
  document.querySelectorAll<HTMLTableCellElement>("th[data-sort]").forEach((th) => {
    if (th.dataset.sort === state.sort.key) {
      th.setAttribute("aria-sort", state.sort.dir === 1 ? "ascending" : "descending");
    } else {
      th.removeAttribute("aria-sort");
    }
  });
}

/* ------------------------------------------------------------------ *
 * Live numbers inside the article
 * ------------------------------------------------------------------ */

function tokensFor(model: Model): number {
  if (!analysis) return 0;
  if (model.tokenizer.mode === "exact") return analysis.o200k;
  return estimateTokens(analysis, model.tokenizer.family, dataset.calibration).tokens;
}

function renderLive(): void {
  document.querySelectorAll<HTMLElement>("[data-live]").forEach((el) => {
    const [kind, id] = (el.dataset.live ?? "").split(":");
    const model = models.find((m) => m.id === id);
    if (!model) return;
    const tokens = tokensFor(model);
    if (kind === "monthly") {
      const v = monthlyCost(model, tokens, state.settings);
      el.textContent = `${usd(v)} (${krw(v * state.settings.fx, state.lang)})`;
    } else if (kind === "cache-save") {
      const base = monthlyWithHit(model, tokens, state.settings, 0);
      const cached = monthlyWithHit(model, tokens, state.settings, 0.8);
      const saved = base - cached;
      el.textContent = `${usd(saved)} (${pct(base ? saved / base : 0)})`;
    } else if (kind === "batch-save") {
      const standard = monthlyCost(model, tokens, { ...state.settings, batch: false });
      const batch = monthlyCost(model, tokens, { ...state.settings, batch: true });
      el.textContent = `${usd(standard - batch)} (${krw((standard - batch) * state.settings.fx, state.lang)})`;
    }
  });
}

/* ------------------------------------------------------------------ *
 * Comparison + source tables in the article
 * ------------------------------------------------------------------ */

async function renderKoreanTable(): Promise<void> {
  const table = document.querySelector<HTMLTableElement>("#korean-compare");
  if (!table) return;
  if (!isLoaded("o200k_base")) return;
  const koText = PARALLEL_SENTENCE.ko;
  const enText = PARALLEL_SENTENCE.en;
  const ko = await analyze(koText, true);
  const en = await analyze(enText, true);
  const koChars = ko.chars;

  const rows: Array<{ label: string; ko: number; en: number; band: number; note?: string }> = [
    { label: "OpenAI o200k_base", ko: ko.o200k, en: en.o200k, band: 0, note: t(state.lang, "badge.exact") },
  ];
  if (ko.cl100k != null && en.cl100k != null) {
    rows.push({ label: "OpenAI cl100k_base", ko: ko.cl100k, en: en.cl100k, band: 0, note: t(state.lang, "badge.exact") });
  }
  for (const [family, cal] of Object.entries(dataset.calibration)) {
    rows.push({
      label: cal.label[state.lang],
      ko: estimateTokens(ko, family, dataset.calibration).tokens,
      en: estimateTokens(en, family, dataset.calibration).tokens,
      band: cal.bandPct / 100,
      note: `±${cal.bandPct}%`,
    });
  }

  const head =
    state.lang === "ko"
      ? `<thead><tr><th>토크나이저</th><th class="num">한국어</th><th class="num">영어</th><th class="num">한/영</th><th class="num">한국어 100자당</th><th>구분</th></tr></thead>`
      : `<thead><tr><th>Tokenizer</th><th class="num">Korean</th><th class="num">English</th><th class="num">KO / EN</th><th class="num">Per 100 KO chars</th><th>Kind</th></tr></thead>`;

  const body = rows
    .map(
      (r) => `<tr>
  <td>${r.label}</td>
  <td class="num">${r.band ? "≈ " : ""}${num(r.ko, state.lang)}</td>
  <td class="num">${r.band ? "≈ " : ""}${num(r.en, state.lang)}</td>
  <td class="num">${(r.ko / r.en).toFixed(2)}×</td>
  <td class="num">${((r.ko / koChars) * 100).toFixed(1)}</td>
  <td class="muted">${r.note ?? ""}</td>
</tr>`,
    )
    .join("");

  table.innerHTML = `${head}<tbody>${body}</tbody>`;
}

function renderSources(): void {
  const table = document.querySelector<HTMLTableElement>("#source-table");
  if (!table) return;
  const ko = state.lang === "ko";
  const head = `<thead><tr><th>${ko ? "모델" : "Model"}</th><th class="num">${ko ? "입력" : "Input"}</th><th class="num">${ko ? "출력" : "Output"}</th><th class="num">${ko ? "캐시" : "Cache"}</th><th class="num">${ko ? "배치" : "Batch"}</th><th class="num">${ko ? "컨텍스트" : "Context"}</th><th>${ko ? "출처" : "Source"}</th><th>${ko ? "확인" : "Checked"}</th></tr></thead>`;
  const body = models
    .map((m) => {
      const p = m.prices;
      const change =
        m.change?.scope === "applied"
          ? `<span class="badge badge-change">${ko ? "12/1 인상" : "Dec 1"}</span>`
          : m.change?.scope === "upcoming"
            ? `<span class="badge badge-change">${ko ? "2027-01-01 인상 예정" : "rises 2027-01-01"}</span>`
            : "";
      return `<tr>
  <td>${m.name} ${change}</td>
  <td class="num">${pricePerM(p.input)}</td>
  <td class="num">${pricePerM(p.output)}</td>
  <td class="num">${p.cacheRead == null ? "—" : pricePerM(p.cacheRead)}</td>
  <td class="num">${p.batchInput == null ? "—" : `${pricePerM(p.batchInput)} / ${pricePerM(p.batchOutput)}`}</td>
  <td class="num">${compact(m.context, state.lang)}</td>
  <td><a href="${m.source}" target="_blank" rel="noopener nofollow">LiteLLM</a>${m.change ? ` · <a href="${m.change.source}" target="_blank" rel="noopener nofollow">${ko ? "공식" : "vendor"}</a>` : ""}</td>
  <td class="muted">${m.priceUpdated}</td>
</tr>`;
    })
    .join("");

  table.innerHTML = `${head}<tbody>${body}</tbody>`;
}

function renderCalibration(): void {
  const table = document.querySelector<HTMLTableElement>("#calibration-table");
  if (!table) return;
  const ko = state.lang === "ko";
  const head = `<thead><tr><th>${ko ? "계열" : "Family"}</th><th class="num">${ko ? "한국어" : "Korean"}</th><th class="num">${ko ? "영어" : "English"}</th><th class="num">${ko ? "코드" : "Code"}</th><th class="num">${ko ? "오차" : "Band"}</th><th>${ko ? "근거·측정일" : "Basis / date"}</th></tr></thead>`;
  const body = Object.entries(dataset.calibration)
    .map(([, cal]) => {
      const m = cal.multiplier;
      const src = cal.basis
        ? `<a href="${cal.basis}" target="_blank" rel="noopener nofollow">${cal.basisDate ?? ""}</a>`
        : ko
          ? "공개 자료 없음(추정)"
          : "no public data (estimate)";
      return `<tr>
  <td>${cal.label[state.lang]}<div class="sub">${cal.method[state.lang]}</div></td>
  <td class="num">${m.hangul.toFixed(2)}×</td>
  <td class="num">${m.latin.toFixed(2)}×</td>
  <td class="num">${m.code.toFixed(2)}×</td>
  <td class="num">±${cal.bandPct}%</td>
  <td>${src}</td>
</tr>`;
    })
    .join("");
  table.innerHTML = `${head}<tbody>${body}</tbody>`;
}

function renderArticle(): void {
  $("#article-content").innerHTML = articleHtml(state.lang);
  applyI18n(state.lang);
  renderSources();
  renderCalibration();
  renderLive();
  void renderKoreanTable();
  injectStructuredData();
}

/* ------------------------------------------------------------------ *
 * SEO / metadata
 * ------------------------------------------------------------------ */

function updateMeta(): void {
  const ko = state.lang === "ko";
  document.title = ko
    ? "AI 토큰 계산기 · TokenLens — GPT·Claude·Gemini 토큰 수와 API 비용"
    : "AI Token & Cost Calculator · TokenLens — GPT, Claude, Gemini";
  const desc = document.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (desc) {
    desc.content = ko
      ? "프롬프트를 넣으면 OpenAI o200k_base 토크나이저로 토큰을 실제로 세고, GPT·Claude·Gemini·Grok·DeepSeek·Qwen 20개 모델의 API 비용을 한/영으로 비교합니다. 캐시·배치·환율 반영."
      : "Count prompt tokens with OpenAI's o200k_base encoding and compare API costs across 20 GPT, Claude, Gemini, Grok, DeepSeek and Qwen models, with cache, batch and FX.";
  }
  const ogTitle = document.querySelector<HTMLMetaElement>('meta[property="og:title"]');
  if (ogTitle) ogTitle.content = document.title;
}

function injectStructuredData(): void {
  const id = "tokenlens-jsonld";
  document.getElementById(id)?.remove();
  const faq = faqItems(state.lang);
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: "TokenLens",
        url: "https://hyeonseokjeong.github.io/tokenlens/",
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Any",
        inLanguage: ["ko", "en"],
        description:
          state.lang === "ko"
            ? "실측 토크나이저 기반 AI 토큰·비용 계산기"
            : "Measured tokenizer-based AI token and cost calculator",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
      {
        "@type": "FAQPage",
        mainEntity: faq.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };
  const script = document.createElement("script");
  script.type = "application/ld+json";
  script.id = id;
  script.textContent = JSON.stringify(data);
  document.head.appendChild(script);
}

/* ------------------------------------------------------------------ *
 * Language / theme
 * ------------------------------------------------------------------ */

function setLang(lang: Lang): void {
  if (state.lang === lang) return;
  state.lang = lang;
  document.documentElement.lang = lang;
  localStorage.setItem(STORE.lang, lang);
  const url = new URL(location.href);
  url.searchParams.set("lang", lang);
  history.replaceState(null, "", url);
  applyI18n(lang);
  syncLanguageUi();
  fillStaticText();
  renderArticle();
  renderStats(analysis);
  renderTable();
  updateMeta();
  if (!localStorage.getItem(STORE.text)) {
    state.text = FALLBACK_TEXT[lang];
    promptEl.value = state.text;
    void recompute();
  }
}

function syncLanguageUi(): void {
  document.querySelectorAll<HTMLButtonElement>("[data-lang]").forEach((b) => {
    b.classList.toggle("is-active", b.dataset.lang === state.lang);
    b.setAttribute("aria-pressed", String(b.dataset.lang === state.lang));
  });
}

function applyThemeUi(): void {
  const dark = document.documentElement.dataset.theme === "dark";
  const btn = $("#theme-toggle");
  btn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  btn.title = dark ? (state.lang === "ko" ? "라이트 모드" : "Light mode") : state.lang === "ko" ? "다크 모드" : "Dark mode";
}

function toggleTheme(): void {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem(STORE.theme, next);
  applyThemeUi();
}

/* ------------------------------------------------------------------ *
 * Events
 * ------------------------------------------------------------------ */

function wireEvents(): void {
  let timer: number | undefined;
  promptEl.addEventListener("input", () => {
    state.text = promptEl.value;
    localStorage.setItem(STORE.text, state.text);
    window.clearTimeout(timer);
    timer = window.setTimeout(() => void recompute(), 140);
  });

  document.querySelectorAll<HTMLButtonElement>("[data-sample]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.sample as keyof typeof SAMPLE_TEXTS;
      state.text = SAMPLE_TEXTS[key];
      promptEl.value = state.text;
      localStorage.setItem(STORE.text, state.text);
      promptEl.focus();
      void recompute();
    });
  });

  $("#clear-btn").addEventListener("click", () => {
    state.text = "";
    promptEl.value = "";
    localStorage.setItem(STORE.text, "");
    promptEl.focus();
    void recompute();
  });

  document.querySelectorAll<HTMLButtonElement>("[data-lang]").forEach((b) => {
    b.addEventListener("click", () => setLang(b.dataset.lang as Lang));
  });
  $("#theme-toggle").addEventListener("click", toggleTheme);

  const outputEl = $<HTMLInputElement>("#output-tokens");
  outputEl.addEventListener("input", () => {
    state.settings = normalizeSettings({ ...state.settings, outputTokens: Number(outputEl.value) }, dataset.meta.fx.rate);
    persistSettings();
    renderTable();
    renderLive();
  });

  const callsEl = $<HTMLInputElement>("#calls-day");
  callsEl.addEventListener("input", () => {
    state.settings = normalizeSettings({ ...state.settings, callsPerDay: Number(callsEl.value) }, dataset.meta.fx.rate);
    persistSettings();
    renderTable();
    renderLive();
  });

  document.querySelectorAll<HTMLButtonElement>("[data-calls]").forEach((b) => {
    b.addEventListener("click", () => {
      callsEl.value = b.dataset.calls!;
      state.settings = normalizeSettings({ ...state.settings, callsPerDay: Number(b.dataset.calls) }, dataset.meta.fx.rate);
      persistSettings();
      renderTable();
      renderLive();
    });
  });

  const cacheEl = $<HTMLInputElement>("#cache-hit");
  cacheEl.addEventListener("input", () => {
    state.settings = normalizeSettings({ ...state.settings, cacheHit: Number(cacheEl.value) / 100 }, dataset.meta.fx.rate);
    $("#cache-hit-out").textContent = pct(state.settings.cacheHit);
    persistSettings();
    renderTable();
    renderLive();
  });

  const batchEl = $<HTMLInputElement>("#batch-mode");
  batchEl.addEventListener("change", () => {
    state.settings = normalizeSettings({ ...state.settings, batch: batchEl.checked }, dataset.meta.fx.rate);
    persistSettings();
    renderTable();
    renderLive();
  });

  const fxEl = $<HTMLInputElement>("#fx-rate");
  fxEl.addEventListener("input", () => {
    state.settings = normalizeSettings({ ...state.settings, fx: Number(fxEl.value) }, dataset.meta.fx.rate);
    persistSettings();
    renderTable();
    renderLive();
  });

  document.querySelectorAll<HTMLButtonElement>("#lab-filter [data-lab]").forEach((b) => {
    b.addEventListener("click", () => {
      state.lab = b.dataset.lab as LabFilter;
      document.querySelectorAll("#lab-filter [data-lab]").forEach((x) => {
        x.classList.toggle("is-active", x === b);
        x.setAttribute("aria-pressed", String(x === b));
      });
      persistFilter();
      renderTable();
    });
  });

  const exactEl = $<HTMLInputElement>("#exact-only");
  exactEl.addEventListener("change", () => {
    state.exactOnly = exactEl.checked;
    persistFilter();
    renderTable();
  });

  document.querySelectorAll<HTMLTableCellElement>("th[data-sort]").forEach((th) => {
    th.addEventListener("click", () => {
      const key = th.dataset.sort as SortKey;
      if (state.sort.key === key) {
        state.sort.dir = state.sort.dir === 1 ? -1 : 1;
      } else {
        state.sort = { key, dir: key === "context" ? -1 : 1 };
      }
      localStorage.setItem(STORE.sort, JSON.stringify(state.sort));
      renderTable();
    });
  });

  $("#sources-jump").addEventListener("click", () => {
    document.getElementById("sources")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  window.matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", (e) => {
    if (!localStorage.getItem(STORE.theme)) {
      document.documentElement.dataset.theme = e.matches ? "dark" : "light";
      applyThemeUi();
    }
  });
}

function persistSettings(): void {
  localStorage.setItem(STORE.settings, JSON.stringify(state.settings));
}

function persistFilter(): void {
  localStorage.setItem(STORE.filter, JSON.stringify({ lab: state.lab, exactOnly: state.exactOnly }));
}

updateMeta();
boot();
