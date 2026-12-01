import type { Lang } from "./types";

const intFmt = new Map<Lang, Intl.NumberFormat>();

export function num(n: number, lang: Lang): string {
  let f = intFmt.get(lang);
  if (!f) {
    f = new Intl.NumberFormat(lang === "ko" ? "ko-KR" : "en-US", { maximumFractionDigits: 0 });
    intFmt.set(lang, f);
  }
  return f.format(n);
}

export function compact(n: number, lang: Lang = "en"): string {
  const abs = Math.abs(n);
  if (abs >= 1e9) return `${trim(n / 1e9)}B`;
  if (abs >= 1e6) return `${trim(n / 1e6)}M`;
  if (abs >= 1e4) return `${trim(n / 1e3)}K`;
  return num(n, lang);
}

function trim(v: number): string {
  return (Math.round(v * 10) / 10).toString();
}

/** USD with enough precision to stay meaningful for sub-cent amounts. */
export function usd(n: number, opts: { sign?: boolean } = {}): string {
  const sign = opts.sign && n > 0 ? "+" : "";
  if (!Number.isFinite(n) || n < 0) return "—";
  if (n === 0) return "$0.00";
  if (n >= 1000) return `${sign}$${num(Math.round(n), "en")}`;
  if (n >= 10) return `${sign}$${n.toFixed(2)}`;
  if (n >= 1) return `${sign}$${n.toFixed(2)}`;
  if (n >= 0.01) return `${sign}$${n.toFixed(4)}`;
  if (n >= 0.0001) return `${sign}$${n.toFixed(6)}`;
  if (n >= 1e-8) return `${sign}$${n.toExponential(2).replace("e-", "e-")}`;
  return "<$0.00000001";
}

export function krw(n: number, lang: Lang): string {
  if (!Number.isFinite(n) || n < 0) return "—";
  if (n === 0) return "₩0";
  if (n < 10) return `₩${n.toFixed(n < 1 ? 2 : 1)}`;
  return `₩${num(Math.round(n), lang)}`;
}

export function pct(v: number, digits = 0): string {
  if (!Number.isFinite(v)) return "—";
  const p = v * 100;
  if (p === 0) return "0%";
  const d = digits || p >= 10 ? 0 : p >= 1 ? 1 : 2;
  return `${p.toFixed(d)}%`;
}

export function pricePerM(v: number | null | undefined): string {
  if (v == null) return "—";
  if (v === 0) return "$0";
  const s = v >= 10 ? v.toFixed(2) : v >= 1 ? v.toFixed(3) : v >= 0.1 ? v.toFixed(3) : v.toFixed(4);
  return `$${s.replace(/0+$/, "").replace(/\.$/, "")}`;
}
