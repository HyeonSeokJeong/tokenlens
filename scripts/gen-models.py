"""Generate src/data/models.json from the LiteLLM price file, with the 2026-12-01 Gemini change applied.

Usage: python3 scripts/gen-models.py path/to/model_prices_and_context_window.json
The generated JSON is committed; this script documents exactly where each number came from.
"""
import json, os, sys

path = sys.argv[1] if len(sys.argv) > 1 else '/workspace/.cache/tl/prices.json'
src = json.load(open(path))

def p(key):
    for cand in (key, 'gemini/' + key, 'xai/' + key, 'deepseek/' + key, 'dashscope/' + key):
        if cand in src and src[cand].get('input_cost_per_token') is not None:
            key = cand
            break
    e = src[key]
    def m(v):
        return None if v is None else round(v * 1e6, 6)
    return {
        'input': m(e['input_cost_per_token']),
        'output': m(e['output_cost_per_token']),
        'cacheRead': m(e.get('cache_read_input_token_cost')),
        'cacheWrite': m(e.get('cache_creation_input_token_cost')),
        'batchInput': m(e.get('input_cost_per_token_batches')),
        'batchOutput': m(e.get('output_cost_per_token_batches')),
    }

L = 'https://models.litellm.ai/models/'
models = []

oi = [
    ('gpt-6.2-astra', 'GPT-6.2 Astra', 'flagship', 922000, 128000),
    ('gpt-6.2-sol', 'GPT-6.2 Sol', 'balanced', 922000, 128000),
    ('gpt-6-luna', 'GPT-6 Luna', 'budget', 922000, 128000),
    ('gpt-5.6-terra', 'GPT-5.6 Terra', 'balanced', 922000, 128000),
    ('gpt-5.6-luna', 'GPT-5.6 Luna', 'budget', 922000, 128000),
    ('gpt-5.4', 'GPT-5.4', 'balanced', 1050000, 128000),
    ('gpt-5.4-mini', 'GPT-5.4 mini', 'budget', 272000, 128000),
    ('gpt-5.2', 'GPT-5.2', 'balanced', 272000, 128000),
]
for key, name, tier, ctx, maxo in oi:
    m = dict(id=key, name=name, lab='openai', tier=tier, context=ctx, maxOutput=maxo,
             prices=p(key), tokenizer={'family': 'openai', 'mode': 'exact', 'encoding': 'o200k_base'},
             source=L + key, priceUpdated='2026-11-30')
    if key == 'gpt-6.2-astra':
        # senn-tech (2026-11-21): above 272K input the whole request is billed at 16 / 0.80 / 60.
        m['longContext'] = {'fromInputTokens': 272000,
                            'prices': {'input': 16.0, 'output': 60.0, 'cacheRead': 0.8, 'cacheWrite': None,
                                       'batchInput': None, 'batchOutput': None},
                            'source': 'https://models.litellm.ai/models/gpt-6.2-astra'}
    models.append(m)

an = [
    ('claude-fable-5-2', 'Claude Fable 5.2', 'flagship', 1000000, 128000),
    ('claude-opus-5-5', 'Claude Opus 5.5', 'balanced', 1000000, 128000),
    ('claude-sonnet-5-5', 'Claude Sonnet 5.5', 'balanced', 1000000, 128000),
    ('claude-haiku-5-5', 'Claude Haiku 5.5', 'budget', 1000000, 128000),
]
for key, name, tier, ctx, maxo in an:
    models.append(dict(id=key, name=name, lab='anthropic', tier=tier, context=ctx, maxOutput=maxo,
                       prices=p(key), tokenizer={'family': 'claude-5', 'mode': 'estimate'},
                       source=L + key, priceUpdated='2026-11-30'))

