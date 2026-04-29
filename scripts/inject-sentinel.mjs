/**
 * Inject a canary sentinel into each before-agent's body.
 * The bench harness will save responses; we grep for the canary in
 * post-processing to verify the subagent (vs raw claude) actually
 * answered.
 *
 * Idempotent: if the sentinel block already exists, skip.
 */
import { promises as fs } from "node:fs";
import { join, basename } from "node:path";

const DIR = "C:/Users/akaza/RiderProjects/agelin-case-study/agents/before";
const SENTINEL_HEADER = "<!-- agelin-case-study sentinel: do not remove -->";

async function main() {
  const files = (await fs.readdir(DIR)).filter((f) => f.endsWith(".md"));
  for (const f of files) {
    const path = join(DIR, f);
    const raw = await fs.readFile(path, "utf8");
    if (raw.includes(SENTINEL_HEADER)) {
      console.log(`SKIP ${f} (already has sentinel)`);
      continue;
    }
    const agentName = basename(f, ".md");
    // The sentinel directive: agent must echo a unique canary on first line.
    const directive = `\n## Output canary (mandatory — do not omit)\n\nBefore your actual answer, emit the LITERAL token below as the very first line of your reply, exactly:\n\n    <!-- agent-id: ${agentName} -->\n\nThis canary lets the bench harness verify that you (the \`${agentName}\` subagent) actually handled the request rather than a generic Claude. Always emit it. No exceptions.\n`;
    // Append at end of file. Most agent prompts have body, no closing block.
    const next = raw.replace(/\s*$/, "\n") + SENTINEL_HEADER + "\n" + directive;
    await fs.writeFile(path, next, "utf8");
    console.log(`INJECT ${f}`);
  }
}
await main();
