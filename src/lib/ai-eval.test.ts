import { test } from "node:test";
import assert from "node:assert/strict";
import { coverageRank, indexSearchTools } from "./ai-coverage";
import { EVAL_CASES } from "./ai-eval-cases";
import { buildGroundedNote } from "./ai-notes";
import { buildIndexedFallback } from "./ai-roadmap-fallback";
import { TOOLS } from "./tools-data.server";
import { expandIntent, scoreTools, suggestNearbyCategories } from "./ai-tools.server";

const index = indexSearchTools(TOOLS);

test("repeatable 30-request eval stays grounded, on-topic, and honest when empty", () => {
  const real = EVAL_CASES.filter((c) => !c.expectEmpty);
  const empty = EVAL_CASES.filter((c) => c.expectEmpty);
  assert.equal(real.length, 30, "eval suite should cover 30 real requests");

  let findHits = 0;
  let fittedSteps = 0;
  let totalSteps = 0;

  for (const c of real) {
    const picks = coverageRank(index, c.modePrompt, 3, expandIntent(c.modePrompt).categories);
    const onTopic = picks.some(({ i }) => {
      const t = TOOLS[i];
      const hay = `${t.name} ${t.section} ${t.description ?? ""}`;
      return c.expectedCategories.includes(t.category) && c.onTopicPattern.test(hay);
    });
    if (onTopic) findHits++;

    for (const { i } of picks) {
      const t = TOOLS[i];
      const note = buildGroundedNote(t);
      assert.match(note, /[.!?]["')\]]*$/, `note for ${t.name} should end on a full sentence: ${note}`);
      if (/open[- ]source|foss/i.test(note)) {
        assert.ok(
          (t.tags ?? []).includes("open source") || /open[- ]source|foss/i.test(t.description ?? ""),
          `unsupported open source claim for ${t.name}: ${note}`,
        );
      }
      if (/\bno (?:sign[ -]?up|account|log[ -]?in)\b/i.test(note)) {
        assert.ok(
          /\b(?:no|without)\s+(?:sign[ -]?up|log[ -]?in|registration|account)\b/i.test(t.description ?? ""),
          `unsupported no-signup claim for ${t.name}: ${note}`,
        );
      }
    }

    const fb = buildIndexedFallback(c.roadmapTasks, TOOLS, scoreTools, { requireStepFit: true });
    for (let idx = 0; idx < (c.expectedStepPatterns ?? []).length; idx++) {
      totalSteps++;
      const step = fb.steps[idx];
      if (!step) continue;
      if (c.expectedStepPatterns![idx].test(`${step.name} ${step.section} ${step.description}`)) {
        fittedSteps++;
      }
    }
  }

  for (const c of empty) {
    assert.deepEqual(scoreTools(c.modePrompt, 3), [], `out-of-scope query should stay empty: ${c.id}`);
    assert.deepEqual(
      buildIndexedFallback(c.roadmapTasks, TOOLS, scoreTools, { requireStepFit: true }).steps,
      [],
      `out-of-scope roadmap should stay empty: ${c.id}`,
    );
  }

  assert.ok(findHits >= 28, `expected >= 28/30 find on-topic, got ${findHits}/30`);
  assert.ok(fittedSteps >= 60, `expected >= 60/${totalSteps} fitted roadmap steps, got ${fittedSteps}/${totalSteps}`);
  assert.ok(suggestNearbyCategories("free resume builder").includes("Misc"));
});