dec1 = {'input': 4.0, 'output': 20.0, 'cacheRead': 0.2, 'cacheWrite': None, 'batchInput': 2.0, 'batchOutput': 10.0}
dec1_before = {'input': 2.0, 'output': 10.0, 'cacheRead': 0.1, 'batchInput': 1.0, 'batchOutput': 5.0}
google_decline = 'https://ai.google.dev/gemini-api/docs/pricing'
g = [
    ('gemini-4-argon', 'Gemini 4 Argon', 'flagship', dec1,
     {'effective': '2026-12-01', 'scope': 'applied', 'before': dec1_before, 'source': google_decline}),
    ('gemini-4-carbon', 'Gemini 4 Carbon', 'flagship', dec1,
     {'effective': '2026-12-01', 'scope': 'applied', 'before': dec1_before, 'source': google_decline}),
    ('gemini-4-neon', 'Gemini 4 Neon', 'balanced', None, None),
    ('gemini-4-hydrogen', 'Gemini 4 Hydrogen', 'budget', None, None),
    ('gemini-3.8-flash', 'Gemini 3.8 Flash', 'budget', None,
     {'effective': '2027-01-01', 'scope': 'upcoming',
      'after': {'input': 1.5, 'output': 7.5, 'cacheRead': 0.15, 'batchInput': 0.75, 'batchOutput': 3.75},
      'source': google_decline}),
]
for key, name, tier, override, change in g:
    prices = override if override else p(key)
    m = dict(id=key, name=name, lab='google', tier=tier, context=1048576,
             maxOutput=65536 if key == 'gemini-3.8-flash' else 1048576,
             prices=prices, tokenizer={'family': 'gemini', 'mode': 'estimate'},
             source=L + key, priceUpdated='2026-12-01' if override else '2026-11-30')
    if change:
        m['change'] = change
    models.append(m)

others = [
    ('grok-4.7', 'Grok 4.7', 'xai', 'balanced', 500000, 500000),
    ('deepseek-v4-pro', 'DeepSeek V4 Pro', 'deepseek', 'balanced', 1000000, 393216),
    ('qwen3.8-max', 'Qwen3.8 Max', 'qwen', 'balanced', 991808, 131072),
]
for key, name, lab, tier, ctx, maxo in others:
    family = {'xai': 'grok'}.get(lab, lab)
    models.append(dict(id=key, name=name, lab=lab, tier=tier, context=ctx, maxOutput=maxo,
                       prices=p(key), tokenizer={'family': family, 'mode': 'estimate'},
                       source=L + key, priceUpdated='2026-11-30'))

for m in models:
    if m['id'] in ('gemini-4-argon', 'gemini-4-carbon'):
        continue
    key = m['source'].rsplit('/', 1)[1]
    expected = p(key)
    assert abs(expected['input'] - m['prices']['input']) < 1e-6, key
    assert abs(expected['output'] - m['prices']['output']) < 1e-6, key

