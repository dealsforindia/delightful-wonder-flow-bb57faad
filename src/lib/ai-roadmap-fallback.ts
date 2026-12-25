import { indexedWebDomain, stepFitsTool } from "./ai-coverage";
import { ACTION_MAX_CHARS, buildGroundedNote, OUTPUT_MAX_CHARS, truncateAtSentence } from "./ai-notes";
import type { Tool } from "./tools-data";

const COMPOUND_NOUN_JOIN = /^(?:grammar|spell(?:ing)?|ads?|trackers?|files?|folders?|audio|video|photos?|images?|notes?|tasks?|fonts?|icons?|movies?|shows?|tv|manga|comics?|ebooks?|books?|podcasts?|radio)\s+and\s+(?:grammar|spell(?:ing)?|ads?|trackers?|files?|folders?|audio|video|photos?|images?|notes?|tasks?|fonts?|icons?|movies?|shows?|tv|manga|comics?|ebooks?|books?|podcasts?|radio)$/i;

function splitTasks(goal: string): string[] {
  const cleaned = goal
    .replace(/^build me a roadmap for:\s*/i, "")
    .replace(/^.*?\b(?:step(?:-by-step)? roadmap|roadmap)\s*:\s*/i, "")
    .replace(/\.\s*Use indexed tools only\.?$/i, "")
    .trim();

  const coarse = cleaned
    .split(/\s*(?:[;\n]+|,\s*(?:and\s+)?|\band\s+then\b)\s*/i)
    .map((s) => s.replace(/^\s*(?:\d+[.)]\s*|then\s+|next\s+)/i, "").trim())
    .filter((s) => s.length > 5);

  const tasks: string[] = [];
  for (const part of coarse) {
    // Only split on bare " and " when both sides are real multi-word clauses,
    // preserving noun pairs like "check grammar and spelling" or "block ads and trackers".
    const andParts = part.split(/\s+\band\b\s+/i).map((s) => s.trim()).filter(Boolean);
    if (andParts.length === 2 && !COMPOUND_NOUN_JOIN.test(part)) {
      const leftWords = andParts[0].split(/\s+/).length;
      const rightWords = andParts[1].split(/\s+/).length;
      if (leftWords >= 2 && rightWords >= 2 && andParts[0].length > 5 && andParts[1].length > 5) {
        tasks.push(andParts[0], andParts[1]);
        continue;
      }
    }
    tasks.push(part);
  }
  return tasks.slice(0, 6);
}

function normalizeTaskQuery(task: string): string {
  return task
    .replace(/\brecord (?:my |your |the )?screen\b/i, "screen recording")
    .replace(/\bremove (?:steady )?background (?:hum|noise)(?: from the recording)?\b/i, "audio noise reduction")
    .replace(/\bremove (?:the )?(?:image |photo )?background\b/i, "background remover")
    .replace(/\bcreate (?:a )?(?:video )?thumbnail\b/i, "youtube thumbnail design")
    .replace(/\bwrite (?:the )?script\b/i, "writing editor markdown")
    .replace(/\bedit audio tracks?\b/i, "audio editor daw")
    .replace(/\bblock ads and trackers\b/i, "adblock tracker blocker")
    .replace(/\bswitch to a private browser\b/i, "browser privacy")
    .replace(/\bcheck grammar and spelling\b/i, "grammar check")
    .replace(/\bcount words\b/i, "word counter")
    .replace(/\bfind free fonts\b/i, "fonts typography")
    .replace(/\bblock mobile ads\b/i, "android adblocking")
    .replace(/\binstall an foss android app store\b/i, "foss apks android");
}

export function buildIndexedFallback(
  goal: string,
  tools: readonly Tool[],
  score: (query: string, limit: number) => number[],
  options?: { requireStepFit?: boolean },
) {
  const requireStepFit = options?.requireStepFit ?? false;
  const tasks = splitTasks(goal);
  // This fallback grounds tasks the person gave us; it cannot infer an entire workflow.
  if (tasks.length < 2) return { goal, title: "Add the steps you want to cover", totalMinutes: 0, steps: [] };
  const seen = new Set<string>();
  const steps = tasks.flatMap((task) => {
    const query = normalizeTaskQuery(task);
    const ranked = score(query, 16);
    const i = ranked.find((id) => {
      const tool = tools[id];
      if (!tool || !indexedWebDomain(tool.url) || seen.has(tool.url)) return false;
      return !requireStepFit || stepFitsTool(query, tool);
    });
    if (i === undefined) return [];
    const tool = tools[i];
    seen.add(tool.url);
    return [{
      i,
      name: tool.name,
      url: tool.url,
      category: tool.category,
      section: tool.section,
      description: tool.description ?? "",
      tags: tool.tags ?? [],
      domain: indexedWebDomain(tool.url),
      action: truncateAtSentence(task, ACTION_MAX_CHARS),
      output: truncateAtSentence("Save the result for the next step.", OUTPUT_MAX_CHARS),
      why: buildGroundedNote(tool),
    }];
  });
  return { goal, title: "Directory-based workflow", totalMinutes: 0, steps, omitted: tasks.length - steps.length };
}
