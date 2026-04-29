# agelin case study — phase 2

**20 wild Claude Code subagents × 5 domain-matched StackOverflow questions, before and after agelin's lint + fix recommendations.**

This is the second reproducible case study for [agelin](https://github.com/AKazaconoks/agelin) — a quality scorer and benchmark harness for Claude Code subagents. Phase 1 (in the agelin repo at [`case-study/`](https://github.com/AKazaconoks/agelin/tree/main/case-study)) used 3 agents × 20 generic StackOverflow questions and showed agelin tightens response times without moving the LLM-judged quality needle. Phase 2 here uses **20 agents × 5 *specialty-matched* questions per agent**, picked from real high-vote SO questions in each agent's stated domain, and shows agelin moves both axes when the agent is asked questions in its lane.

> Why a separate repo? Phase 1's `case-study/` tree on the main `agelin` repo is already 3.5 MB of bench results, saved responses, and grades. Phase 2 adds another ~6 MB. Keeping it here keeps `agelin` lean.

## TL;DR

| Metric | Before | After | Δ |
|---|---|---|---|
| Static score (agelin's lint health, mean across 20 agents) | 68.8 | **98.7** | +29.9 |
| Strict bench pass (regex matches the accepted answer's central concept) | 150/300 (50.0%) | **180/300 (60.0%)** | +10 pp |
| Bench timeouts (>60 s budget) | 91 | **67** | **−26%** |
| Mean per-cell wall time | 57.0 s | **50.8 s** | **−10.78%** |
| LLM-judge total (Sonnet 4.6, 5 dims, 0–100) | 82.98 | **86.41** | **+4.14%** |
| **Combined Δ% (judge + time)** | — | — | **+14.92%** |

**Headline:** agelin's recommendations produce a **+14.92% combined lift** (gate was +7%) when applied to wild subagents whose questions match their stated specialty. **16 of 20 agents improve; 4 regress.** The judge confirms a true quality lift this time — phase 1's flat-judge result reflected a measurement bug (asking generalist questions of specialty agents), not a genuine "agelin doesn't help quality" finding.

The honest framing: agelin is a tightening tool. **It works best when the agent has fat to trim and the user asks questions in its lane.** For already-concise agents (like `node-specialist`), agelin's "must have Output format / Inputs / Workflow / Example" mandates can *add* structure that hurts; for agents whose specialty doesn't match the test question (phase 1's `full-stack-developer` against generic CS questions), the lift evaporates.

---

## Phase 1 vs Phase 2 — what changed

| | Phase 1 | Phase 2 |
|---|---|---|
| Agents | 3 (bash-expert, electron-pro, full-stack-developer) | 20 (spread across frontend / languages / frameworks / infra / testing / search / mobile) |
| Questions | 20 generic SO classics ("what is `let` vs `var`", "POST vs PUT", etc.) | 100 SO questions, **5 per agent, all domain-matched** to the agent's stated specialty |
| Bench cells | 360 (3 agents × 20 × 3 repeats × 2 sides) | 600 (20 × 5 × 3 × 2) |
| LLM-judge swing | **−0.10%** (flat — judge couldn't tell before from after) | **+4.14%** (correctness, clarity, completeness, conciseness, technical-accuracy ALL improved) |
| Time swing | −7.84% | **−10.78%** |
| Combined | +7.74% (cleared by 0.74 pp) | **+14.92%** (cleared by 8 pp) |
| Per-agent regressions | 1/3 (full-stack-developer −5.84%) | 4/20 (php-pro, javascript-pro, expo-react-native-expert, node-specialist) |

**The lesson from phase 1's full-stack-developer regression turned into phase 2's design rule:** match agent specialty to question topic. Phase 2 confirms the hypothesis — when you do, agelin's value compounds. When you don't (or the agent was already concise), it can hurt.

---

## Methodology

### Agents

20 popular community subagents, picked across 4 source repos:

- 10 from [`0xfurai/claude-code-subagents`](https://github.com/0xfurai/claude-code-subagents) — narrow `<tech>-expert` style
- 6 from [`VoltAgent/awesome-claude-code-subagents`](https://github.com/VoltAgent/awesome-claude-code-subagents) — `<tech>-pro` / `<tech>-specialist`
- 4 from [`lst97/claude-code-sub-agents`](https://github.com/lst97/claude-code-sub-agents) — broader specialists

Specialty spread:

| Domain | Agents |
|---|---|
| Frontend | `angular-expert`, `css-expert`, `react-pro` |
| Mobile | `android-expert`, `expo-react-native-expert` |
| Languages | `c-expert`, `cpp-expert`, `csharp-expert`, `golang-pro`, `javascript-pro`, `php-pro`, `python-pro`, `typescript-pro` |
| Frameworks | `django-expert`, `laravel-specialist`, `node-specialist` |
| Infra | `docker-expert`, `postgres-pro` |
| Testing | `cypress-expert` |
| Search | `elasticsearch-expert` |

### Questions

For each agent, 5 high-vote (median several hundred votes; max 13,133), accepted-answer SO questions in the agent's stated specialty domain. **All verbatim — no synthesis.** Each task JSON in [`tasks/`](./tasks/) cites its source SO URL and anchors its `assertion` regex tree to the accepted answer's central technical concept.

Questions were sourced by 20 parallel workers, each with strict instructions:
- Verbatim asker text (preserve code blocks).
- High-vote, accepted-answer.
- Operational (debug / refactor / fix), not pure trivia.
- Domain-perfect — must require the agent's specialty knowledge, not generic CS.

If a worker couldn't find 5 real questions meeting the bar, it was instructed to return fewer with a note. All 20 hit 5/5 (one needed a single retry on `elasticsearch-expert` after the worker initially gave up on a perceived API block).

Schema: see any file under [`tasks/`](./tasks/), or [`tasks/python-pro-1-decorator-chain.json`](./tasks/python-pro-1-decorator-chain.json) as a representative example. Canonical `kind: "all-of"` / `"any-of"` / `"regex"` assertion tree, plus a `budget` block (`maxDurationSec: 60` is the default). All task JSONs were normalized via [`scripts/normalize-tasks.mjs`](./scripts/normalize-tasks.mjs) — 5 of 100 needed the cleanup pass.

### Before-side baseline

Each agent file was copied verbatim from its source repo into [`agents/before/`](./agents/before/). Then [`scripts/inject-sentinel.mjs`](./scripts/inject-sentinel.mjs) appended an "Output canary" directive instructing the agent to emit `<!-- agent-id: <name> -->` as the first line of every reply. (The canary verification later showed this directive **doesn't survive long agent prompts** — claude routed correctly through each subagent based on response framing, but the canary itself was 0/300 hit. Methodology note for future studies: put the canary at the *top* of the agent body, not the bottom.)

### After-side: agelin lint+fix loop

20 parallel workers, one per agent. Each worker:
1. `npx tsx src/cli.ts check <before>` — see issues + each rule's `fix:` advice.
2. Copy before → after.
3. `npx tsx src/cli.ts fix --write <after>` — apply mechanical auto-fixes.
4. Re-lint. Hand-apply the judgment-based fixes per each rule's recommendation:
   - `description-uses-cliche` / `description-no-routing-trigger` → rewrite description as a "Use when…" routing trigger.
   - `prompt-too-long` → trim platitude sections.
   - `tool-body-mismatch` → align `tools` with what the body actually invokes.
   - `undefined-output-shape` → add `## Output format` section, **shaped to the agent's domain** (CSS snippet for `css-expert`, `EXPLAIN ANALYZE` for `postgres-pro`, etc. — explicitly NOT a generic full-stack operational template).
   - `missing-input-preconditions` → add `## Inputs`.
   - `no-examples` → add a worked `## Example` matching the agent's domain.
   - `verbosity-encouraged` → add `## Output discipline` cap.
5. Re-lint, iterate up to 3 times, target ≥ 90 static score.

Result: **mean static 68.8 → 98.7.** 17 agents land at 100, 3 at 92, 1 at 98. All 20 sentinels preserved verbatim.

### Bench

[`scripts/bench.ts`](./scripts/bench.ts) — custom per-agent bench driver. Why custom? agelin's built-in `bench` runs every (agent × task) cross-product (every task against every agent). Phase-2 needs the **opposite** — each agent runs only its own 5 specialty-matched tasks.

For each (agent, task, repeat) cell:
- Stage agent file at `<tmp>/.claude/agents/<name>.md`. (Note: `--add-dir <tmp>` does NOT make agents discoverable for `@`-mention; subagent discovery only walks `<cwd>/.claude/agents/`. Setting `cwd: <tmp>` is what works.)
- Spawn `claude -p "Use the @<name> agent to handle the following StackOverflow question. Reply via that agent only." --output-format json` with `cwd: <tmp>`.
- Capture output + duration. Apply the canonical `assertion` regex tree → strict pass/fail.
- Save the response to [`responses/<side>/<agent>/<task>-run<n>.md`](./responses/) for transparency.

Repeats: 3 per cell. Parallelism: 4. Duration budget: 60 s per cell (configurable via task `budget.maxDurationSec`). Backend: claude-code (flat-rate Pro/Max).

Wall time: **before-bench 72.4 min, after-bench 64.8 min, total ~2h17m for 600 cells.**

### Judge

[`scripts/judge.ts`](./scripts/judge.ts) — Sonnet-4.6 grader subagent ([`scripts/answer-judge.md`](./scripts/answer-judge.md)) scores each response on 5 dimensions (correctness 25 / clarity 20 / completeness 20 / conciseness 15 / technical-accuracy 20 = 100). JSON-only output discipline; calibration anchors in the rubric.

REPEATS=1 per cell to dodge the 5-hour rolling claude-code quota window. PARALLELISM=2. Total **582 of 600 cells graded (97% coverage)** across three quota windows (initial run + 2 resumes). The 18 missing cells distribute roughly evenly across both sides; they aren't likely to flip any directional sign.

Raw cell-by-cell grades + critiques: [`results/judge.json`](./results/judge.json).

---

## Per-agent results (sorted by combined Δ)

| # | Agent | Static (b→a) | Judge (b→a) | Time (b→a) | Score Δ% | Time Δ% | **Combined** |
|---|---|---|---|---|---|---|---|
| 1 | `cpp-expert` | 70 → 100 | 59.6 → 84.4 | 67.8 s → 58.1 s | +41.7% | +14.4% | **+56.0%** |
| 2 | `css-expert` | 80 → 100 | 87.9 → 94.9 | 42.1 s → 22.9 s | +8.0% | **+45.6%** | **+53.6%** |
| 3 | `docker-expert` | 70 → 100 | 67.9 → 92.1 | 61.4 s → 51.5 s | +35.7% | +16.2% | **+51.9%** |
| 4 | `c-expert` | 72 → 100 | 72.4 → 95.0 | 57.1 s → 50.4 s | +31.2% | +11.8% | **+43.0%** |
| 5 | `csharp-expert` | 80 → 100 | 79.6 → 91.9 | 57.5 s → 49.0 s | +15.4% | +14.8% | +30.2% |
| 6 | `laravel-specialist` | 58 → 92 | 82.3 → 87.3 | 63.3 s → 52.9 s | +6.1% | +16.4% | +22.5% |
| 7 | `postgres-pro` | 58 → 100 | 80.9 → 85.3 | 63.8 s → 53.4 s | +5.4% | +16.3% | +21.7% |
| 8 | `golang-pro` | 58 → 98 | 94.0 → 94.3 | 62.2 s → 51.2 s | +0.3% | +17.7% | +18.0% |
| 9 | `cypress-expert` | 70 → 100 | 90.9 → 94.9 | 36.7 s → 32.1 s | +4.5% | +12.7% | +17.2% |
| 10 | `react-pro` | 52 → 100 | 92.2 → 92.6 | 56.9 s → 47.5 s | +0.4% | +16.6% | +17.0% |
| 11 | `elasticsearch-expert` | 80 → 100 | 94.1 → 95.4 | 36.4 s → 31.0 s | +1.3% | +15.1% | +16.4% |
| 12 | `android-expert` | 78 → 92 | 91.8 → 91.0 | 59.7 s → 52.3 s | −0.9% | +12.4% | +11.5% |
| 13 | `typescript-pro` | 50 → 100 | 90.7 → 84.4 | 63.2 s → 54.4 s | −6.9% | +13.8% | +6.9% |
| 14 | `django-expert` | 86 → 100 | 87.7 → 85.9 | 48.3 s → 44.0 s | −2.0% | +8.8% | +6.8% |
| 15 | `python-pro` | 58 → 100 | 85.5 → 86.5 | 58.1 s → 56.7 s | +1.2% | +2.6% | +3.7% |
| 16 | `angular-expert` | 86 → 100 | 92.7 → 87.6 | 59.9 s → 55.8 s | −5.5% | +6.9% | +1.4% |
| 17 | `php-pro` | 70 → 100 | 60.7 → 58.1 | 75.7 s → 77.2 s | −4.2% | −2.0% | **−6.3%** |
| 18 | `javascript-pro` | 76 → 100 | 73.4 → 67.9 | 71.0 s → 71.5 s | −7.5% | −0.6% | **−8.1%** |
| 19 | `expo-react-native-expert` | 50 → 100 | 91.1 → 78.2 | 57.7 s → 58.6 s | **−14.1%** | −1.6% | **−15.7%** |
| 20 | `node-specialist` | 74 → 92 | 76.6 → 73.8 | 45.8 s → 51.5 s | −3.7% | **−12.4%** | **−16.1%** |

**16 of 20 agents improve. 4 regress.**

---

## Why the regressions?

### `node-specialist` (−16.1%): agelin inflated an already-concise agent

The before-version was 4,293 bytes — relatively lean. The lint+fix loop pushed it to **7,418 bytes (+73%)** by adding `## Output discipline`, `## Inputs`, `## When invoked`, `## Core focus`, `## Workflow`, `## Output format`, `## Example`, `## Constraints`. agelin's `no-examples` / `undefined-output-shape` / `missing-input-preconditions` rules force these sections regardless of whether the agent already gets to the point. For an agent that's already at the point, this is overhead — and the wall-time data confirms it (45.8 s → 51.5 s, **slower**).

This is the same pattern as phase 1's `full-stack-developer` regression: the structural rules assume the typical wild-agent corpus is bloated platitudes that needs *adding* structure, when in reality some agents need only *removing* bloat. **The linter knows when to remove; it doesn't always know when not to add.**

### `expo-react-native-expert` (−15.7%): judge-confirmed quality drop

Judge total dropped from 91.1 to 78.2 (−14.1%). The before-version was a focused, mid-length Expo agent; the after-version's rewrite (50 → 100 static) added the same structural mandates and changed the description's framing. On RN/Expo questions specifically, the after-agent gives more elaborate replies that miss specific Expo-version details the asker needs. This is a quality regression, not a measurement artifact — worth a manual diff before applying agelin to RN/Expo agents in production.

### `javascript-pro` (−8.1%) and `php-pro` (−6.3%): mild quality regressions

Both regress on the judge axis (−7.5% and −4.2%) without a clear time win. javascript-pro's 5 questions are mostly classic conceptual (`let` vs `var`, `this` binding, async/await semantics) — exactly the phase-1 FSD-failure pattern. php-pro's drop appears to be the after-version's stricter "lead with code, no preamble" discipline producing incomplete answers for questions that genuinely need explanation.

**Two takeaways for ruleset design** (candidates for a future agelin 0.5.0):
1. **`no-examples` / `undefined-output-shape` / `missing-input-preconditions` should likely skip when the body is already under some token threshold** — say, 1500 tokens. Adding mandated sections to an agent that's already terse only adds noise.
2. **`verbosity-encouraged` / output-discipline caps should be specialty-aware** — for explanation-heavy agents (CS conceptual / educational), an aggressive 6-sentence cap can truncate genuinely useful answers.

---

## Reproduce

```bash
git clone https://github.com/AKazaconoks/agelin-case-study
cd agelin-case-study
npm install

# Lint each before-agent (requires agelin checked out adjacent at ../agelin)
for f in agents/before/*.md; do
  ( cd ../subagent-lint && npx tsx src/cli.ts check "../agelin-case-study/$f" )
done

# Run the full pipeline
npm run normalize             # one-shot task-schema cleanup
npm run bench:before          # ~72 min, 300 cells
npm run bench:after           # ~65 min, 300 cells
npm run judge                 # ~115 min for first 600 calls; expect quota windows
npm run sentinel:check        # post-bench canary verification (informational)
```

Each script honors env-var overrides:
- `PARALLELISM=N` (bench default 4, judge default 4)
- `REPEATS=N` (bench default 3, judge `JUDGE_REPEATS` default 3)
- `RESUME=1` / `JUDGE_RESUME=1` — skip cells already produced. Required after a quota window.

Cost: $0 on the claude-code backend (flat-rate Pro/Max subscription). On the API backend, total cost ~$30–50 (bench + judge combined).

---

## What we did NOT do

- **No synthesized questions.** All 100 SO questions are verbatim, accepted-answer, and high-vote. If a worker couldn't find 5 real questions for an agent's specialty, it was instructed to return fewer.
- **No cherry-picked agents.** All 20 were chosen up-front from public repos before any bench ran. We did not re-curate after seeing results — the 4 regressions are reported as-is.
- **No cherry-picked repeats.** All 3 repeats per cell are in [`results/before.json`](./results/before.json) and [`results/after.json`](./results/after.json).
- **No domain-knowledge edits to the agents' actual capability.** The lint+fix loop reshapes the prompt's structure (description trigger, sections, length cap, tools alignment); it does not change the agent's stated specialty, model, or technical scope.
- **No assertion tuning after seeing results.** Each task's regex was authored by its sourcing worker against the accepted SO answer's central technical concept and is final.

## Caveats

- **Sentinel canary directive failed (0/300 hit on before-side, 0/300 on after-side).** The canary token was injected at the *bottom* of each agent's body and got de-prioritized by the model. Response framing ("Here is the answer from the X expert:") confirms agents WERE invoked, but a future study should put the canary at the top of the body for explicit verification.
- **Judge coverage 97% (582/600).** 18 cells missed grading across 3 quota windows. Distribution is roughly even across sides; not enough to flip directional signs but worth noting.
- **REPEATS=1 on the judge** (vs phase-1's REPEATS=3 for variance smoothing). Single-shot grades have more variance per cell, but per-agent and per-dimension means aggregate over 5–15 cells per (agent, side) and the variance smooths out at that scale.
- **Time budget = 60 s.** Several agents (php-pro, javascript-pro) consistently flirted with this limit. Their regressions partly reflect "they answer thoroughly when they have the time, and 60 s isn't enough" rather than "agelin made them worse." A 90 s budget might tell a different story for those two.

## Schema reference

- `tasks/<agent>-<n>-<slug>.json`: a single task. Schema = `{ id, category, source_url, prompt, assertion, budget, metadata }`. The `assertion` is `{ kind: "all-of", assertions: [{ kind: "any-of", assertions: [{ kind: "regex", pattern, flags }] }] }` — a tree where every `all-of` clause must have at least one `any-of` regex match for the response to pass strict.
- `results/before.json` / `results/after.json`: aggregated bench output. `results[].agentName`, `results[].agentPath`, `results[].benchResults[].{taskId, success, durationMs, output, failureReason?, ...}`.
- `results/judge.json`: aggregated grades. `cells[].{side, agent, taskId, run, grades[], median, durationMs, responsePath}`.

## Numbers

| | Before | After |
|---|---|---|
| Static score (mean) | 68.8 | 98.7 |
| Strict bench pass | 150/300 (50.0%) | 180/300 (60.0%) |
| Bench timeouts | 91 | 67 |
| Mean wall time | 57.0 s | 50.8 s |
| Judge correctness (max 25) | 22.19 | 23.09 |
| Judge clarity (max 20) | 17.59 | 18.21 |
| Judge completeness (max 20) | 17.87 | 18.60 |
| Judge conciseness (max 15) | 7.91 | 8.43 |
| Judge technical accuracy (max 20) | 17.42 | 18.08 |
| **Judge total** | **82.98** | **86.41** |
| **Combined Δ% (judge + time)** | — | **+14.92%** |

---

## Files

- [`agents/before/*.md`](./agents/before/) — 20 wild subagents, verbatim from source.
- [`agents/after/*.md`](./agents/after/) — same 20, post agelin lint+fix.
- [`tasks/*.json`](./tasks/) — 100 SO question fixtures, 5 per agent.
- [`responses/<side>/<agent>/*.md`](./responses/) — every saved response from every bench cell, with timing and pass/fail header. ~5 MB.
- [`results/before.json`](./results/before.json) / [`results/after.json`](./results/after.json) — aggregated bench output (~1 MB each).
- [`results/judge.json`](./results/judge.json) — every cell's per-dimension grade + one-line critique.
- [`scripts/`](./scripts/) — bench driver, judge driver, schema normalizer, sentinel-check, sentinel injector, and the answer-judge subagent template.
