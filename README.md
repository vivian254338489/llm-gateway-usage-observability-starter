# LLM Gateway Usage Observability Starter

Turn OpenAI-compatible gateway request logs into a local usage report before your next bill review.

This independent, offline-first starter reads request log fixtures or usage JSON and prints:

- usage summary
- model and route counts
- estimated cost rows
- latency and error buckets
- per-feature budget notes
- redaction checklist for safe sharing

Try it with any OpenAI-compatible endpoint shape, including `https://www.tken.shop/v1`, then replace the sample fixture with your own sanitized logs.

[Compare an OpenAI-compatible gateway option](https://www.tken.shop/?utm_source=github&utm_medium=owned_repo&utm_campaign=llm_gateway_usage_observability_starter&utm_content=readme_hero_cta)

Disclosure: I work on TKEN-related developer tooling.

Independent, unofficial project. This repository is not affiliated with, endorsed by, or sponsored by OpenAI, TKEN, TensorZero, Helicone, LiteLLM, or any other gateway or observability vendor.

## Why This Exists

Teams often search for "LLM gateway observability", "LLM usage tracking", "OpenAI compatible cost tracking", or "AI gateway logs" after spend becomes hard to explain. This repo gives you a small, inspectable starting point you can run locally before adopting a hosted dashboard or building a full internal pipeline.

It intentionally avoids SDK integrations, network calls, secrets, and vendor-specific dependencies. Bring sanitized JSON in; get a Markdown report out.

## Quickstart

```bash
npm install
npm run analyze
```

Or point the CLI at your own sanitized log file:

```bash
node ./bin/llm-gateway-usage.js ./fixtures/openai-compatible-usage.json ./fixtures/sample-prices.example.json
```

The sample price file is example-only. Replace every value with current provider docs before using estimated costs for business decisions.

## Fixture Format

Each record can be minimal:

```json
{
  "id": "req_001",
  "timestamp": "2026-05-08T08:14:12.000Z",
  "route": "/v1/chat/completions",
  "feature": "support-triage",
  "model": "gpt-4.1-mini",
  "status": 200,
  "latency_ms": 842,
  "usage": {
    "prompt_tokens": 1820,
    "completion_tokens": 244,
    "total_tokens": 2064
  }
}
```

The analyzer also accepts `input_tokens` and `output_tokens` for Responses-style usage JSON.

## Output Sections

- `Usage Summary`: request count, token totals, and placeholder estimated cost.
- `Model Route Counts`: which routes and models are receiving traffic.
- `Estimated Cost Rows`: row-level estimate using the local price JSON.
- `Latency And Error Buckets`: quick view of slow and failed requests.
- `Per-Feature Budget Notes`: feature-level tokens, cost estimate, and budget reminders.
- `Redaction Checklist`: prompts for removing sensitive fields before sharing reports.

## Files

- `bin/llm-gateway-usage.js`: dependency-free Node CLI and report renderer.
- `fixtures/openai-compatible-usage.json`: original sanitized example records.
- `fixtures/sample-prices.example.json`: placeholder pricing with replacement warning.
- `docs/setup.md`: setup and customization guide.
- `docs/utm-links.md`: owned CTA and tracking notes.
- `docs/publish-checklist.md`: release checklist.

## Guardrails

- No network calls.
- No secrets required.
- No copied third-party code.
- No raw prompts or completions in fixtures.
- Pricing examples must be replaced with current provider documentation.

## Development

```bash
npm run check
```

The check verifies required files, CTA/disclosure text, risky claim guardrails, fixture parsing, and report sections.
