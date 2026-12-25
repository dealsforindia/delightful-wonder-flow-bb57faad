import type { Tool } from "./tools-data";

export const NOTE_MAX_CHARS = 300;
export const ACTION_MAX_CHARS = 280;
export const OUTPUT_MAX_CHARS = 160;

const DANGLING_END = /\s+(?:and|or|but|with|for|to|of|in|on|at|by|from|as|the|a|an|that|which|is|are|was|were|be|can|will|may|might)$/i;
const PLATFORM_LABELS: Readonly<Record<string, string>> = {
  windows: "Windows",
  macos: "macOS",
  linux: "Linux",
  android: "Android",
  ios: "iOS",
};

function cleanSection(section: string): string {
  return section.replace(/^[▷►▸▹•·\s]+/u, "").replace(/\s+/g, " ").trim();
}

function normalizeWhitespace(text: string): string {
  return text.replace(/[\u200B-\u200D\u2060\uFEFF]/g, "").replace(/\s+/g, " ").trim();
}

function ensureSentenceEnd(text: string): string {
  const trimmed = text.replace(/[\s/,:;\-–—]+$/g, "").trim();
  if (!trimmed) return "";
  return /[.!?]["')\]]*$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

/**
 * Truncate text to at most maxChars while ending on a complete sentence boundary.
 * Never cuts mid-word or leaves a dangling connector or ellipsis.
 */
export function truncateAtSentence(raw: string, maxChars = NOTE_MAX_CHARS): string {
  const text = normalizeWhitespace(raw).replace(/(?:\.{3}|…)+$/g, "").trim();
  if (!text) return "";
  if (text.length <= maxChars) return ensureSentenceEnd(text);

  const window = text.slice(0, maxChars);
  // Prefer the last complete sentence ending (. ! ?) inside the window.
  let bestEnd = -1;
  for (let i = window.length - 1; i >= Math.floor(maxChars * 0.35); i--) {
    const ch = window[i];
    if ((ch === "." || ch === "!" || ch === "?") && (i === window.length - 1 || /\s/.test(window[i + 1]))) {
      bestEnd = i + 1;
      break;
    }
  }
  if (bestEnd > 0) return window.slice(0, bestEnd).trim();

  // Otherwise fall back to the last clause boundary or word boundary, closing cleanly.
  const clause = Math.max(window.lastIndexOf("; "), window.lastIndexOf(" — "), window.lastIndexOf(" / "));
  const cutBase = clause >= Math.floor(maxChars * 0.45) ? window.slice(0, clause) : window.slice(0, window.lastIndexOf(" "));
  let clipped = (cutBase || window).replace(/[\s/,:;\-–—]+$/g, "").trim();
  while (DANGLING_END.test(clipped) && clipped.includes(" ")) {
    clipped = clipped.replace(DANGLING_END, "").replace(/[\s/,:;\-–—]+$/g, "").trim();
  }
  return ensureSentenceEnd(clipped);
}

/**
 * Build a factual, full-sentence note strictly from a tool's own directory
 * description, category, section, and badges.
 */
export function buildGroundedNote(tool: Tool, maxChars = NOTE_MAX_CHARS): string {
  const tags = new Set((tool.tags ?? []).map((t) => t.toLowerCase()));
  const rawDesc = normalizeWhitespace(tool.description ?? "");
  const section = cleanSection(tool.section ?? "");
  const parts: string[] = [];

  if (rawDesc) {
    // Turn slash-delimited metadata into readable prose without altering factual content.
    const readable = rawDesc
      .split(/\s+\/\s+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .join(", ");
    parts.push(ensureSentenceEnd(readable));
  }

  if (section) {
    const descLower = rawDesc.toLowerCase();
    if (!descLower || !descLower.includes(section.toLowerCase())) {
      parts.push(`Listed under ${tool.category} (${section}).`);
    } else if (!rawDesc) {
      parts.push(`Listed under ${tool.category}.`);
    }
  } else if (!rawDesc) {
    parts.push(`Listed under ${tool.category}.`);
  }

  const badges: string[] = [];
  if (tags.has("recommended")) badges.push("recommended");
  if (tags.has("open source")) badges.push("open source");
  if (tags.has("self-hostable")) badges.push("self-hostable");
  if (badges.length) {
    const descLower = rawDesc.toLowerCase();
    const unstated = badges.filter((b) => !descLower.includes(b));
    if (unstated.length) parts.push(`Directory badges: ${unstated.join(", ")}.`);
  }

  if (tags.has("signup") && !/\bsign[ -]?up\b|\baccount\b|\blog[ -]?in\b/i.test(rawDesc)) {
    parts.push("Requires sign-up.");
  }
  if (tags.has("paid") && !/\bpaid\b|\bpremium\b|\bsubscription\b|\bfreemium\b|\bprice\b/i.test(rawDesc)) {
    parts.push("Paid tier or pricing noted.");
  }

  const platforms = Object.entries(PLATFORM_LABELS)
    .filter(([key]) => tags.has(key) && !rawDesc.toLowerCase().includes(key))
    .map(([, label]) => label);
  if (platforms.length) {
    parts.push(`Platforms: ${platforms.join(", ")}.`);
  }

  return truncateAtSentence(parts.join(" "), maxChars);
}

const NO_SIGNUP_EVIDENCE = /\b(?:no|without)\s+(?:sign[ -]?up|log[ -]?in|registration|account)(?:\s+(?:required|needed))?\b/i;
const NO_WATERMARK_EVIDENCE = /\b(?:no\s+watermarks?|watermark[- ]free|without\s+(?:a\s+)?watermarks?)\b/i;
const OFFLINE_EVIDENCE = /\b(?:offline|runs?\s+locally|local[- ]only|client[- ]side|desktop)\b/i;

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Strip unsupported claims from an AI-written note and ensure it ends cleanly
 * on a full sentence with any signup/paid requirement disclosed.
 */
export function sanitizeModelNote(rawWhy: string, tool: Tool, maxChars = NOTE_MAX_CHARS): string {
  const cleaned = normalizeWhitespace(rawWhy ?? "");
  if (!cleaned) return buildGroundedNote(tool, maxChars);

  const tags = new Set((tool.tags ?? []).map((t) => t.toLowerCase()));
  const desc = (tool.description ?? "").toLowerCase();

  const allowsOpenSource = tags.has("open source") || /\b(?:open[- ]source|foss)\b/i.test(desc);
  const allowsSelfHost = tags.has("self-hostable") || /\bself[- ]host/i.test(desc);
  const allowsNoSignup = !tags.has("signup") && NO_SIGNUP_EVIDENCE.test(desc);
  const allowsNoWatermark = NO_WATERMARK_EVIDENCE.test(desc);
  const allowsOffline = OFFLINE_EVIDENCE.test(desc);
  const hasPaid = tags.has("paid");
  const hasSignup = tags.has("signup");

  const kept = splitSentences(cleaned).filter((sentence) => {
    if (!allowsOpenSource && /\b(?:open[- ]source|foss)\b/i.test(sentence)) return false;
    if (!allowsSelfHost && /\bself[- ]host(?:able|ed|ing)?\b/i.test(sentence)) return false;
    if (!allowsNoSignup && /\b(?:no|without)\s+(?:sign[ -]?up|log[ -]?in|account|registration)\b/i.test(sentence)) return false;
    if (!allowsNoWatermark && /\b(?:no\s+watermarks?|watermark[- ]free|without\s+(?:a\s+)?watermarks?)\b/i.test(sentence)) return false;
    if (!allowsOffline && /\b(?:works?\s+offline|runs?\s+locally|no\s+uploads?|client[- ]side)\b/i.test(sentence)) return false;
    if (hasPaid && /\b(?:completely\s+free|100%\s+free|free\s+forever|unlimited\s+free)\b/i.test(sentence)) return false;
    return true;
  });

  if (!kept.length) return buildGroundedNote(tool, maxChars);

  let merged = kept.join(" ");
  if (hasSignup && !/\bsign[ -]?up\b|\baccount\b|\blog[ -]?in\b/i.test(merged)) {
    merged = `${ensureSentenceEnd(merged)} Requires sign-up.`;
  }
  if (hasPaid && !/\bpaid\b|\bpremium\b|\bsubscription\b|\bfreemium\b|\bpricing\b/i.test(merged)) {
    merged = `${ensureSentenceEnd(merged)} Paid tier or pricing noted.`;
  }
  return truncateAtSentence(merged, maxChars);
}
