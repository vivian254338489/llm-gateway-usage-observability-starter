#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const DEFAULT_PRICE_PATH = new URL("../fixtures/sample-prices.example.json", import.meta.url);

function readJson(filePath) {
  const resolved = filePath instanceof URL ? fileURLToPath(filePath) : path.resolve(filePath);
  const raw = fs.readFileSync(resolved, "utf8");
  return JSON.parse(raw);
}

function normalizeUsage(record) {
  const usage = record.usage || {};
  const input = numberOrZero(usage.input_tokens ?? usage.prompt_tokens);
  const output = numberOrZero(usage.output_tokens ?? usage.completion_tokens);
  const total = numberOrZero(usage.total_tokens) || input + output;
  return { input, output, total };
}

function numberOrZero(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function bucketLatency(ms) {
  if (ms < 500) return "<500ms";
  if (ms < 1000) return "500-999ms";
  if (ms < 2000) return "1-1.99s";
  if (ms < 5000) return "2-4.99s";
  return "5s+";
}

function statusBucket(status) {
  if (status >= 500) return "5xx";
  if (status >= 400) return "4xx";
  if (status >= 300) return "3xx";
  if (status >= 200) return "2xx";
  return "unknown";
}

function addCount(map, key, amount = 1) {
  map.set(key, (map.get(key) || 0) + amount);
}

function estimateCost(model, usage, priceBook) {
  const price = priceBook[model];
  if (!price) return null;
  const inputCost = (usage.input / 1_000_000) * numberOrZero(price.input_per_1m);
  const outputCost = (usage.output / 1_000_000) * numberOrZero(price.output_per_1m);
  return inputCost + outputCost;
}

function formatUsd(value) {
  if (value === null) return "n/a";
  return `$${value.toFixed(6)}`;
}

function markdownTable(headers, rows) {
  const escape = (value) => String(value).replaceAll("|", "\\|");
  return [
    `| ${headers.map(escape).join(" | ")} |`,
    `| ${headers.map(() => "---").join(" | ")} |`,
    ...rows.map((row) => `| ${row.map(escape).join(" | ")} |`)
  ].join("\n");
}

export function analyze(records, priceBook) {
  const totals = {
    requests: records.length,
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    estimatedCost: 0
  };
  const routeCounts = new Map();
  const modelCounts = new Map();
  const latencyBuckets = new Map();
  const errorBuckets = new Map();
  const featureStats = new Map();
  const costRows = [];

  for (const record of records) {
    const usage = normalizeUsage(record);
    const model = record.model || "unknown";
    const route = record.route || "unknown";
    const feature = record.feature || "uncategorized";
    const status = numberOrZero(record.status);
    const latency = numberOrZero(record.latency_ms);
    const cost = estimateCost(model, usage, priceBook);

    totals.inputTokens += usage.input;
    totals.outputTokens += usage.output;
    totals.totalTokens += usage.total;
    if (cost !== null) totals.estimatedCost += cost;

    addCount(routeCounts, route);
    addCount(modelCounts, model);
    addCount(latencyBuckets, bucketLatency(latency));
    addCount(errorBuckets, statusBucket(status));

    if (!featureStats.has(feature)) {
      featureStats.set(feature, { requests: 0, tokens: 0, cost: 0, errors: 0 });
    }
    const stat = featureStats.get(feature);
    stat.requests += 1;
    stat.tokens += usage.total;
    if (cost !== null) stat.cost += cost;
    if (status >= 400) stat.errors += 1;

    costRows.push({
      id: record.id || "(no id)",
      feature,
      route,
      model,
      input: usage.input,
      output: usage.output,
      total: usage.total,
      cost
    });
  }

  return { totals, routeCounts, modelCounts, latencyBuckets, errorBuckets, featureStats, costRows };
}

function sortedEntries(map) {
  return [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export function renderReport(result) {
  const lines = [];
  lines.push("# LLM Gateway Usage Summary");
  lines.push("");
  lines.push("> Pricing note: sample prices are placeholders. Replace with current provider docs before using estimated cost rows for decisions.");
  lines.push("");
  lines.push(`- Requests: ${result.totals.requests}`);
  lines.push(`- Input tokens: ${result.totals.inputTokens}`);
  lines.push(`- Output tokens: ${result.totals.outputTokens}`);
  lines.push(`- Total tokens: ${result.totals.totalTokens}`);
  lines.push(`- Estimated cost from sample price file: ${formatUsd(result.totals.estimatedCost)}`);
  lines.push("");
  lines.push("## Model Route Counts");
  lines.push("");
  lines.push(markdownTable(["Route", "Requests"], sortedEntries(result.routeCounts)));
  lines.push("");
  lines.push(markdownTable(["Model", "Requests"], sortedEntries(result.modelCounts)));
  lines.push("");
  lines.push("## Estimated Cost Rows");
  lines.push("");
  lines.push(markdownTable(
    ["Request", "Feature", "Route", "Model", "Input", "Output", "Total", "Estimated cost"],
    result.costRows.map((row) => [row.id, row.feature, row.route, row.model, row.input, row.output, row.total, formatUsd(row.cost)])
  ));
  lines.push("");
  lines.push("## Latency And Error Buckets");
  lines.push("");
  lines.push(markdownTable(["Latency bucket", "Requests"], sortedEntries(result.latencyBuckets)));
  lines.push("");
  lines.push(markdownTable(["Status bucket", "Requests"], sortedEntries(result.errorBuckets)));
  lines.push("");
  lines.push("## Per-Feature Budget Notes");
  lines.push("");
  lines.push(markdownTable(
    ["Feature", "Requests", "Tokens", "Estimated cost", "Errors", "Budget note"],
    sortedEntries(result.featureStats).map(([feature, stat]) => {
      const note = stat.errors > 0
        ? "Investigate retries and failure cost before raising budget."
        : "Set a weekly cap after replacing sample prices with current provider docs.";
      return [feature, stat.requests, stat.tokens, formatUsd(stat.cost), stat.errors, note];
    })
  ));
  lines.push("");
  lines.push("## Redaction Checklist");
  lines.push("");
  lines.push("- Remove prompts, completions, customer names, emails, phone numbers, and account identifiers.");
  lines.push("- Keep request ids synthetic or hashed when sharing reports.");
  lines.push("- Prefer token counts, routes, models, status codes, and latency over raw payload bodies.");
  lines.push("- Store provider keys in environment variables, never fixtures or reports.");
  lines.push("- Review error messages before publishing; upstream errors can echo private context.");
  lines.push("");
  return lines.join("\n");
}

function main() {
  const inputPath = process.argv[2] || "./fixtures/openai-compatible-usage.json";
  const pricePath = process.argv[3] || DEFAULT_PRICE_PATH;
  const records = readJson(inputPath);
  const priceBook = readJson(pricePath);
  if (!Array.isArray(records)) {
    throw new Error("Usage fixture must be a JSON array.");
  }
  process.stdout.write(renderReport(analyze(records, priceBook)));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main();
}
