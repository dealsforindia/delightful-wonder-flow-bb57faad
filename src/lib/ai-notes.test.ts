import { test } from "node:test";
import assert from "node:assert/strict";
import { buildGroundedNote, NOTE_MAX_CHARS, sanitizeModelNote, truncateAtSentence } from "./ai-notes";
import type { Tool } from "./tools-data";

const plainTool: Tool = {
  name: "PlainMaker",
  url: "https://plain.example",
  category: "Image",
  section: "▷ Design Apps",
  description: "Design social graphics and simple posters in the browser. Exports PNG and JPG files without installing software. Useful for quick campaign drafts and banner layouts.",
  tags: ["signup"],
};

test("truncateAtSentence preserves longer explanations and ends on a complete sentence", () => {
  const note = truncateAtSentence(plainTool.description!, NOTE_MAX_CHARS);
  assert.ok(note.length > 160, "note should not be cut at 120-160 chars");
  assert.match(note, /[.!?]$/);
  assert.ok(!note.endsWith("..."));
  assert.ok(!note.endsWith("…"));
});

test("truncateAtSentence never leaves dangling connectors when forced to clip", () => {
  const long = "A helpful editor designed for fast video trimming and clipping and " + "exporting ".repeat(40) + "formats.";
  const clipped = truncateAtSentence(long, 180);
  assert.ok(clipped.length <= 180);
  assert.match(clipped, /[.!?]$/);
  assert.doesNotMatch(clipped, /\b(and|or|with|for|to|of|in)\.$/i);
});

test("buildGroundedNote uses only entry facts and discloses signup/paid without inventing open source", () => {
  const note = buildGroundedNote(plainTool);
  assert.match(note, /Requires sign-up\./);
  assert.doesNotMatch(note, /open source|foss|self-host|no watermark/i);
  assert.match(note, /[.!?]$/);

  const emptyTool: Tool = {
    name: "BareEntry",
    url: "https://bare.example",
    category: "Privacy",
    section: "▷ Password Privacy / 2FA",
    tags: ["paid"],
  };
  const emptyNote = buildGroundedNote(emptyTool);
  assert.match(emptyNote, /Listed under Privacy \(Password Privacy \/ 2FA\)\./);
  assert.match(emptyNote, /Paid tier or pricing noted\./);
  assert.doesNotMatch(emptyNote, /open source/i);
});

test("sanitizeModelNote strips unsupported claims and appends missing signup/paid notes", () => {
  const hallucinated = "PlainMaker is open source and works offline with no watermark. It designs social graphics in the browser.";
  const cleaned = sanitizeModelNote(hallucinated, plainTool);
  assert.doesNotMatch(cleaned, /open source|offline|no watermark/i);
  assert.match(cleaned, /designs social graphics/i);
  assert.match(cleaned, /Requires sign-up\./);
  assert.match(cleaned, /[.!?]$/);

  const fullyBad = "It is open source and requires no sign-up.";
  const fallback = sanitizeModelNote(fullyBad, plainTool);
  assert.doesNotMatch(fallback, /open source|no sign-up/i);
  assert.match(fallback, /Requires sign-up\./);
});

test("sanitizeModelNote allows open source only when tool badges or description state it", () => {
  const ossTool: Tool = {
    name: "OpenTool",
    url: "https://open.example",
    category: "Code",
    section: "▷ API Tools",
    description: "HTTP client",
    tags: ["open source"],
  };
  const cleaned = sanitizeModelNote("OpenTool is an open source HTTP client for testing requests.", ossTool);
  assert.match(cleaned, /open source/i);
});
