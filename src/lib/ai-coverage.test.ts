import { test } from "node:test";
import assert from "node:assert/strict";
import { coverageRank, indexSearchTools, indexedWebDomain } from "./ai-coverage";
import { resolveNamedPicks } from "./ai-selection";
import type { Tool } from "./tools-data";

const candidates = [
  { name: "Plain Player", category: "Video", section: "Players", description: "Play video", url: "https://player.example" },
  { name: "Quick Caption", category: "Video", section: "Subtitles", description: "Generate closed captions for video", url: "https://caption.example" },
  { name: "Caption Discord", category: "Video", section: "Subtitles", description: "Generate closed captions for video", url: "https://discord.example", tags: ["companion"] },
  { name: "Quick Edit", category: "Video", section: "Video Editing", description: "Edit video with no watermarks", url: "https://edit.example" },
  { name: "Unknown Edit", category: "Video", section: "Video Editing", description: "Edit video", url: "https://unknown.example" },
  { name: "RemoveIt", category: "Image", section: "Image Editing", description: "Background Remover", url: "https://remove.example" },
] satisfies Tool[];
const index = indexSearchTools(candidates);
const rank = (query: string) => coverageRank(index, query, 10).map(x => x.i);

test("requires capability coverage and does not pad with generic or companion results", () => {
  assert.deepEqual(rank("automatic subtitles for videos"), [1]);
  assert.deepEqual(rank("remove background from a photo"), [5]);
  assert.deepEqual(rank("unicorn quantum"), []);
});

test("requires explicit catalog evidence for a watermark-free requirement", () => {
  assert.deepEqual(rank("video editing without watermark"), [3]);
});

test("roadmap candidates require both name and id, and web links are HTTP(S)", () => {
  const ids = [3, 5];
  const names = (id: number) => candidates[id].name;
  assert.deepEqual(resolveNamedPicks([{ i: 1, name: "RemoveIt" }, { i: 2, name: "RemoveIt" }], ids, names, true).map(x => x.i), [-1, 5]);
  assert.equal(indexedWebDomain("javascript:alert(1)"), null);
  assert.equal(indexedWebDomain("https://caption.example/tool"), "caption.example");
});
