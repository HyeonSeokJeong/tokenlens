import type { Lang } from "./types";
import { PARALLEL_SENTENCE } from "./tokenizer";

export interface FaqItem {
  q: string;
  a: string;
}

const FAQ: Record<Lang, FaqItem[]> = {
  ko: [
    {
      q: "토큰이 뭔가요?",
      a: "모델이 글을 읽고 쓰는 최소 단위입니다. 흔한 단어·조각은 한 토큰, 드문 글자나 이모지는 여러 토큰으로 쪼개집니다. API 요금과 컨텍스트 창은 글자 수가 아니라 이 토큰 수로 계산됩니다.",
    },
    {
      q: "왜 사이트마다 토큰 수가 다르게 나오나요?",
      a: "토크나이저(어휘 사전)가 모델마다 다르기 때문입니다. 같은 문장도 GPT-4 세대(cl100k_base)와 GPT-5·6 세대(o200k_base)에서 두 배 가까이 차이 납니다. 이 계산기는 o200k를 기준으로 실측하고, 모델별 차이는 보정 배율로 따로 보여 줍니다.",
    },
    {
      q: "한국어는 정말 토큰을 더 먹나요?",
      a: "네. 영어는 한 토큰에 4~5글자가 들어가지만 한국어는 1.7~2.2글자에서 끊깁니다. 같은 내용이면 한국어가 영어보다 1.3~1.9배 토큰을 씁니다. 최신 모델일수록 격차가 줄었지만 사라지지는 않았습니다.",
    },
    {
      q: "계산 결과와 실제 청구서가 다른 이유는?",
      a: "이 계산기는 붙여 넣은 본문만 셉니다. 실제 요청에는 시스템 프롬프트, 도구 정의, 메시지 형식, 추론(thinking) 토큰이 더해지고, 캐시 쓰기·장문 할증·부가세도 붙습니다. 보통 청구서가 5~15% 더 나옵니다.",
    },
    {
      q: "프롬프트 캐시는 어떻게 켜나요?",
      a: "Anthropic은 요청의 cache_control 블록으로 명시하고, OpenAI는 1,024토큰 이상 접두사가 자동 캐시되며, Gemini 4는 암시적 캐시만 지원합니다. 반복되는 앞부분을 고정하면 적중률이 올라갑니다.",
    },
    {
      q: "배치 API는 언제 쓰나요?",
      a: "결과를 몇 시간 뒤에 받아도 되는 작업입니다. 야간 대량 요약·분류·번역·평가가 대표적입니다. 입력·출력 모두 50% 할인되고, 응답은 보통 24시간 안에 옵니다.",
    },
    {
      q: "단가는 얼마나 자주 바뀌나요?",
      a: "2026년만 봐도 Gemini 4 Argon·Carbon이 12월 1일 두 배로 올랐고, 새 모델이 거의 매달 나옵니다. 이 사이트는 단가 파일과 공식 가격표를 주기적으로 확인해 갱신하며, 갱신일을 표와 푸터에 표시합니다.",
    },
    {
      q: "입력한 텍스트가 저장되나요?",
      a: "아니요. 계산은 전부 브라우저에서 실행되고, 텍스트는 서버로 보내지 않습니다. 토크나이저 어휘 파일만 정적 파일로 내려받습니다.",
    },
  ],
  en: [
    {
      q: "What is a token?",
      a: "The smallest unit a model reads and writes. Common words and fragments are one token; rare characters and emoji split into several. API prices and context windows are metered in tokens, not characters.",
    },
    {
      q: "Why do token counters disagree?",
      a: "Every model family uses a different tokenizer. The same sentence can be nearly twice as many tokens under GPT-4's cl100k_base as under GPT-5/6's o200k_base. TokenLens measures against o200k and shows each family's difference as a separate calibrated estimate.",
    },
    {
      q: "Does Korean really cost more?",
      a: "Yes. English packs 4–5 characters into a token; Korean breaks every 1.7–2.2. The same meaning takes 1.3–1.9× more tokens in Korean. Newer tokenizers narrowed that gap but did not close it.",
    },
    {
      q: "Why does my bill differ from this number?",
      a: "This tool counts only the body text you paste. Real requests add the system prompt, tool definitions, message formatting and thinking tokens, plus cache writes, long-context surcharges and tax. Bills usually land 5–15% higher.",
    },
    {
      q: "How do I turn on prompt caching?",
      a: "Anthropic uses an explicit cache_control block; OpenAI caches prefixes of 1,024 tokens or more automatically; Gemini 4 supports implicit caching only. Keeping the repeated prefix identical is what makes hits happen.",
    },
    {
      q: "When should I use the Batch API?",
      a: "When you can wait hours for the answer: overnight bulk summarization, classification, translation or evaluation. Input and output are both 50% off, with results usually within 24 hours.",
    },
    {
      q: "How often do prices change?",
      a: "In 2026 alone Gemini 4 Argon and Carbon doubled on December 1, and new models arrive most months. We re-check the price file and the vendors' pricing pages and show the check date in the sources table and footer.",
    },
    {
      q: "Is my text stored?",
      a: "No. Everything runs in your browser and the text is never uploaded. Only the tokenizer vocabulary files are fetched, as static assets.",
    },
  ],
};

