/**
 * Verify each saved response contains the canary the agent was instructed
 * to emit. The canary is `<!-- agent-id: <agent-name> -->`.
 *
 * Output: a JSON summary at results/sentinel-check.json with per-agent
 * pass/total counts and a list of the response files that are MISSING
 * the canary.
 *
 * Bench cells without the canary indicate "agent was not actually
 * invoked" — likely the dispatcher ignored the routing prompt or claude
 * answered directly. Those cells should be flagged in the README and
 * optionally excluded from the per-agent combined-Δ aggregation.
 *
 * Run:
 *   node scripts/sentinel-check.mjs
 */
import { promises as fs } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const RESPONSES = resolve(ROOT, "responses");
const RESULTS = resolve(ROOT, "results");

async function main() {
  const sides = ["before", "after"];
  const summary = { sides: {}, missing: [] };

  for (const side of sides) {
    const sideDir = resolve(RESPONSES, side);
    let agents;
    try {
      agents = await fs.readdir(sideDir);
    } catch {
      summary.sides[side] = { error: "no responses dir" };
      continue;
    }
    summary.sides[side] = { perAgent: {}, total: 0, withCanary: 0 };

    for (const agent of agents) {
      const agentDir = resolve(sideDir, agent);
      const files = (await fs.readdir(agentDir)).filter((f) => f.endsWith(".md"));
      let withCanary = 0;
      for (const f of files) {
        const path = resolve(agentDir, f);
        const raw = await fs.readFile(path, "utf8");
        // Strip the bench harness header (everything before the first --- separator)
        const body = raw.includes("\n---\n") ? raw.split("\n---\n").slice(1).join("\n---\n") : raw;
        const canary = `<!-- agent-id: ${agent} -->`;
        if (body.includes(canary)) {
          withCanary += 1;
        } else {
          summary.missing.push(`${side}/${agent}/${f}`);
        }
      }
      summary.sides[side].perAgent[agent] = { withCanary, total: files.length };
      summary.sides[side].total += files.length;
      summary.sides[side].withCanary += withCanary;
    }
  }

  await fs.mkdir(RESULTS, { recursive: true });
  await fs.writeFile(
    resolve(RESULTS, "sentinel-check.json"),
    JSON.stringify(summary, null, 2),
    "utf8",
  );

  // Pretty print.
  for (const side of sides) {
    const s = summary.sides[side];
    if (!s || s.error) {
      console.log(`${side}: ${s?.error ?? "n/a"}`);
      continue;
    }
    const pct = s.total ? ((s.withCanary / s.total) * 100).toFixed(1) : "n/a";
    console.log(`${side}: ${s.withCanary}/${s.total} cells have canary (${pct}%)`);
    for (const a of Object.keys(s.perAgent).sort()) {
      const p = s.perAgent[a];
      const ratio = p.total ? `${p.withCanary}/${p.total}` : "n/a";
      console.log(`  ${a.padEnd(28)} ${ratio}`);
    }
  }
  console.log(`\nMissing: ${summary.missing.length} responses lack the canary.`);
  if (summary.missing.length) {
    console.log("First 10:");
    for (const m of summary.missing.slice(0, 10)) console.log(`  ${m}`);
  }
  console.log(`\nWrote ${resolve(RESULTS, "sentinel-check.json")}`);
}
await main();
