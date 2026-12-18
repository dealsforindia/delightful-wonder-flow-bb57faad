import { indexedWebDomain } from "./ai-coverage";
import type { Tool } from "./tools-data";

export function buildIndexedFallback(goal: string, tools: readonly Tool[], score: (query: string, limit: number) => number[]) {
  const tasks = goal.replace(/^build me a roadmap for:\s*/i, "")
    .replace(/^.*?\b(?:step(?:-by-step)? roadmap|roadmap)\s*:\s*/i, "")
    .split(/\s*(?:[;\n]+|,\s*(?:and\s+)?|\b(?:and then|and)\b)\s*/i)
    .map(s => s.replace(/^\s*(?:\d+[.)]\s*|then\s+|next\s+)/i, "").replace(/\.\s*Use indexed tools only\.?$/i, "").trim())
    .filter(s => s.length > 5)
    .slice(0, 6);
  // This fallback grounds tasks the person gave us; it cannot infer an entire workflow.
  if (tasks.length < 2) return { goal, title: "Add the steps you want to cover", totalMinutes: 0, steps: [] };
  const seen = new Set<string>();
  const steps = tasks.flatMap(task => {
    const query = task
      .replace(/\brecord (?:my |your |the )?screen\b/i, "screen recording")
      .replace(/\bremove (?:steady )?background (?:hum|noise)(?: from the recording)?\b/i, "audio noise reduction");
    const i = score(query, 12).find(i => {
      const tool = tools[i];
      return tool && indexedWebDomain(tool.url) && !seen.has(tool.url);
    });
    if (i === undefined) return [];
    const tool = tools[i];
    seen.add(tool.url);
    return [{
      i, name: tool.name, url: tool.url, category: tool.category, section: tool.section,
      description: tool.description ?? "", tags: tool.tags ?? [], domain: indexedWebDomain(tool.url),
      action: task.slice(0, 180),
      output: "Save the result for the next step.",
      why: tool.description || "The indexed tool name or section matches this task.",
    }];
  });
  return { goal, title: "Directory-based workflow", totalMinutes: 0, steps, omitted: tasks.length - steps.length };
}
