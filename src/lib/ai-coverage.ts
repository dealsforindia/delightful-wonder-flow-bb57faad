import type { Tool } from "./tools-data";

const stop = new Set("the and for with from that this want need make get got how can are was were will would should could have has had not but all any some what when where which who why out about into over use using used like just also than then them they you your yours our ours their theirs its best good free tool tools site sites website app apps way ways something anything everything stuff things thing really very much many more most find looking show give please recommend take onto goal task step begin plan start create turn automatic automatically auto able to a an do it of me my".split(" "));
const broad = new Set("video audio image file document editor generate convert player manager download online edit create maker search".split(" "));
const groups = [
  ["caption", "subtitle", "closed caption", "caption generation", "subtitle generation"],
  ["transcribe", "transcription", "speech to text"], ["narration", "voiceover", "voice over", "text to speech", "tts"],
  ["remove background", "background removal", "background remover"], ["compress", "compression", "compressor"],
  ["convert", "conversion", "converter", "transcode"], ["image", "picture", "photo"], ["trim", "trimming", "cut"],
  ["edit", "editor", "editing"], ["generate", "generation", "generator"], ["proofread", "proofreading", "grammar checker"],
  ["ocr", "optical character recognition", "extract text"], ["csv", "comma separated values"],
  ["screen record", "screen recording", "screen recorder", "screen capture"], ["open source", "foss"],
  ["noise removal", "remove noise", "noise reduction", "denoise"],
];
const root = (s: string) => s.length > 5 && s.endsWith("ies") ? s.slice(0, -3) + "y" : s.length > 4 && s.endsWith("s") && !/(ss|us|is|ics)$/.test(s) ? s.slice(0, -1) : s;
const tokenize = (s: string) => (s.normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).map(root);
const aliases = new Map(groups.flatMap(group => {
  const normalized = group.map(s => tokenize(s).join(" "));
  return normalized.map(term => [term, normalized] as const);
}));
const constraints = /\b(?:no|without)\s+(?:sign[ -]?up|log[ -]?in|registration|watermarks?|uploads?|payments?)\b/gi;
export function queryConcepts(query: string) {
  const words = tokenize(query.replace(constraints, " "));
  const found = new Map<string, string[]>();
  for (let i = 0; i < words.length && found.size < 20;) {
    let term = words[i];
    for (let n = Math.min(3, words.length - i); n > 1; n--) {
      const phrase = words.slice(i, i + n).join(" ");
      if (aliases.has(phrase)) { term = phrase; break; }
    }
    i += term.split(" ").length;
    if (term.length < 2 || stop.has(term) || /^\d+$/.test(term)) continue;
    const alternatives = aliases.get(term) ?? [term];
    found.set(alternatives[0], alternatives);
  }
  return Array.from(found, ([key, matches]) => ({ key, matches }));
}

function terms(s: string) {
  const tokens = tokenize(s);
  const set = new Set(tokens);
  for (let i = 0; i < tokens.length; i++) {
    for (let n = 2; n <= 3 && i + n <= tokens.length; n++) {
      const phrase = tokens.slice(i, i + n).join(" ");
      if (aliases.has(phrase)) set.add(phrase);
    }
  }
  return set;
}

export function indexedWebDomain(value: string): string | null {
  try {
    const u = new URL(value);
    return (u.protocol === "http:" || u.protocol === "https:") && !u.username && !u.password ? u.hostname || null : null;
  } catch { return null; }
}

export function indexSearchTools(tools: readonly Tool[]) {
  return tools.map(t => ({
    name: terms(t.name), desc: terms(t.description ?? ""), section: terms(t.section), category: t.category.toLowerCase(),
    domain: indexedWebDomain(t.url), tags: t.tags ?? [], description: (t.description ?? "").toLowerCase(), companion: (t.tags ?? []).includes("companion"),
  }));
}

export function coverageRank(index: ReturnType<typeof indexSearchTools>, query: string, limit: number, categoryHints = new Set<string>()) {
  const wanted = queryConcepts(query);
  if (!wanted.length || limit < 1) return [];
  const specific = wanted.filter(c => !broad.has(c.key)).length;
  const need = wanted.length <= 2 ? wanted.length : Math.ceil(wanted.length * .62);
  const needSpecific = specific <= 2 ? specific : Math.ceil(specific * .65);
  const scored: Array<{ i: number; s: number }> = [];
  const explicitScopes = new Set(wanted.filter(c => ["audio", "video", "image"].includes(c.key)).map(c => c.key));
  const noSignup = /\b(?:no|without)\s+(?:sign[ -]?up|log[ -]?in|registration)\b/i.test(query);
  const noWatermark = /\b(?:no|without)\s+watermarks?\b/i.test(query);
  const noUploads = /\b(?:no|without)\s+uploads?\b/i.test(query);
  for (let i = 0; i < index.length; i++) {
    const t = index[i];
    if (!t.domain || t.companion || (noSignup && (t.tags.includes("signup") ||
      !/\b(?:no (?:sign[ -]?up|log[ -]?in|registration)|without (?:an account|registration)|no account (?:needed|required))\b/.test(t.description)))) continue;
    if (noWatermark && !/\b(?:no watermarks?|watermark[- ]free|without (?:a )?watermarks?)\b/.test(t.description)) continue;
    if (noUploads && !/\b(?:no uploads?|without upload(?:s|ing)?|runs? locally|works? offline|client[- ]side)\b/.test(t.description)) continue;
    let hits = 0, anchors = 0, evidence = 0, score = 0;
    for (const { key, matches } of wanted) {
      const name = matches.some(x => t.name.has(x));
      const desc = matches.some(x => t.desc.has(x));
      const section = matches.some(x => t.section.has(x));
      const badge = key === "open source" && t.tags.includes("open source");
      const category = broad.has(key) && matches.includes(t.category);
      if (!name && !desc && !section && !category && !badge) continue;
      hits++;
      const anchor = !broad.has(key);
      if (anchor) anchors++;
      if ((anchor || !specific) && (name || desc || badge || (section && key.includes(" ") && t.desc.size >= 3))) evidence++;
      score += name ? 7 : desc || badge ? 5 : 1;
    }
    if (hits >= need && anchors >= needSpecific && evidence) {
      scored.push({ i, s: score + 10 * hits / wanted.length + (categoryHints.has(t.category) ? 1 : 0)
        + (explicitScopes.has(t.category) ? 4 : 0) + (t.tags.includes("recommended") ? 1 : 0) });
    }
  }
  return scored.sort((a, b) => b.s - a.s || a.i - b.i).slice(0, limit);
}