calibration = {
    'claude-5': {
        'label': {'ko': 'Claude 5세대 (Fable·Opus·Sonnet·Haiku 5.x)', 'en': 'Claude 5th gen (Fable / Opus / Sonnet / Haiku 5.x)'},
        'multiplier': {'hangul': 1.65, 'latin': 1.50, 'code': 1.60, 'cjk': 1.65, 'other': 1.55},
        'bandPct': 7,
        'basis': 'https://doyouknow.kr/ai-token-calculator/',
        'basisDate': '2026-10-20',
        'method': {'ko': 'Anthropic count_tokens API로 한국어·영어·코드·혼합 글을 실측해 o200k_base 대비 배율(한국어 1.65, 영어 1.50, 코드 1.60)을 구하고, 글의 문자 구성으로 가중합니다. 검증 글 오차는 중앙값 3.1%, 90%가 6.8% 이내였습니다.',
                   'en': 'Measured with Anthropic count_tokens on Korean, English, code and mixed corpora, then applied as a multiplier on o200k_base tokens (Korean 1.65, English 1.50, code 1.60), weighted by the text’s character mix. Median validation error 3.1%, 90% within 6.8%.'},
    },
    'gemini': {
        'label': {'ko': 'Gemini (Argon·Carbon·Neon·Hydrogen·3.8 Flash)', 'en': 'Gemini (Argon / Carbon / Neon / Hydrogen / 3.8 Flash)'},
        'multiplier': {'hangul': 0.96, 'latin': 1.02, 'code': 1.05, 'cjk': 1.00, 'other': 1.00},
        'bandPct': 12,
        'basis': 'https://aimulga.com/articles/korean-token-tax',
        'basisDate': '2026-07-10',
        'method': {'ko': 'Gemini countTokens 실측에서 같은 글이 한국어 1.82자/토큰(o200k 1.75), 영어 4.89자/토큰(o200k 4.98)이었던 비율을 적용합니다. Gemini 토크나이저는 브라우저에서 쓸 공개판이 없어 ±12% 범위로 표시합니다.',
                   'en': 'Applies the ratio from Gemini countTokens measurements: the same corpus came to 1.82 chars/token Korean (o200k 1.75) and 4.89 chars/token English (o200k 4.98). Gemini’s tokenizer is not published for browsers, so a ±12% band is shown.'},
    },
    'deepseek': {
        'label': {'ko': 'DeepSeek V4', 'en': 'DeepSeek V4'},
        'multiplier': {'hangul': 1.14, 'latin': 1.03, 'code': 1.03, 'cjk': 1.10, 'other': 1.03},
        'bandPct': 12,
        'basis': 'https://aimulga.com/articles/korean-token-tax',
        'basisDate': '2026-07-10',
        'method': {'ko': 'DeepSeek-V3 공개 토크나이저 실측(한국어 1.54자/토큰, 영어 4.83자/토큰)을 o200k 기준으로 환산했습니다. V4는 브라우저 실행용 배포본이 없어 추정으로 표시합니다.',
                   'en': 'Converted from measured DeepSeek-V3 public tokenizer figures (1.54 chars/token Korean, 4.83 English) relative to o200k. V4 has no browser-ready build, so this is an estimate.'},
    },
    'qwen': {
        'label': {'ko': 'Qwen 3.8', 'en': 'Qwen 3.8'},
        'multiplier': {'hangul': 1.05, 'latin': 0.98, 'code': 1.00, 'cjk': 1.00, 'other': 1.00},
        'bandPct': 12,
        'basis': 'https://codingmerchant.com/articles/korean-english-token-cost',
        'basisDate': '2026-10-13',
        'method': {'ko': 'Qwen3.8-27B 공개 tokenizer.json 실측(한국어 172토큰·영어 182토큰, 한국어가 영어의 0.95배)과 o200k 대비 비율을 함께 반영했습니다. 세대별 차이가 커 ±12%로 표시합니다.',
                   'en': 'Uses measured Qwen3.8-27B public tokenizer.json (172 Korean vs 182 English tokens, Korean at 0.95× English) together with the ratio against o200k. Generational differences are large, so a ±12% band is shown.'},
    },
    'grok': {
        'label': {'ko': 'Grok 4.7', 'en': 'Grok 4.7'},
        'multiplier': {'hangul': 1.15, 'latin': 1.05, 'code': 1.05, 'cjk': 1.10, 'other': 1.05},
        'bandPct': 20,
        'basis': None,
        'basisDate': None,
        'method': {'ko': 'xAI는 토크나이저와 토큰 세기 API를 공개하지 않습니다. 공개 BPE 모델의 평균적인 한국어 배율로 추정하며, 오차 범위를 넓게(±20%) 표시합니다.',
                   'en': 'xAI publishes neither its tokenizer nor a token-count API. This is approximated from the average Korean multiplier of public BPE models, with a wide ±20% band.'},
    },
}

data = {
    'meta': {
        'updatedAt': '2026-12-01',
        'pricesCheckedAt': '2026-12-01',
        'priceFile': 'https://raw.githubusercontent.com/BerriAI/litellm/main/model_prices_and_context_window.json',
        'priceFileNote': 'LiteLLM 단가 파일과 각 모델 페이지를 2026-12-01에 확인했습니다. Gemini 4 Argon/Carbon은 2026-12-01부터 적용되는 인상가(구글 가격표)를 넣었습니다.',
        'fx': {
            'rate': 1334.28,
            'asOf': '2026-11-30',
            'source': 'https://open.er-api.com/v6/latest/USD',
            'sourceName': 'exchangerate-api.com',
        },
        'baseline': 'OpenAI o200k_base (js-tiktoken, 브라우저 내 실측)',
    },
    'calibration': calibration,
    'models': models,
}

out = os.path.join(os.path.dirname(__file__), '..', 'src', 'data', 'models.json')
json.dump(data, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print('wrote', os.path.normpath(out), len(models), 'models')
for m in models:
    pr = m['prices']
    print(f"{m['id']:20} in {pr['input']:>6} out {pr['output']:>6} cache {str(pr['cacheRead']):>6} batch {pr['batchInput']}/{pr['batchOutput']}")
