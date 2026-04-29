/**
 * Phase-2 bench driver.
 *
 * Why custom? agelin's built-in `bench` runs every (agent, task) cross-
 * product (every task against every agent). Phase-2 needs the *opposite* —
 * each of 20 agents runs only its own 5 specialty-matched tasks, no cross.
 *
 * What it does:
 *   1. Discover agents under `agents/<side>/*.md`.
 *   2. For each agent, find its 5 tasks (filename prefix `<agent>-N-*.json`
 *      OR `metadata.agent === name`).
 *   3. For each (agent, task, repeat) cell:
 *      - Stage the agent file in a per-spawn tmp dir.
 *      - Spawn `claude -p "<routing prompt>" --add-dir <tmp> --output-format json`.
 *      - Capture output + duration.
 *      - Run the canonical assertion tree (`kind: all-of/any-of/regex`)
 *        against the output → strict pass/fail.
 *      - Save the response to `responses/<side>/<agent>/<task>-run<n>.md`
 *        for transparency + later judge runs.
 *   4. Write `results/<side>.json` matching phase-1's schema so
 *      `case-study/judge.ts` (copied here as `scripts/judge.ts`) can
 *      consume it unchanged.
 *
 * Concurrency: PARALLELISM workers (default 4). Per-call timeout enforced
 * by `task.budget.maxDurationSec` (Default 60s).
 *
 * Run:
 *   npx tsx scripts/bench.ts before    # → results/before.json
 *   npx tsx scripts/bench.ts after     # → results/after.json
 *
 * Env overrides:
 *   PARALLELISM=N   (default 4)
 *   REPEATS=N       (default 3)
 *   RESUME=1        (skip cells already in results/<side>.json)
 */

import { spawn } from "node:child_process";
import { promises as fs } from "node:fs";
import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import matter from "gray-matter";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const AGENTS_DIR = resolve(ROOT, "agents");
const TASKS_DIR = resolve(ROOT, "tasks");
const RESULTS_DIR = resolve(ROOT, "results");
const RESPONSES_DIR = resolve(ROOT, "responses");

const PARALLELISM = Number(process.env.PARALLELISM ?? 4);
const REPEATS = Number(process.env.REPEATS ?? 3);
const RESUME = process.env.RESUME === "1";

interface Assertion {
  kind: "all-of" | "any-of" | "regex";
  assertions?: Assertion[];
  pattern?: string;
  flags?: string;
}

interface Task {
  id: string;
  category: string;
  source_url: string;
  prompt: string;
  assertion: Assertion;
  budget?: { maxDurationSec?: number };
  metadata?: { agent?: string };
}

interface BenchRun {
  taskId: string;
  agentName: string;
  success: boolean;
  durationMs: number;
  costUsd: number;
  inputTokens: number;
  outputTokens: number;
  output: string;
  failureReason?: string;
}

interface AgentResults {
  agentName: string;
  agentPath: string;
  benchResults: BenchRun[];
}

interface BenchData {
  results: AgentResults[];
  generatedAt: string;
}

function evalAssertion(text: string, a: Assertion): boolean {
  if (a.kind === "regex") {
    if (!a.pattern) return false;
    try {
      const re = new RegExp(a.pattern, a.flags ?? "");
      return re.test(text);
    } catch {
      return false;
    }
  }
  if (a.kind === "all-of") {
    return (a.assertions ?? []).every((c) => evalAssertion(text, c));
  }
  if (a.kind === "any-of") {
    return (a.assertions ?? []).some((c) => evalAssertion(text, c));
  }
  return false;
}

interface CliJson {
  result?: string;
  is_error?: boolean;
  duration_ms?: number;
  total_cost_usd?: number;
  usage?: { input_tokens?: number; output_tokens?: number };
}

