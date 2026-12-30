import { test } from "node:test";
import assert from "node:assert/strict";
import { coverageRank, indexSearchTools, indexedWebDomain, stepFitsTool } from "./ai-coverage";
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

test("a request for something for work finds job resources, not unrelated work names", () => {
  const pool: Tool[] = [
    { name: "Remote Jobs", category: "Misc", section: "Job Search", description: "Job board", url: "https://jobs.example" },
    { name: "Public Work", category: "Learning", section: "Art Galleries", description: "Public domain images", url: "https://art.example" },
  ];
  assert.deepEqual(coverageRank(indexSearchTools(pool), "find something for work", 3).map(x => x.i), [0]);
});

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

test("broad words do not outrank a specific anchor", () => {
  const pool: Tool[] = [
    { name: "Video Download Guide", category: "Video", section: "Tools", description: "Subtitles", url: "https://broad.example" },
    { name: "Subtitle Studio", category: "Video", section: "Subtitles", description: "Video download guide", url: "https://specific.example" },
  ];
  const idx = indexSearchTools(pool);
  assert.deepEqual(coverageRank(idx, "video download subtitle guide", 5).map((x) => x.i), [1, 0]);
});

test("stepFitsTool rejects unrelated tools from the broader goal pool", () => {
  assert.equal(stepFitsTool("remove background from photo", candidates[5]), true);
  assert.equal(stepFitsTool("remove background from photo", candidates[0]), false);
  assert.equal(stepFitsTool("add subtitles to video", candidates[1]), true);
  assert.equal(stepFitsTool("add subtitles to video", candidates[0]), false);
});

test("compound queries interleave matching sub-needs without padding nonsense", () => {
  const pool: Tool[] = [
    { name: "PassVault", category: "Privacy", section: "Password Managers", description: "Password manager vault", url: "https://pass.example" },
    { name: "Auth2FA", category: "Privacy", section: "2FA", description: "Two factor TOTP authenticator", url: "https://auth.example" },
    { name: "PassVault Pro", category: "Privacy", section: "Password Managers", description: "Password manager app", url: "https://pass2.example" },
    { name: "PassVault Lite", category: "Privacy", section: "Password Managers", description: "Password manager web", url: "https://pass3.example" },
  ];
  const idx = indexSearchTools(pool);
  const top2 = coverageRank(idx, "password manager and 2FA", 2).map((x) => pool[x.i].name);
  assert.ok(top2.includes("PassVault") && top2.includes("Auth2FA"));
  assert.deepEqual(coverageRank(idx, "unicorn quantum and teleportation", 5), []);
});
