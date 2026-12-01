# ◈ TokenLens

**AI 토큰·비용 계산기** — 프롬프트를 넣으면 OpenAI 공개 토크나이저로 토큰을 **실제로 세고**, GPT·Claude·Gemini·Grok·DeepSeek·Qwen **20개 모델**의 1회·일일·월간 API 비용을 한/영으로 비교하는 정적 웹앱입니다.

- 서버·DB·API 키가 필요 없습니다. 모든 계산은 방문자의 브라우저에서 실행됩니다.
- 빌드 결과물은 정적 파일뿐이라 **Cloudflare Pages / Vercel / GitHub Pages** 무료 티어에 그대로 올라갑니다.
- 배포 주소: <https://hyeonseokjeong.github.io/tokenlens/>

---

## 무엇을 하나요

| 기능 | 설명 |
| --- | --- |
| 실측 토큰 | `js-tiktoken`으로 `o200k_base`(GPT-5·6 계열)·`cl100k_base`(GPT-4 계열) 인코딩을 브라우저에서 직접 실행 |
| 보정 추정 | Claude·Gemini·Grok·DeepSeek·Qwen은 글을 문자 종류별로 나눠 실측 배율을 적용하고 **±오차 범위**를 표시 |
| 실시간 통계 | 문자·단어·줄 수, 토큰, 문자당 토큰, 문자 구성(한글/영문/코드) |
| 모델 비교 표 | 입력·출력·캐시 읽기·배치 단가, 컨텍스트 창, 이 글의 토큰, 1회/일일/월간 비용(USD+KRW), 컨텍스트 사용률 게이지 |
| 시뮬레이터 | 응답 토큰 수, 하루 호출 수, 캐시 적중률, 배치 할인, 환율을 바꿔 즉시 재계산 |
| 한/영 전환 | `KO` / `EN` — 문구·설명·FAQ·출처 표까지 전부 번역 |
| 다크/라이트 | 시스템 설정을 따르고 토글로 고정 가능 |
| 콘텐츠 | 계산 근거·오차 안내, 한글 vs 영어 토큰 차이(실시간 계산), 비용 절감 6가지, FAQ, 단가 출처 표 |
| 광고 슬롯 | 애드센스 승인 후 바로 넣을 수 있도록 `index.html`·`src/content.ts`에 `AD_SLOT` 주석 자리 표시 |

## 빠른 시작

```bash
npm install
npm run dev        # http://localhost:5173/tokenlens/
npm run build      # 타입 체크 + 프로덕션 빌드 → dist/
npm run preview    # 빌드 결과를 로컬에서 확인
```

Node.js 20 이상이면 됩니다(개발·빌드는 Node 22에서 확인).

## 배포

### 1. GitHub Pages (현재 사용 중)

현재 배포는 **`gh-pages` 브랜치(빌드 결과물) 방식**입니다. `main`을 고치면 아래 "빌드 결과물 배포" 명령으로 `gh-pages`를 갱신하면 됩니다.

GitHub Actions로 자동화하려면 `deploy/github-actions-deploy.yml`을 `.github/workflows/deploy.yml`로 옮겨 커밋하세요. 저장소 연결 앱에 `workflows` 권한이 있어야 푸시됩니다(없으면 GitHub 웹 편집기로 추가).

**빌드 결과물 배포(현재 방식)**

```bash
npm run build
npx gh-pages -d dist -b gh-pages      # 또는 dist/ 내용을 gh-pages 브랜치에 커밋·푸시
```

저장소 → **Settings → Pages → Build and deployment → Source: Deploy from a branch → `gh-pages` / (root)**.

**Actions 방식으로 전환하려면**

1. `deploy/github-actions-deploy.yml` → `.github/workflows/deploy.yml`로 이동해 커밋
2. 저장소 → **Settings → Pages → Source: GitHub Actions**
3. `main`에 푸시하면 `npm ci` → `npm run build` → `dist/` 업로드 → 배포
4. 주소: `https://<사용자>.github.io/tokenlens/`

프로젝트 페이지이므로 `vite.config.ts`의 `base: '/tokenlens/'`가 필수입니다. 사용자 페이지(`<사용자>.github.io`)나 커스텀 도메인 루트에 올릴 때는 `base: '/'`로 바꾸세요.

### 2. Cloudflare Pages

- **빌드 명령**: `npm run build`
- **출력 디렉터리**: `dist`
- 환경 변수 없음. `base`는 그대로 `/tokenlens/`이므로, Cloudflare Pages의 기본 주소(`https://<프로젝트>.pages.dev/`)에 그대로 올리려면 `base: '/'`로 바꿔야 합니다. 하위 경로로 서비스하려면 그대로 두세요.

### 3. Vercel

- Framework preset: **Vite**, Build command `npm run build`, Output `dist`
- 마찬가지로 루트 배포 시 `base: '/'`로 변경

## 데이터 갱신 (단가)

단가는 `src/data/models.json` 한 파일에 모여 있습니다. 모든 값은 **100만 토큰당 USD**입니다.

