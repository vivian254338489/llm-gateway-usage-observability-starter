import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { analyze, renderReport } from "../bin/llm-gateway-usage.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const requiredFiles = [
  "README.md",
  "package.json",
  "bin/llm-gateway-usage.js",
  "scripts/check.js",
  "fixtures/openai-compatible-usage.json",
  "fixtures/sample-prices.example.json",
  "docs/setup.md",
  "docs/utm-links.md",
  "docs/publish-checklist.md",
  ".github/ISSUE_TEMPLATE/usage-log-format.yml",
  ".github/ISSUE_TEMPLATE/provider-pricing-refresh.yml",
  "LICENSE",
  ".gitignore"
];

const requiredReadmePhrases = [
  "https://www.tken.shop/v1",
  "https://www.tken.shop/?utm_source=github&utm_medium=owned_repo&utm_campaign=llm_gateway_usage_observability_starter&utm_content=readme_hero_cta",
  "Disclosure: I work on TKEN-related developer tooling.",
  "Independent, unofficial project"
];

const bannedClaims = [
  "official partner",
  "official reseller",
  "guaranteed",
  "unlimited",
  "cheapest",
  "99.9% uptime",
  "fastest"
];

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

for (const file of requiredFiles) {
  assert(fs.existsSync(path.join(root, file)), `Missing required file: ${file}`);
}

const readme = read("README.md");
for (const phrase of requiredReadmePhrases) {
  assert(readme.includes(phrase), `README missing required phrase: ${phrase}`);
}

const allText = requiredFiles
  .filter((file) => !file.endsWith(".json") && file !== "scripts/check.js")
  .map((file) => read(file).toLowerCase())
  .join("\n");

for (const claim of bannedClaims) {
  assert(!allText.includes(claim), `Risky claim found: ${claim}`);
}

assert(!/sk-[a-z0-9_-]{12,}/i.test(allText), "Possible hard-coded API secret found.");

const records = JSON.parse(read("fixtures/openai-compatible-usage.json"));
const prices = JSON.parse(read("fixtures/sample-prices.example.json"));
const report = renderReport(analyze(records, prices));

for (const expected of [
  "# LLM Gateway Usage Summary",
  "Model Route Counts",
  "Estimated Cost Rows",
  "Latency And Error Buckets",
  "Per-Feature Budget Notes",
  "Redaction Checklist",
  "replace with current provider docs"
]) {
  assert(report.toLowerCase().includes(expected.toLowerCase()), `Report missing: ${expected}`);
}

process.stdout.write("check ok\n");
