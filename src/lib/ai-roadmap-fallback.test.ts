import { test } from "node:test";
import assert from "node:assert/strict";
import { buildIndexedFallback } from "./ai-roadmap-fallback";
import type { Tool } from "./tools-data";

const tools: Tool[] = [
  { name: "Recorder", category: "Video", section: "Screen capture", url: "https://record.example", description: "Record your screen." },
  { name: "Audio Editor", category: "Audio", section: "Sound", url: "https://audio.example", tags: ["open source"] },
  { name: "Captioner", category: "Video", section: "Subtitles", url: "https://caption.example" },
];
test("matches an explicit workflow to canonical URLs and preserves order", () => {
  const result = buildIndexedFallback("Build me a roadmap for: record my screen, remove steady background hum from the recording, and create video subtitles", tools,
    query => query.includes("screen") ? [0] : query.includes("noise") ? [1] : [2]);
  assert.deepEqual(result.steps.map(x => x.url), tools.map(x => x.url));
  assert.equal(result.steps[1]?.category, "Audio");
  assert.equal(result.omitted, 0);
});
test("does not fabricate unspecified workflow tasks", () => {
  assert.deepEqual(buildIndexedFallback("Make a good video", tools, () => [0]).steps, []);
});
test("drops unfit steps instead of padding when requireStepFit is enabled", () => {
  const result = buildIndexedFallback(
    "Build me a roadmap for: record my screen, calibrate quantum flux",
    tools,
    (query) => (query.includes("screen") ? [0] : [2]),
    { requireStepFit: true },
  );
  assert.equal(result.steps.length, 1);
  assert.equal(result.steps[0]?.name, "Recorder");
  assert.equal(result.omitted, 1);
});
test("keeps noun pairs intact when splitting tasks", () => {
  const seenQueries: string[] = [];
  buildIndexedFallback(
    "draft essay, check grammar and spelling",
    tools,
    (query) => {
      seenQueries.push(query);
      return [];
    },
  );
  assert.equal(seenQueries.length, 2);
  assert.match(seenQueries[1], /grammar/);
});