async function runOneCell(
  agentName: string,
  agentRaw: string,
  task: Task,
): Promise<BenchRun> {
  const started = Date.now();
  // Subagent discovery: claude looks in `<cwd>/.claude/agents/<name>.md`,
  // not in --add-dir'd paths. So stage the agent inside a per-cell project
  // root and use that as cwd.
  const tmpDir = mkdtempSync(join(tmpdir(), "phase2-bench-"));
  const agentsDir = join(tmpDir, ".claude", "agents");
  await fs.mkdir(agentsDir, { recursive: true });
  const tmpPath = join(agentsDir, `${agentName}.md`);
  const budgetSec = task.budget?.maxDurationSec ?? 60;

  await fs.writeFile(tmpPath, agentRaw, "utf8");

  // Routing prompt: tell the dispatcher to use this specific agent.
  const userMessage = `Use the @${agentName} agent to handle the following StackOverflow question. Reply via that agent only — do NOT answer directly.\n\n${task.prompt}`;

  return new Promise<BenchRun>((resolveP) => {
    const child = spawn(
      "claude",
      [
        "-p",
        userMessage,
        "--output-format",
        "json",
      ],
      { stdio: ["ignore", "pipe", "pipe"], shell: false, cwd: tmpDir },
    );

    let stdout = "";
    let stderr = "";
    const timeout = setTimeout(() => {
      try { child.kill(); } catch { /* */ }
    }, (budgetSec + 30) * 1000);

    child.stdout.on("data", (d) => (stdout += d.toString()));
    child.stderr.on("data", (d) => (stderr += d.toString()));

    child.on("close", (code) => {
      clearTimeout(timeout);
      const durationMs = Date.now() - started;
      // Best-effort cleanup.
      fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});

      let cli: CliJson | null = null;
      try { cli = JSON.parse(stdout) as CliJson; } catch { /* */ }

      if (code !== 0 || !cli || cli.is_error) {
        resolveP({
          taskId: task.id,
          agentName,
          success: false,
          durationMs,
          costUsd: cli?.total_cost_usd ?? 0,
          inputTokens: cli?.usage?.input_tokens ?? 0,
          outputTokens: cli?.usage?.output_tokens ?? 0,
          output: cli?.result ?? "",
          failureReason: `cli error: code=${code} stderr=${stderr.slice(0, 200)}`,
        });
        return;
      }

      const output = cli.result ?? "";
      // Apply duration budget as a separate failure mode (matches phase-1).
      const overBudget = durationMs > budgetSec * 1000;
      let success = false;
      let failureReason: string | undefined;
      if (overBudget) {
        failureReason = `duration budget exceeded: ${(durationMs / 1000).toFixed(2)}s > ${budgetSec}s`;
      } else {
        success = evalAssertion(output, task.assertion);
        if (!success) failureReason = "assertion failed";
      }

      resolveP({
        taskId: task.id,
        agentName,
        success,
        durationMs,
        costUsd: cli.total_cost_usd ?? 0,
        inputTokens: cli.usage?.input_tokens ?? 0,
        outputTokens: cli.usage?.output_tokens ?? 0,
        output,
        failureReason,
      });
    });
  });
}

interface QueueItem {
  agentName: string;
  agentRaw: string;
  task: Task;
  runIdx: number;
  side: "before" | "after";
}

async function processQueue(items: QueueItem[]): Promise<BenchRun[]> {
  const results: BenchRun[] = [];
  let completed = 0;
  const total = items.length;
  const queue = [...items];

  async function worker() {
    while (queue.length > 0) {
      const item = queue.shift();
      if (!item) return;
      const { agentName, agentRaw, task, runIdx, side } = item;
      const cell = await runOneCell(agentName, agentRaw, task);
      // Save the response markdown for transparency + later judge consumption.
      const respDir = resolve(RESPONSES_DIR, side, agentName);
      await fs.mkdir(respDir, { recursive: true });
      const respPath = resolve(respDir, `${task.id}-run${runIdx}.md`);
      const header =
        `<!-- ${side} / ${agentName} / ${task.id} / run ${runIdx} -->\n\n` +
        `**Duration**: ${(cell.durationMs / 1000).toFixed(1)}s\n` +
        `**Strict pass**: ${cell.success}\n` +
        `**Failure reason**: ${cell.failureReason ?? "n/a"}\n\n---\n`;
      await fs.writeFile(respPath, header + cell.output, "utf8");

      results.push(cell);
      completed += 1;
      console.log(
        `[${completed}/${total}] ${side}/${agentName}/${task.id}#${runIdx} ${(cell.durationMs / 1000).toFixed(1)}s pass=${cell.success}`,
      );
    }
  }

  await Promise.all(Array.from({ length: PARALLELISM }, () => worker()));
  return results;
}

