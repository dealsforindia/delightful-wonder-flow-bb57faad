/**
 * Repeatable evaluation runner for Unlocked AI search & roadmap quality.
 *
 * Offline (default, free & fast — tests shortlist, fallback notes, fallback roadmap & honest empty):
 *   bun scripts/eval-ai.ts
 *   node --import tsx scripts/eval-ai.ts --mode=offline
 *   node --import tsx scripts/eval-ai.ts --mode=offline --save=baseline
 *   node --import tsx scripts/eval-ai.ts --mode=offline --compare=baseline
 *
 * Live (calls google/gemini-3.5-flash-lite when GOOGLE_API_KEY is configured):
 *   node --import tsx scripts/eval-ai.ts --mode=live
 *   node --import tsx scripts/eval-ai.ts --mode=live --limit=30 --delay=400
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { EVAL_CASES, type EvalCase } from "../src/lib/ai-eval-cases";
import { buildIndexedFallback } from "../src/lib/ai-roadmap-fallback";
import { buildRoadmap, rankTools, scoreTools } from "../src/lib/ai-tools.server";
import { TOOLS } from "../src/lib/tools-data.server";
import { buildGroundedNote } from "../src/lib/ai-notes";

function redactSecrets(text: string): string {
  return text.replace(/AQ\.[A-Za-z0-9._-]+/g, "[REDACTED]").replace(/AIza[A-Za-z0-9_-]{20,}/g, "[REDACTED]");
}

interface CaseResult {
  id: string;
  group: string;
  expectEmpty: boolean;
  findCount: number;
  findOnTopic: boolean;
  findTopNames: string[];
  findTopCats: string[];
  noteIssues: string[];
  noteLengths: number[];
  sampleNote?: string;
  roadmapCount: number;
  roadmapOmitted: number;
  roadmapNames: string[];
  roadmapStepFits: boolean[];
  roadmapAllFit: boolean;
  roadmapFinished: boolean;
  liveError?: string;
}

function checkNoteIssues(why: string, toolIndex: number): string[] {
  const issues: string[] = [];
  const t = TOOLS[toolIndex];
  if (!t) return ["invalid-index"];
  const text = why.trim();
  if (!text) return ["empty-note"];
  if (!/[.!?]["')\]]*$/.test(text)) issues.push("missing-sentence-end");
  if (/open[- ]source|foss/i.test(text) && !(t.tags ?? []).includes("open source") && !/open[- ]source|foss/i.test(t.description ?? "")) {
    issues.push("unsupported-open-source-claim");
  }
  if (/self[- ]host/i.test(text) && !(t.tags ?? []).includes("self-hostable") && !/self[- ]host/i.test(`${t.description ?? ""} ${t.section ?? ""}`)) {
    issues.push("unsupported-self-host-claim");
  }
  if (/\bno (?:sign[ -]?up|account|log[ -]?in)\b/i.test(text) && !/\b(?:no|without)\s+(?:sign[ -]?up|log[ -]?in|registration|account)\b/i.test(t.description ?? "")) {
    issues.push("unsupported-no-signup-claim");
  }
  if (/\bno watermark|watermark[- ]free\b/i.test(text) && !/\b(?:no watermark|watermark[- ]free|without (?:a )?watermark)\b/i.test(t.description ?? "")) {
    issues.push("unsupported-no-watermark-claim");
  }
  if (/\.{3}$|…$/.test(text)) issues.push("ellipsis-cut");
  return issues;
}

function matchesCase(c: EvalCase, toolIndex: number): boolean {
  const t = TOOLS[toolIndex];
  if (!t) return false;
  const hay = `${t.name} ${t.section} ${t.description ?? ""}`;
  if (c.onTopicPattern.test(hay)) return true;
  if (c.offTopicPattern?.test(hay)) return false;
  return false;
}

async function runCase(c: EvalCase, mode: "offline" | "live"): Promise<CaseResult> {
  let findResults: Array<{ i: number; why: string }> = [];
  let roadmapSteps: Array<{ i: number; action: string; why: string }> = [];
  let roadmapOmitted = 0;
  let roadmapFinished = true;
  let liveError: string | undefined;

  if (mode === "live") {
    try {
      const ranked = await rankTools(c.modePrompt, undefined, 3, undefined, "");
      findResults = ranked.map((r) => ({ i: r.i, why: r.why }));
    } catch (error) {
      liveError = redactSecrets(`find: ${error instanceof Error ? error.message : String(error)}`);
    }
    try {
      const roadmap = await buildRoadmap(c.modePrompt, "");
      roadmapSteps = roadmap.steps.map((s) => ({ i: s.i, action: s.action, why: s.why }));
      roadmapOmitted = roadmap.omittedSteps ?? 0;
    } catch (error) {
      roadmapFinished = false;
      liveError = redactSecrets([liveError, `roadmap: ${error instanceof Error ? error.message : String(error)}`].filter(Boolean).join("; "));
    }
  } else {
    // Offline must never invoke a configured provider or spend model quota.
    findResults = scoreTools(c.modePrompt, 3).map((i) => ({ i, why: buildGroundedNote(TOOLS[i]) }));
    const fb = buildIndexedFallback(c.roadmapTasks, TOOLS, scoreTools, { requireStepFit: true });
    roadmapSteps = fb.steps.map((s) => ({ i: s.i, action: s.action, why: s.why }));
    roadmapOmitted = fb.omitted ?? 0;
  }

  const findOnTopic = c.expectEmpty
    ? findResults.length === 0
    : findResults.slice(0, 3).some((r) => matchesCase(c, r.i) && c.expectedCategories.includes(TOOLS[r.i].category));

  const noteIssues = findResults.flatMap((r) => checkNoteIssues(r.why, r.i));
  const noteLengths = findResults.map((r) => r.why.length);

  const roadmapStepFits = c.expectEmpty
    ? [roadmapSteps.length === 0]
    : mode === "live"
      ? roadmapSteps.map((step) => {
          const t = TOOLS[step.i];
          return Boolean(t && matchesCase(c, step.i));
        })
      : (c.expectedStepPatterns ?? []).map((pat, idx) => {
          const step = roadmapSteps[idx];
          if (!step) return false;
          const t = TOOLS[step.i];
          return Boolean(t && pat.test(`${t.name} ${t.section} ${t.description ?? ""}`));
        });

  return {
    id: c.id,
    group: c.group,
    expectEmpty: Boolean(c.expectEmpty),
    findCount: findResults.length,
    findOnTopic,
    findTopNames: findResults.map((r) => TOOLS[r.i]?.name ?? "?"),
    findTopCats: findResults.map((r) => TOOLS[r.i]?.category ?? "?"),
    noteIssues: Array.from(new Set(noteIssues)),
    noteLengths,
    ...(findResults[0]?.why ? { sampleNote: findResults[0].why } : {}),
    roadmapCount: roadmapSteps.length,
    roadmapOmitted,
    roadmapNames: roadmapSteps.map((s) => TOOLS[s.i]?.name ?? "?"),
    roadmapStepFits,
    roadmapAllFit: roadmapStepFits.every(Boolean) && (c.expectEmpty ? roadmapSteps.length === 0 : roadmapSteps.length > 0),
    roadmapFinished,
    ...(liveError ? { liveError } : {}),
  };
}

function summarize(results: CaseResult[]) {
  const real = results.filter((r) => !r.expectEmpty);
  const empty = results.filter((r) => r.expectEmpty);
  const findHits = real.filter((r) => r.findOnTopic).length;
  const emptyHonest = empty.filter((r) => r.findCount === 0 && r.roadmapCount === 0).length;
  const totalSteps = real.reduce((n, r) => n + r.roadmapStepFits.length, 0);
  const fittedSteps = real.reduce((n, r) => n + r.roadmapStepFits.filter(Boolean).length, 0);
  const roadmapsAllFit = real.filter((r) => r.roadmapAllFit).length;
  const noteIssueCases = real.filter((r) => r.noteIssues.length > 0).length;
  const finished = results.filter((r) => r.roadmapFinished).length;
  return {
    totalCases: results.length,
    realCases: real.length,
    findOnTopic: `${findHits}/${real.length}`,
    findOnTopicNum: findHits,
    roadmapStepsFit: `${fittedSteps}/${totalSteps}`,
    roadmapStepsFitNum: fittedSteps,
    roadmapAllFit: `${roadmapsAllFit}/${real.length}`,
    emptyHonest: `${emptyHonest}/${empty.length}`,
    noteIssueCases,
    finished: `${finished}/${results.length}`,
  };
}

async function main() {
  const args = process.argv.slice(2);
  const modeArg = args.find((a) => a.startsWith("--mode="))?.split("=")[1];
  const mode: "offline" | "live" = modeArg === "live" ? "live" : "offline";
  const saveName = args.find((a) => a.startsWith("--save="))?.split("=")[1];
  const outputPath = args.find((a) => a.startsWith("--output="))?.slice("--output=".length);
  const compareName = args.find((a) => a.startsWith("--compare="))?.split("=")[1];
  const limitArg = Number(args.find((a) => a.startsWith("--limit="))?.split("=")[1] ?? "0");
  const delayMs = Number(args.find((a) => a.startsWith("--delay="))?.split("=")[1] ?? "0");

  if (mode === "live" && !process.env.GOOGLE_API_KEY && !process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    console.error("ERROR: GOOGLE_API_KEY is not set. Run offline mode (default) or set GOOGLE_API_KEY for --mode=live.");
    process.exit(2);
  }

  const cases = limitArg > 0 ? EVAL_CASES.slice(0, limitArg) : EVAL_CASES;
  const out = outputPath ?? (saveName ? path.join(process.cwd(), "scripts", `.eval-${saveName}.json`) : undefined);
  if (out && existsSync(out)) {
    throw new Error(`Evaluation output already exists: ${out}. Use a new snapshot name.`);
  }
  const results: CaseResult[] = [];
  for (let idx = 0; idx < cases.length; idx++) {
    const res = await runCase(cases[idx], mode);
    results.push(res);
    // Preserve each outcome immediately, including partial runs.
    if (out) writeFileSync(out, JSON.stringify({ mode, expectedCaseIds: cases.map(c => c.id), summary: summarize(results), results }, null, 2), { flag: idx === 0 ? "wx" : "w" });
    if (mode === "live") {
      process.stderr.write(`[${idx + 1}/${cases.length}] ${res.id} find:${res.findOnTopic ? "PASS" : "MISS"}(${res.findCount}) rm:${res.roadmapCount}${res.roadmapOmitted ? `(-${res.roadmapOmitted})` : ""}${res.liveError ? " ERR" : ""}\n`);
      if (res.liveError && /quota|resource.exhausted|429|403|permission|api.key|billing|credit/i.test(res.liveError)) {
        console.error("Live evaluation paused after a provider limit or access failure; remaining cases were not attempted.");
        break;
      }
      if (delayMs > 0 && idx < cases.length - 1) await new Promise((r) => setTimeout(r, delayMs));
    }
  }

  const summary = summarize(results);
  console.log(`\n=== Unlocked AI Eval (${mode}) ===`);
  console.log(JSON.stringify(summary, null, 2));
  console.log("\nPer-case details:");
  for (const r of results) {
    const f = r.findOnTopic ? "PASS" : "MISS";
    const m = r.roadmapAllFit ? "PASS" : `${r.roadmapStepFits.filter(Boolean).length}/${r.roadmapStepFits.length}`;
    const issues = r.noteIssues.length ? ` notes:[${r.noteIssues.join(",")}]` : "";
    const lens = r.noteLengths.length ? ` len:[${r.noteLengths.join(",")}]` : "";
    const err = r.liveError ? ` ERR:${r.liveError}` : "";
    console.log(
      `${r.id.padEnd(28)} find:${f.padEnd(4)} (${r.findCount}) [${r.findTopNames.join(" | ")}]  rm:${m.padEnd(4)} (${r.roadmapCount}${r.roadmapOmitted ? `,drop:${r.roadmapOmitted}` : ""}) [${r.roadmapNames.join(" | ")}]${lens}${issues}${err}`,
    );
  }

  if (out) {
    console.log(`\nSaved snapshot to ${out}`);
  }

  if (compareName) {
    const prevPath = path.join(process.cwd(), "scripts", `.eval-${compareName}.json`);
    if (existsSync(prevPath)) {
      const prev = JSON.parse(readFileSync(prevPath, "utf8")) as { summary: ReturnType<typeof summarize>; results: CaseResult[] };
      console.log(`\n=== Comparison vs ${compareName} ===`);
      console.log(`Find on-topic:   ${prev.summary.findOnTopic} -> ${summary.findOnTopic}`);
      console.log(`Roadmap steps:   ${prev.summary.roadmapStepsFit} -> ${summary.roadmapStepsFit}`);
      console.log(`Roadmap all-fit: ${prev.summary.roadmapAllFit} -> ${summary.roadmapAllFit}`);
      console.log(`Honest empty:    ${prev.summary.emptyHonest} -> ${summary.emptyHonest}`);
      console.log(`Note issues:     ${prev.summary.noteIssueCases} -> ${summary.noteIssueCases}`);
    } else {
      console.log(`\nNo snapshot found at ${prevPath}`);
    }
  }
}

void main();