```jsonc
{
  "id": "gemini-4-argon",
  "name": "Gemini 4 Argon",
  "lab": "google",
  "context": 1048576,
  "prices": { "input": 4.0, "output": 20.0, "cacheRead": 0.2, "cacheWrite": null,
              "batchInput": 2.0, "batchOutput": 10.0 },
  "tokenizer": { "family": "gemini", "mode": "estimate" },
  "source": "https://models.litellm.ai/models/gemini-4-argon",
  "priceUpdated": "2026-12-01",
  "change": { "effective": "2026-12-01", "scope": "applied", "before": { "input": 2.0, "output": 10.0 } }
}
```

`scripts/gen-models.py`는 LiteLLM의 공개 가격 파일에서 값을 뽑아 이 JSON을 다시 만듭니다.

```bash
curl -o /tmp/prices.json https://raw.githubusercontent.com/BerriAI/litellm/main/model_prices_and_context_window.json
python3 scripts/gen-models.py /tmp/prices.json
```

LiteLLM 파일이 아직 반영하지 않은 변경(예: 2026-12-01 Gemini 4 Argon/Carbon 인상)은 스크립트 안에서 명시적으로 덮어씁니다. 스크립트는 생성 후 LiteLLM 파일과 값을 대조해 어긋나면 실패합니다.

- 환율 기본값: `meta.fx` (2026-11-30, 1 USD = 1,334.28 KRW / exchangerate-api). 방문자가 화면에서 직접 바꿀 수 있습니다.
- 단가 갱신일은 표·푸터·JSON-LD에 함께 표시됩니다.

## 토큰 정확도

| 계열 | 방식 | 오차 |
| --- | --- | --- |
| OpenAI GPT-5·6 (`o200k_base`) | 브라우저에서 실제 인코딩 (js-tiktoken) | 본문 기준 정확 |
| OpenAI GPT-4 (`cl100k_base`) | 동일 | 정확 |
| Claude 5세대 (Fable·Opus·Sonnet·Haiku 5.x) | 한/영/코드 실측 배율 1.65 / 1.50 / 1.60 × o200k | ±7% (검증 중앙값 3.1%) |
| Gemini 4·3.8 | 문자 종류별 0.96 / 1.02 / 1.05 × o200k | ±12% |
| DeepSeek V4 | 1.14 / 1.03 / 1.03 × o200k | ±12% |
| Qwen 3.8 | 1.05 / 0.98 / 1.00 × o200k | ±12% |
| Grok 4.7 | 공개 자료 없음, 1.15 / 1.05 / 1.05 × o200k | ±20% |

각 배율의 근거 링크와 측정일은 사이트의 "단가 출처와 갱신 → 보정 방법과 근거" 표에 그대로 공개되어 있습니다. 실측은 Anthropic `count_tokens`, Gemini `countTokens`, 공개 `tokenizer.json` 측정값을 사용했습니다.

계산에 포함되지 않는 것: 시스템 프롬프트·도구 정의·few-shot, 메시지 형식 토큰(3~10), 추론(thinking) 토큰, 캐시 쓰기(Anthropic 1.25배), 이미지·PDF·오디오, 리전 할증, 부가세.

## 구조

```
tokenlens/
├── index.html                 # 마크업 + SEO/OG 메타 + 테마 부트스트랩
├── src/
│   ├── main.ts                # 상태·렌더링·이벤트 (프레임워크 없음)
│   ├── tokenizer.ts           # js-tiktoken 로딩, 문자 구간 분해, 보정 추정
│   ├── pricing.ts             # 1회/일일/월간 비용, 캐시·배치·장문 할증
│   ├── content.ts             # 한/영 가이드·FAQ 본문
│   ├── i18n.ts                # UI 문구 사전 + 적용기
│   ├── format.ts              # 숫자·USD·KRW·퍼센트 포맷
│   ├── styles.css             # 디자인 토큰, 반응형, 다크/라이트
│   ├── types.ts
│   └── data/models.json       # 모델 20종 단가·컨텍스트·토크나이저 정보
├── scripts/gen-models.py      # 단가 JSON 생성기 (출처·대조 포함)
├── public/                    # favicon, robots.txt, sitemap.xml, og.png
└── .github/workflows/deploy.yml
```

### 성능

- 기본 JS ~55KB(gzip 22KB), CSS ~19KB(gzip 5KB).
- 토크나이저 어휘는 **필요할 때만** 별도 청크로 받습니다: `o200k_base` 2.3MB(gzip 1.1MB), `cl100k_base` 1.1MB(gzip 0.5MB). 첫 계산 때 한 번 받고 브라우저에 캐시됩니다.
- 입력은 140ms 디바운스, 200,000자에서 자릅니다.

## 라이선스

코드는 MIT. 모델 단가는 각 제공사의 공개 가격표를 인용한 사실 데이터이며, 이 사이트는 어떤 AI 회사와도 제휴 관계가 없습니다.