async function main() {
  const side = process.argv[2] as "before" | "after";
  if (side !== "before" && side !== "after") {
    console.error("usage: tsx scripts/bench.ts (before|after)");
    process.exit(1);
  }

  const sideDir = resolve(AGENTS_DIR, side);
  const agentFiles = readdirSync(sideDir).filter((f) => f.endsWith(".md"));
  console.log(`Found ${agentFiles.length} agents in ${sideDir}`);

  // Map agentName -> { raw, file }
  const agents = new Map<string, { raw: string; file: string }>();
  for (const f of agentFiles) {
    const fullPath = join(sideDir, f);
    const raw = readFileSync(fullPath, "utf8");
    const fm = matter(raw);
    const name = (fm.data?.name ?? f.replace(/\.md$/, "")) as string;
    agents.set(name, { raw, file: fullPath });
  }

  // Index tasks by their target agent (metadata.agent or category).
  const taskFiles = readdirSync(TASKS_DIR).filter((f) => f.endsWith(".json"));
  const tasksByAgent = new Map<string, Task[]>();
  for (const tf of taskFiles) {
    const t = JSON.parse(readFileSync(join(TASKS_DIR, tf), "utf8")) as Task;
    const target = t.metadata?.agent ?? t.category;
    if (!target) continue;
    if (!tasksByAgent.has(target)) tasksByAgent.set(target, []);
    tasksByAgent.get(target)!.push(t);
  }

  // Build the work queue: each (agent, task, repeat).
  const items: QueueItem[] = [];
  for (const [name, info] of agents) {
    const ts = tasksByAgent.get(name) ?? [];
    if (ts.length === 0) {
      console.warn(`WARN: no tasks for agent ${name}`);
      continue;
    }
    for (const t of ts) {
      for (let r = 1; r <= REPEATS; r++) {
        items.push({ agentName: name, agentRaw: info.raw, task: t, runIdx: r, side });
      }
    }
  }
  console.log(`Queued ${items.length} cells (${agents.size} agents × tasks × ${REPEATS} repeats), parallelism=${PARALLELISM}`);

  // Resume support: skip cells whose response markdown already exists with content.
  let actualItems = items;
  if (RESUME) {
    const filtered: QueueItem[] = [];
    for (const item of items) {
      const respPath = resolve(RESPONSES_DIR, item.side, item.agentName, `${item.task.id}-run${item.runIdx}.md`);
      try {
        const stat = await fs.stat(respPath);
        if (stat.size > 200) continue; // already done with real content
      } catch { /* not yet */ }
      filtered.push(item);
    }
    console.log(`RESUME: skipping ${items.length - filtered.length} already-done; running ${filtered.length}`);
    actualItems = filtered;
  }

  await fs.mkdir(RESULTS_DIR, { recursive: true });
  const t0 = Date.now();
  const allCells = await processQueue(actualItems);
  const elapsedMin = ((Date.now() - t0) / 60_000).toFixed(1);
  console.log(`\nDone in ${elapsedMin} min — ${allCells.length} cells`);

  // Group results by agent.
  const byAgent = new Map<string, BenchRun[]>();
  for (const c of allCells) {
    if (!byAgent.has(c.agentName)) byAgent.set(c.agentName, []);
    byAgent.get(c.agentName)!.push(c);
  }
  // If RESUME mode, also load already-saved benchResults from prior run.
  // (Skipped here — the response markdowns are the source of truth; future
  //  re-aggregation can read them. For the first run, byAgent is complete.)

  const out: BenchData = {
    results: [...byAgent].map(([name, runs]) => ({
      agentName: name,
      agentPath: agents.get(name)!.file,
      benchResults: runs,
    })),
    generatedAt: new Date().toISOString(),
  };
  const outPath = resolve(RESULTS_DIR, `${side}.json`);
  await fs.writeFile(outPath, JSON.stringify(out, null, 2) + "\n", "utf8");
  console.log(`Wrote ${outPath}`);
}

await main();
