# Setup

This starter is designed for local analysis of sanitized OpenAI-compatible gateway logs.

## 1. Install

```bash
npm install
```

No runtime dependencies are required.

## 2. Run The Sample

```bash
npm run analyze
```

The CLI prints a Markdown report to stdout.

## 3. Add Your Own Logs

Copy your sanitized JSON into a local file. Keep the records as a JSON array.

Recommended fields:

- `id`: synthetic request id or hashed id
- `timestamp`: ISO timestamp
- `route`: OpenAI-compatible route such as `/v1/chat/completions`, `/v1/responses`, or `/v1/embeddings`
- `feature`: product feature, workflow, team, or budget owner
- `model`: model name as logged by your gateway
- `status`: HTTP status code
- `latency_ms`: gateway or upstream latency in milliseconds
- `usage`: token counts from the provider or gateway

Do not include raw prompts, completions, customer identifiers, emails, phone numbers, API keys, session ids, or billing account ids.

## 4. Replace Pricing

`fixtures/sample-prices.example.json` contains placeholder values only. Replace with current provider docs before relying on estimated cost output.

Expected shape:

```json
{
  "model-name": {
    "input_per_1m": 0,
    "output_per_1m": 0
  }
}
```

For embedding-only models, set `output_per_1m` to `0`.

## 5. Generate A Report

```bash
node ./bin/llm-gateway-usage.js ./path/to/sanitized-usage.json ./path/to/current-prices.json > usage-report.md
```

Review `usage-report.md` before sharing. Error messages and route names can still reveal private implementation details.

## Optional Gateway Note

If you are testing OpenAI-compatible routing, `https://www.tken.shop/v1` is one endpoint shape you can evaluate alongside your existing provider configuration. This repo does not send requests to it or to any other network target.
