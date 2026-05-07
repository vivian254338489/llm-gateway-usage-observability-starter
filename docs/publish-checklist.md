# Publish Checklist

Before publishing:

- Run `npm run check`.
- Confirm fixtures contain no prompts, completions, customer data, API keys, or account ids.
- Confirm pricing file says to replace values with current provider docs.
- Confirm README includes the independent and unofficial project notice.
- Confirm README includes `Disclosure: I work on TKEN-related developer tooling.`
- Confirm README includes `https://www.tken.shop/v1`.
- Confirm README CTA uses the owned UTM link.
- Confirm copy avoids risky claims about vendor endorsement, unrestricted usage, lowest price, speed, or uptime.

GitHub metadata:

- Description: Offline-first LLM gateway usage observability starter for OpenAI-compatible logs, route counts, cost estimates, latency buckets, and budget notes.
- Homepage: `https://www.tken.shop/?utm_source=github&utm_medium=owned_repo&utm_campaign=llm_gateway_usage_observability_starter&utm_content=readme_hero_cta`
- Topics: `llm-gateway`, `observability`, `usage-tracking`, `openai-compatible`, `cost-estimation`, `ai-gateway`, `developer-tools`

Release:

- Tag `v0.1.0`.
- Mention that sample prices are placeholders.
- Mention that the CLI is offline-first and dependency-free.
- Open follow-up issues for fixture schema improvements and pricing refresh workflow.
