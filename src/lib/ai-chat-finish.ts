import type { UIMessageChunk } from "ai";

/** Do not leave a finished tool-only turn blank, or mask a failed/aborted stream. */
export function ensureVisibleChatFinish() {
  let latestTool: "none" | "result" | "failed" = "none";
  let answeredAfterTool = false;
  let failedStream = false;
  return new TransformStream<UIMessageChunk, UIMessageChunk>({
    transform(chunk, controller) {
      if (chunk.type === "tool-output-available" && !chunk.preliminary) {
        latestTool = "result";
        answeredAfterTool = false;
      } else if (chunk.type === "tool-output-error" || chunk.type === "tool-input-error") {
        latestTool = "failed";
        answeredAfterTool = false;
      } else if (chunk.type === "text-delta" && chunk.delta.trim()) {
        answeredAfterTool = true;
      } else if (chunk.type === "abort" || chunk.type === "error") {
        failedStream = true;
      }
      if (chunk.type === "finish" && !failedStream && latestTool !== "none"
        && chunk.finishReason !== "content-filter" && chunk.finishReason !== "error") {
        let text = "";
        if (chunk.finishReason === "length") text = "The explanation was cut short. Any completed results are still above.";
        else if (!answeredAfterTool) text = latestTool === "failed"
          ? "The directory lookup couldn't finish. Try narrowing the request or asking again."
          : "The lookup finished, but I couldn't add an explanation. See the results above, or ask me to narrow them.";
        if (text) {
          const id = crypto.randomUUID();
          controller.enqueue({ type: "text-start", id });
          controller.enqueue({ type: "text-delta", id, delta: text });
          controller.enqueue({ type: "text-end", id });
        }
      }
      controller.enqueue(chunk);
    },
  });
}
