import { test } from "node:test";
import assert from "node:assert/strict";
import type { UIMessageChunk } from "ai";
import { ensureVisibleChatFinish } from "./ai-chat-finish";

async function simulate(input: UIMessageChunk[]) {
  const emitter = new ReadableStream<UIMessageChunk>({ start(c) { for (const v of input) c.enqueue(v); c.close(); } });
  const stream = emitter.pipeThrough(ensureVisibleChatFinish());
  const reader = stream.getReader();
  const output: UIMessageChunk[] = [];
  for (;;) {
    const result = await reader.read();
    if (result.done) return output;
    output.push(result.value);
  }
}
const result = { type: "tool-output-available", toolCallId: "lookup", output: { results: [] } } as const;
const finish = { type: "finish", finishReason: "stop" } as const;
const deltas = (output: UIMessageChunk[]) => output.flatMap(v => v.type === "text-delta" ? [v.delta] : []);
test("tool-only completion sends a visible explanation and retains the tool part", async () => {
  const out = await simulate([result, finish]);
  assert.deepEqual(out[0], result);
  assert.ok(deltas(out).join("").includes("lookup finished"));
  assert.deepEqual(out.at(-1), finish);
});
test("does not duplicate a real answer or mask an aborted stream", async () => {
  assert.deepEqual(deltas(await simulate([result, { type: "text-delta", id: "a", delta: "No indexed matches." }, finish])), ["No indexed matches."]);
  assert.deepEqual(deltas(await simulate([result, { type: "abort" }, finish])), []);
});
test("retains completed results and flags a length-limited explanation", async () => {
  assert.ok(deltas(await simulate([result, { ...finish, finishReason: "length" }])).join("").includes("cut short"));
});
test("no-tool empty finish sends a visible Retry message instead of silence", async () => {
  const out = await simulate([finish]);
  assert.match(deltas(out).join(""), /Retry/);
  assert.deepEqual(out.at(-1), finish);
});
test("unexpected stream close without finish emits an early-end Retry notice", async () => {
  const out = await simulate([result]);
  assert.match(deltas(out).join(""), /ended early.*Retry/i);
  assert.deepEqual(out.at(-1), { type: "finish", finishReason: "error" });
});
test("content-filter empty finish sends a visible message instead of silence", async () => {
  const out = await simulate([{ type: "finish", finishReason: "content-filter" }]);
  assert.match(deltas(out).join(""), /Retry/);
});