export function faqItems(lang: Lang): FaqItem[] {
  return FAQ[lang];
}

const AD = (id: string, note: string) => `<!-- AD_SLOT: ${id} — ${note} -->`;

export function articleHtml(lang: Lang): string {
  const faq = FAQ[lang]
    .map((f) => `<details><summary>${f.q}</summary><p>${f.a}</p></details>`)
    .join("\n");

  const body =
    lang === "ko"
      ? `
<section id="how">
  <h2>계산이 나오는 방식</h2>
  <p class="lead">TokenLens는 “글자 수 ÷ 4”로 어림하지 않습니다. OpenAI의 공개 인코딩 두 개는 브라우저에서 실제로 인코딩하고, 나머지 모델은 공개된 실측치로 보정한 뒤 오차 범위를 함께 보여 줍니다.</p>

  <h3>실측 — <code>o200k_base</code> · <code>cl100k_base</code></h3>
  <p>js-tiktoken으로 GPT-5·6 세대가 쓰는 <code>o200k_base</code>와 GPT-4 세대의 <code>cl100k_base</code> 어휘를 내려받아, 입력한 글을 그대로 인코딩합니다. 본문 토큰 수는 API가 세는 값과 같습니다. 어휘 파일은 첫 계산 때 한 번만 받고 브라우저 캐시에 남습니다.</p>

  <h3>추정 — Claude · Gemini · Grok · DeepSeek · Qwen</h3>
  <p>이 회사들은 브라우저에서 쓸 수 있는 토크나이저를 공개하지 않습니다. 그래서 글을 한글·라틴 문자·코드·CJK 구간으로 나눠 각 구간의 o200k 토큰 수를 구하고, 공개된 실측 비율을 구간별로 곱합니다. Claude 5세대는 같은 한국어 글을 o200k보다 1.65배, 영어는 1.50배, 코드는 1.60배로 셉니다(2026-10-20 count_tokens 실측). 표의 <span class="badge badge-est">≈</span> 와 ±%는 그 추정의 오차 범위입니다.</p>

  <h3>1회 비용 계산식</h3>
  <pre><code>cost = (입력토큰 × (1 − 캐시적중률) × 입력단가
      + 입력토큰 × 캐시적중률 × 캐시읽기단가
      + 출력토큰 × 출력단가) ÷ 1,000,000</code></pre>
  <p>배치 단가를 켜면 입력·출력 단가가 배치 요율(보통 50% 할인)로 바뀝니다. 일일 비용은 1회 비용 × 하루 호출 수, 월간은 × 30일입니다. 장문 할증이 있는 모델(GPT-6.2 Astra는 입력 272K 초과 시 요청 전체가 16/0.80/60달러)은 자동으로 그 요율을 적용합니다.</p>

  <h3>이 계산에 들어가지 않는 것</h3>
  <ul>
    <li>시스템 프롬프트·도구 정의·few-shot 예시 — 입력 토큰에 직접 더해 주세요.</li>
    <li>메시지 형식 토큰 — 역할·구분자 때문에 요청마다 3~10토큰이 붙습니다.</li>
    <li>추론(thinking) 토큰 — Gemini·Claude·OpenAI 모두 출력 단가로 청구합니다. 추론을 켜면 출력비가 몇 배가 됩니다.</li>
    <li>캐시 쓰기 — Anthropic은 캐시를 만들 때 입력 단가의 1.25배를 한 번 청구합니다(읽기는 0.1배).</li>
    <li>이미지·PDF·오디오 토큰, 리전 할증(Vertex AI 리전 엔드포인트 +10%), 부가세·환율 수수료.</li>
  </ul>
  <div class="callout"><strong>실제 청구서와 5~15% 차이가 나는 것은 정상입니다.</strong> 예산은 이 계산기 값의 1.2배로 잡아 두면 안전합니다.</div>
</section>

${AD("in-article-1", "728×90 below the calculator / mobile 320×100")}

<section id="korean">
  <h2>한글은 영어보다 토큰을 얼마나 더 쓸까</h2>
  <p class="lead">같은 뜻의 문장을 넣고 모델별로 세어 보면 차이가 바로 보입니다. 아래 표는 이 페이지에서 방금 계산한 값입니다.</p>
  <div class="table-scroll-sm"><table class="data-table" id="korean-compare"><tbody><tr><td class="muted">계산 중…</td></tr></tbody></table></div>
  <p>토크나이저는 글자를 “자주 나오는 덩어리”로 묶는 사전입니다. 영어는 단어와 흔한 조합이 통째로 들어 있어 한 토큰에 4~5글자가 들어가지만, 한국어는 조사·어미가 붙어 1.7~2.2글자에서 끊깁니다. <code>o200k_base</code>는 <code>cl100k_base</code>보다 한국어 어휘를 크게 늘려 같은 문장을 절반 가까운 토큰으로 셉니다.</p>

  <h3>실무에서 바로 쓰는 결론</h3>
  <ul>
    <li><strong>입력만 영어로 바꾸는 것은 절반의 답입니다.</strong> 입력은 30% 아끼지만, 한국어 답변을 받으려면 출력이 더 듭니다. Claude 실측에서 같은 내용의 한국어 출력은 영어보다 토큰이 2배였습니다. 출력 단가가 입력의 4~8배이므로 답변 언어가 비용을 더 크게 흔듭니다.</li>
    <li><strong>반복되는 앞부분은 캐시에 올리세요.</strong> 시스템 프롬프트·문서·도구 정의를 고정하면 그 부분은 입력 단가의 10~20%만 냅니다.</li>
    <li><strong>문서는 잘라 넣으세요.</strong> 검색 결과를 통째로 붙이면 입력 토큰이 선형으로 늘어납니다. top-k를 3~5로 줄이세요.</li>
    <li><strong>답변 길이를 제한하세요.</strong> <code>max_tokens</code>와 “세 문장으로” 같은 지시가 표보다 효과적입니다.</li>
  </ul>
  <div class="callout"><strong>요약:</strong> 한국어 서비스라면 토큰 효율이 좋은 모델(Gemini 4, Qwen 3.8)이 표에 적힌 단가보다 더 유리할 수 있습니다. 같은 예산으로 더 많은 요청을 처리할 수 있기 때문입니다.</div>
</section>

${AD("in-article-2", "responsive display between article sections")}

<section id="save">
  <h2>API 비용을 줄이는 6가지</h2>
  <p class="lead">위에서 정한 설정(입력 토큰·출력 토큰·하루 호출 수)이 그대로일 때, 같은 기능을 유지하면서 청구서를 줄이는 순서입니다.</p>

  <h3>1. 프롬프트 캐시 — 가장 큰 효과</h3>
  <p>반복되는 시스템 프롬프트·문서·도구 정의를 캐시에 올리면 그 부분은 입력 단가의 10~25%만 냅니다. Claude는 <code>cache_control</code>로 명시하고, OpenAI는 1,024토큰 이상 접두사가 자동 캐시되며, Gemini 4는 암시적 캐시만 됩니다.</p>
  <p>예: Claude Sonnet 5.5에서 지금 설정의 월 비용은 <strong data-live="monthly:claude-sonnet-5-5">—</strong>, 캐시 적중률을 80%로 올리면 <strong data-live="cache-save:claude-sonnet-5-5">—</strong>만큼 줄어듭니다.</p>

  <h3>2. 배치 API — 50% 할인</h3>
  <p>몇 시간 뒤에 받아도 되는 작업은 배치로 보내세요. Gemini 4 Argon 기준으로 지금 설정의 월 비용이 <strong data-live="batch-save:gemini-4-argon">—</strong> 줄어듭니다.</p>

  <h3>3. 모델 라우팅</h3>
  <p>모든 요청에 플래그십이 필요하지는 않습니다. 분류·추출·요약은 경량 모델로 보내고, 어려운 요청만 위로 올리세요. 입력 단가는 GPT-6 Luna $0.10, GPT-6.2 Astra $8.00으로 80배 차이입니다.</p>

  <h3>4. 출력 길이 제한</h3>
  <p>출력 단가가 입력의 4~8배입니다. <code>max_tokens</code>를 걸고 표·JSON처럼 짧은 형식을 지정하면 같은 정보를 절반 이하 토큰으로 받습니다.</p>

  <h3>5. 컨텍스트 관리</h3>
  <p>대화가 길어지면 이전 턴이 계속 입력으로 붙습니다. 10턴이 넘으면 요약본으로 교체하고, 검색 결과는 top-k를 3~5로 줄이세요.</p>

  <h3>6. 계측</h3>
  <p>응답의 <code>usage.prompt_tokens</code>·<code>completion_tokens</code>를 로그로 남기세요. 추정과 실측의 차이, 모델별 단가 변화, 캐시 적중률이 보이면 다음 달 예산을 정확히 잡을 수 있습니다.</p>
</section>

<section id="faq" class="faq">
  <h2>자주 묻는 질문</h2>
  ${faq}
</section>

${AD("in-article-3", "above the sources section")}

<section id="sources">
  <h2>단가 출처와 갱신</h2>
  <p>모든 단가는 100만 토큰당 USD이며, LiteLLM의 공개 가격 파일과 각 모델 페이지에서 2026-12-01에 확인했습니다. Gemini 4 Argon·Carbon은 구글 가격표대로 12월 1일 인상가($4 / $20)를 넣었습니다. 환율은 exchangerate-api 고시(2026-11-30, 1 USD = ₩1,334.28)를 기본값으로 쓰고 위 입력칸에서 바꿀 수 있습니다.</p>
  <div class="table-scroll-sm"><table class="data-table" id="source-table"><tbody><tr><td class="muted">불러오는 중…</td></tr></tbody></table></div>

  <h3>보정 방법과 근거</h3>
  <div class="table-scroll-sm"><table class="data-table" id="calibration-table"><tbody><tr><td class="muted">불러오는 중…</td></tr></tbody></table></div>

  <h3>최근 바뀐 단가</h3>
  <ul>
    <li><strong>Gemini 4 Argon · Carbon</strong> — 11월 30일까지 $2 / $10, 12월 1일부터 $4 / $20(2배). 배치도 $2 / $10으로 올랐습니다.</li>
    <li><strong>Gemini 4 Neon</strong>($3 / $15)과 <strong>Hydrogen</strong>($1.50 / $7.50)은 인상 없음. Neon은 Carbon보다 25% 저렴합니다.</li>
    <li><strong>Gemini 3.8 Flash</strong> — 2027년 1월 1일부터 $1.50 / $7.50로 인상 예정(현재 $0.75 / $3.75).</li>
  </ul>
  <div class="callout">이 사이트는 어떤 AI 회사와도 제휴 관계가 없습니다. 단가는 부가세·기업 할인을 제외한 표준 요율이고, 실제 청구 전에는 공식 가격표를 다시 확인하세요.</div>
</section>
`
      : `
<section id="how">
  <h2>How the numbers are made</h2>
  <p class="lead">TokenLens does not guess with “characters ÷ 4”. Two of OpenAI's encodings are measured in your browser, and the other families are estimated from published measurements — with the error band shown next to every estimate.</p>

  <h3>Measured — <code>o200k_base</code> and <code>cl100k_base</code></h3>
  <p>The page loads the GPT-5/6 vocabulary (<code>o200k_base</code>) and the GPT-4 vocabulary (<code>cl100k_base</code>) through js-tiktoken and encodes your text directly. Body token counts match what the API counts; the vocabulary is downloaded once and then cached by the browser.</p>

  <h3>Estimated — Claude, Gemini, Grok, DeepSeek, Qwen</h3>
  <p>These vendors do not publish a browser-usable tokenizer. So the text is split into Korean, Latin, code and CJK runs, each run is counted with o200k, and published measured ratios are applied per run. Claude's 5th generation counts the same Korean text at 1.65× o200k, English at 1.50× and code at 1.60× (count_tokens measurements, 2026-10-20). The <span class="badge badge-est">≈</span> and ±% in the table are that estimate's error band.</p>

  <h3>Cost of one request</h3>
  <pre><code>cost = (input × (1 − cache_hit) × input_price
      + input × cache_hit × cache_read_price
      + output × output_price) ÷ 1,000,000</code></pre>
  <p>Turning on batch pricing swaps input and output for their batch rates (usually 50% off). Daily cost is per-request × calls per day; monthly is × 30 days. Models with a long-context surcharge (GPT-6.2 Astra bills the whole request at 16 / 0.80 / 60 once input passes 272K) apply that rate automatically.</p>

  <h3>What this calculation leaves out</h3>
  <ul>
    <li>System prompts, tool definitions and few-shot examples — add them to the input yourself.</li>
    <li>Message formatting: 3–10 tokens per request for roles and separators.</li>
    <li>Thinking tokens: Gemini, Claude and OpenAI all bill them as output. Turn reasoning up and the output side multiplies.</li>
    <li>Cache writes: Anthropic charges 1.25× input once to create a cache entry (reads are 0.1×).</li>
    <li>Image, PDF and audio tokens, regional surcharges (Vertex AI regional endpoints +10%), tax and FX fees.</li>
  </ul>
  <div class="callout"><strong>A 5–15% gap from your real bill is normal.</strong> Budget at 1.2× this calculator's number to stay safe.</div>
</section>

${AD("in-article-1", "728×90 below the calculator / mobile 320×100")}

<section id="korean">
  <h2>How many more tokens does Korean need?</h2>
  <p class="lead">Put the same meaning into each tokenizer and the gap is immediate. The table below is calculated on this page, right now.</p>
  <div class="table-scroll-sm"><table class="data-table" id="korean-compare"><tbody><tr><td class="muted">Calculating…</td></tr></tbody></table></div>
  <p>A tokenizer is a dictionary of frequently repeated chunks. English words and common pairs are whole tokens, so 4–5 characters fit in one; Korean particles and endings break every 1.7–2.2 characters. <code>o200k_base</code> added far more Korean vocabulary than <code>cl100k_base</code>, roughly halving the count for the same sentence.</p>

  <h3>What this means in practice</h3>
  <ul>
    <li><strong>Translating only the input is half an answer.</strong> You save ~30% on input but pay more for output in Korean: measured with Claude, Korean output took twice the tokens of English for the same content. Output prices are 4–8× input, so the answer language moves the bill more.</li>
    <li><strong>Cache the repeated prefix.</strong> A fixed system prompt, document or tool schema is billed at 10–20% of the input rate.</li>
    <li><strong>Send excerpts, not whole documents.</strong> Retrieved context grows input linearly; cut top-k to 3–5.</li>
    <li><strong>Cap the answer.</strong> <code>max_tokens</code> plus “in three sentences” beats a longer instruction.</li>
  </ul>
  <div class="callout"><strong>Takeaway:</strong> for Korean products, a token-efficient model (Gemini 4, Qwen 3.8) can beat its list price — it handles more requests for the same budget.</div>
</section>

${AD("in-article-2", "responsive display between article sections")}

<section id="save">
  <h2>Six ways to cut your API bill</h2>
  <p class="lead">With the settings above unchanged (input tokens, output tokens, calls per day), this is the order that usually saves the most.</p>

  <h3>1. Prompt caching — the biggest lever</h3>
  <p>A repeated system prompt, document or tool schema served from cache costs 10–25% of the input price. Anthropic makes it explicit with <code>cache_control</code>, OpenAI caches prefixes of 1,024+ tokens automatically, and Gemini 4 offers implicit caching only.</p>
  <p>Example: at your current settings, Claude Sonnet 5.5 costs <strong data-live="monthly:claude-sonnet-5-5">—</strong> per month; at an 80% cache hit rate you save <strong data-live="cache-save:claude-sonnet-5-5">—</strong>.</p>

  <h3>2. Batch API — 50% off</h3>
  <p>Work that can wait a few hours belongs in batch. At your settings, Gemini 4 Argon saves <strong data-live="batch-save:gemini-4-argon">—</strong> per month.</p>

  <h3>3. Model routing</h3>
  <p>Not every request needs a flagship. Send classification, extraction and summaries to a small model and escalate only the hard ones. Input runs from $0.10 per million on GPT-6 Luna to $8.00 on GPT-6.2 Astra — an 80× spread.</p>

  <h3>4. Cap output length</h3>
  <p>Output costs 4–8× input. Set <code>max_tokens</code> and ask for a table or JSON and you get the same information in half the tokens or less.</p>

  <h3>5. Manage context</h3>
  <p>Long chats keep resending earlier turns. Past ten turns, replace them with a summary, and keep retrieved context at top-k 3–5.</p>

  <h3>6. Instrument it</h3>
  <p>Log <code>usage.prompt_tokens</code> and <code>completion_tokens</code>. Once you can see estimate vs. actual, price changes per model and cache hit rate, next month's budget stops being a guess.</p>
</section>

<section id="faq" class="faq">
  <h2>Frequently asked</h2>
  ${faq}
</section>

${AD("in-article-3", "above the sources section")}

<section id="sources">
  <h2>Prices, sources and updates</h2>
  <p>All prices are USD per million tokens, checked on 2026-12-01 against LiteLLM's public price file and each model page. Per Google's pricing page, Gemini 4 Argon and Carbon carry the December 1 increase ($4 / $20). The default FX rate is the exchangerate-api quote for 2026-11-30 (1 USD = ₩1,334.28); you can change it above.</p>
  <div class="table-scroll-sm"><table class="data-table" id="source-table"><tbody><tr><td class="muted">Loading…</td></tr></tbody></table></div>

  <h3>Calibration method</h3>
  <div class="table-scroll-sm"><table class="data-table" id="calibration-table"><tbody><tr><td class="muted">Loading…</td></tr></tbody></table></div>

  <h3>Recent price changes</h3>
  <ul>
    <li><strong>Gemini 4 Argon and Carbon</strong> — $2 / $10 through November 30, $4 / $20 from December 1 (doubled). Batch moved to $2 / $10 as well.</li>
    <li><strong>Gemini 4 Neon</strong> ($3 / $15) and <strong>Hydrogen</strong> ($1.50 / $7.50) did not change. Neon is 25% cheaper than Carbon.</li>
    <li><strong>Gemini 3.8 Flash</strong> — rises to $1.50 / $7.50 on 2027-01-01 (currently $0.75 / $3.75).</li>
  </ul>
  <div class="callout">TokenLens is not affiliated with any AI vendor. Prices are standard rates before tax or enterprise discounts; check the official page before you budget.</div>
</section>
`;

  return `<div class="prose">${body}</div>`;
}

export { PARALLEL_SENTENCE };
