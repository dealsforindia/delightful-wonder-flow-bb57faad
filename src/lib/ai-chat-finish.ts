import type { UIMessageChunk } from "ai";

/** Do not leave a finished turn blank (with or without tools), or mask a failed/aborted stream. */
export function ensureVisibleChatFinish() {
  let latestTool: "none" | "result" | "failed" = "none";
  let answeredAfterTool = false;
  let hasVisibleText = false;
  let sawFinish = false;
  let failedStream = false;

  const emitText = (controller: TransformStreamDefaultController<UIMessageChunk>, text: string) => {
    const id = crypto.randomUUID();
    controller.enqueue({ type: "text-start", id });
    controller.enqueue({ type: "text-delta", id, delta: text });
    controller.enqueue({ type: "text-end", id });
  };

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
        hasVisibleText = true;
      } else if (chunk.type === "abort" || chunk.type === "error") {
        failedStream = true;
      }

      if (chunk.type === "finish") {
        sawFinish = true;
        if (!failedStream) {
          let text = "";
          if (chunk.finishReason === "length") {
            text = "The explanation was cut short. Any completed results are still above; use Retry if you need the full reply.";
          } else if (chunk.finishReason === "content-filter" || chunk.finishReason === "error") {
            if (!answeredAfterTool && !hasVisibleText) {
              text = "The reply could not be finished. Try rephrasing your request or click Retry.";
            }
          } else if (latestTool !== "none" && !answeredAfterTool) {
            text = latestTool === "failed"
              ? "The directory lookup couldn't finish. Try narrowing the request or click Retry."
              : "The lookup finished, but I couldn't add an explanation. See the results above, or ask me to narrow them.";
          } else if (latestTool === "none" && !hasVisibleText) {
            text = "I couldn't finish a reply for that request. Try rephrasing it or click Retry.";
          }
          if (text) emitText(controller, text);
        }
      }
      controller.enqueue(chunk);
    },
    flush(controller) {
      if (!sawFinish && !failedStream) {
        const message = latestTool === "result"
          ? "The reply ended early. Any completed results are still above; click Retry to try again."
          : "The reply ended early before finishing. Click Retry to try again.";
        emitText(controller, message);
        controller.enqueue({ type: "finish", finishReason: "error" });
      }
    },
  });
}
