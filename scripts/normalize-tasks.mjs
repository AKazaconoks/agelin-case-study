/**
 * Normalize phase-2 task JSONs to the canonical bench schema.
 *
 * Workers were inconsistent: 8 of them used a non-canonical shape
 *   { "all_of": [ { "any_of": [ { "match": "..." } ] } ] }
 * while the canonical shape (matching tasks/case-study/so-1132941-...)
 * is
 *   { "kind": "all-of",
 *     "assertions": [
 *       { "kind": "any-of",
 *         "assertions": [ { "kind": "regex", "pattern": "...", "flags": "i" } ]
 *       } ] }
 *
 * Also adds the default `budget` block if missing.
 *
 * Idempotent: running twice on the same files is a no-op.
 *
 * Run:
 *   node scripts/normalize-tasks.mjs
 */

import { promises as fs } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const TASKS_DIR = resolve(__dirname, "..", "tasks");

const DEFAULT_BUDGET = {
  maxTokens: 3500,
  maxCostUsd: 0.04,
  maxDurationSec: 60,
  maxToolCalls: 2,
};

/** Convert a non-canonical assertion (`all_of`/`any_of`/`match`) to canonical. */
function normalizeAssertion(node) {
  if (!node || typeof node !== "object") return node;

  // Already canonical (has "kind" field) — recurse into children.
  if (typeof node.kind === "string") {
    if (Array.isArray(node.assertions)) {
      node.assertions = node.assertions.map(normalizeAssertion);
    }
    if (typeof node.pattern === "string" && typeof node.flags !== "string") {
      node.flags = "i"; // sane default
    }
    return node;
  }

  // Legacy shape: { all_of: [...] }
  if (Array.isArray(node.all_of)) {
    return {
      kind: "all-of",
      assertions: node.all_of.map(normalizeAssertion),
    };
  }
  // Legacy shape: { any_of: [...] }
  if (Array.isArray(node.any_of)) {
    return {
      kind: "any-of",
      assertions: node.any_of.map(normalizeAssertion),
    };
  }
  // Legacy leaf: { match: "regex" }
  if (typeof node.match === "string") {
    return {
      kind: "regex",
      pattern: node.match,
      flags: "i",
    };
  }
  // Legacy leaf: { contains: "literal" } — convert to escaped regex.
  if (typeof node.contains === "string") {
    const escaped = node.contains.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return {
      kind: "regex",
      pattern: escaped,
      flags: "i",
    };
  }

  // Unknown — leave alone, will surface as a validation issue.
  return node;
}

async function main() {
  const files = (await fs.readdir(TASKS_DIR))
    .filter((f) => f.endsWith(".json"))
    .sort();
  console.log(`Found ${files.length} task JSONs in ${TASKS_DIR}`);

  let normalized = 0;
  let budgetAdded = 0;
  let unchanged = 0;
  const issues = [];

  for (const f of files) {
    const path = join(TASKS_DIR, f);
    const raw = await fs.readFile(path, "utf8");
    let json;
    try {
      json = JSON.parse(raw);
    } catch (err) {
      issues.push(`${f}: parse error — ${err.message}`);
      continue;
    }
    const before = JSON.stringify(json);

    if (json.assertion) {
      json.assertion = normalizeAssertion(json.assertion);
    } else {
      issues.push(`${f}: missing assertion`);
    }
    if (!json.budget) {
      json.budget = { ...DEFAULT_BUDGET };
      budgetAdded += 1;
    }

    const after = JSON.stringify(json);
    if (before !== after) {
      await fs.writeFile(path, JSON.stringify(json, null, 2) + "\n", "utf8");
      normalized += 1;
    } else {
      unchanged += 1;
    }
  }

  console.log(`Normalized: ${normalized} | Budget added: ${budgetAdded} | Unchanged: ${unchanged}`);
  if (issues.length) {
    console.log(`\nIssues:`);
    for (const i of issues) console.log(`  ${i}`);
    process.exit(1);
  }
}

await main();
