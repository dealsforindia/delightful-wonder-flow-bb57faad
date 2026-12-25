import type { Tool } from "./tools-data";

const stopWords = "the and for with from that this want need make get got how can are was were will would should could have has had not but all any some what when where which who why out about into over use using used like just also than then them they you your yours our ours their theirs its best good free tool tools site sites website app apps way ways something anything everything stuff things thing really very much many more most find looking show give please recommend take onto goal task step begin plan start create turn automatic automatically auto able to a an do it of me my online slow old small large big huge tiny friend natural blurry mistake easy simple quick fast new own computer laptop check without".split(" ");
const broadWords = "video audio image file document editor generate convert player manager download edit maker search game learn".split(" ");
/** Everyday verbs that say little about which tool is needed. */
const weakWords = "watch read play listen add see view open run try help put send".split(" ");
const groups = [
  ["caption", "subtitle", "closed caption", "caption generation", "subtitle generation"],
  ["transcribe", "transcription", "speech to text"], ["text to speech", "narration", "voiceover", "voice over", "tts"],
  ["remove background", "background removal", "background remover"], ["compress", "compression", "compressor"],
  ["convert", "conversion", "converter", "transcode"], ["image", "picture", "photo"], ["trim", "trimming", "cut"],
  ["edit", "editor", "editing"], ["generate", "generation", "generator"], ["grammar", "proofread", "proofreading", "grammar checker", "grammar check"],
  ["ocr", "optical character recognition", "extract text"], ["csv", "comma separated values"],
  ["screen record", "screen recording", "screen recorder", "screen capture"], ["open source", "foss"],
  ["noise removal", "remove noise", "noise reduction", "denoise", "noise suppression", "noise cancellation"],
  ["upscale", "upscaler", "enhance", "restore"], ["adblock", "ad block", "adblocker", "ad blocker", "block ad"],
  ["file transfer", "file sharing", "send file", "share file", "transfer file"], ["game", "gaming"],
  ["job", "career", "employment"], ["resume", "cv"], ["course", "mooc", "lecture"], ["ebook", "book"],
  ["nintendo", "nes", "snes", "n64", "gamecube", "wii"], ["beat", "drum machine", "beat maker", "daw", "sequencer"],
  ["optimize", "optimization", "debloat", "tweak"], ["phone", "mobile", "android", "ios"], ["host", "hosting"],
  ["word", "docx"], ["money", "income", "earn", "freelance", "side hustle"],
];
/** Everyday phrasings mapped onto the words the directory uses. */
const rewrites: Array<[RegExp, string]> = [
  [/\b(?:something|anything|stuff|things?|tools?|sites?) for work\b|\b(?:find|get|need|want)(?: a| some)? work\b/gi, " job "],
  [/\btext (?:in)?to (?:an? )?(?:\w+ )?(?:voice|speech|audio)\b/gi, " text to speech "],
  [/\bspeed(?:ing)? up\b|\bmake (?:my |it |the )?(?:\w+ )?faster\b/gi, " optimize "],
  [/\b(?:remov\w+|clean\w*|reduc\w+|get rid of) (?:the )?(?:steady )?background (?:noise|hum|hiss)\b|\bbackground (?:noise|hum|hiss)\b/gi, " noise removal "],
  [/\bblock(?:ing|s)? (?:\w+ )?ads\b/gi, " adblock "],
  [/\bsend(?:ing)? (?:an? )?(?:\w+ )?files?\b/gi, " file transfer "],
  [/\b(?:pc|computer|laptop)\b(?=.*\b(?:nintendo|emulat|games?)\b)/gi, " windows "],
];
const root = (word: string) => {
  let s = word;
  if (s.length > 5 && s.endsWith("ies")) s = s.slice(0, -3) + "y";
  else if (s.length > 4 && s.endsWith("s") && !/(ss|us|is|ics)$/.test(s)) s = s.slice(0, -1);
  if (s.length > 5) {
    s = s.replace(/ization$/, "ize");
    const stripped = s.match(/^(.{4,}?)(?:ing|ion|er|or|ed|al)$/)?.[1];
    if (stripped) s = stripped.replace(/([bdgmnprt])\1$/, "$1");
  }
  return s.length > 4 && s.endsWith("e") ? s.slice(0, -1) : s;
};
const tokenize = (s: string) => (s.normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).map(root);
const stop = new Set(stopWords.map(root));
const broad = new Set(broadWords.map(root));
const weak = new Set(weakWords.map(root));
const aliases = new Map(groups.flatMap(group => {
  const normalized = group.map(s => tokenize(s).join(" "));
  return normalized.map(term => [term, normalized] as const);
}));
const constraints = /\b(?:no|without)\s+(?:sign[ -]?up|log[ -]?in|registration|watermarks?|uploads?|payments?)\b/gi;
export function queryConcepts(query: string) {
  const words = tokenize(rewrites.reduce((text, [from, to]) => text.replace(from, to), query.replace(constraints, " ")));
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

/** Remove "no signup / without watermark" style requirements, to search again without them. */
export const stripConstraints = (query: string) => query.replace(constraints, " ").replace(/\s+/g, " ").trim();
export const hasConstraints = (query: string) => stripConstraints(query) !== query.replace(/\s+/g, " ").trim();

/**
 * Rank tools by how much of the request they cover. A section heading is evidence of what a
 * tool does, the same as its name or description; rare words weigh more than common ones.
 */
export function coverageRank(index: ReturnType<typeof indexSearchTools>, query: string, limit: number, categoryHints = new Set<string>()) {
  const wanted = queryConcepts(query);
  if (!wanted.length || limit < 1) return [];
  const specific = wanted.filter(c => !broad.has(c.key) && !weak.has(c.key)).length;
  const explicitScopes = new Set(wanted.filter(c => ["audio", "video", "imag"].includes(c.key)).map(c => c.key === "imag" ? "image" : c.key));
  const noSignup = /\b(?:no|without)\s+(?:sign[ -]?up|log[ -]?in|registration)\b/i.test(query);
  const noWatermark = /\b(?:no|without)\s+watermarks?\b/i.test(query);
  const noUploads = /\b(?:no|without)\s+uploads?\b/i.test(query);
  const df = wanted.map(() => 0);
  const rows: Array<{ i: number; fields: number[] }> = [];
  for (let i = 0; i < index.length; i++) {
    const t = index[i];
    if (!t || !t.domain || t.companion || (noSignup && (t.tags.includes("signup") ||
      !/\b(?:no (?:sign[ -]?up|log[ -]?in|registration)|without (?:an account|registration)|no account (?:needed|required))\b/.test(t.description)))) continue;
    if (noWatermark && !/\b(?:no watermarks?|watermark[- ]free|without (?:a )?watermarks?)\b/.test(t.description)) continue;
    if (noUploads && !/\b(?:no uploads?|without upload(?:s|ing)?|runs? locally|works? offline|client[- ]side)\b/.test(t.description)) continue;
    // Per concept: 4 name, 3 section, 2 description or badge, 1 category only, 0 none.
    let any = false;
    const fields = wanted.map(({ key, matches }, n) => {
      const field = matches.some(x => t.name.has(x)) ? 4 : matches.some(x => t.section.has(x)) ? 3
        : matches.some(x => t.desc.has(x)) || (key === "open source" && t.tags.includes("open source")) ? 2
        : broad.has(key) && matches.includes(root(t.category)) ? 1 : 0;
      if (field) { any = true; df[n] = (df[n] ?? 0) + 1; }
      return field;
    });
    if (any) rows.push({ i, fields });
  }
  const weights = wanted.map(({ key }, n) => {
    const count = df[n] ?? 0;
    const rarity = count ? Math.min(4, Math.max(1, Math.log(index.length / count))) : 3;
    return rarity * (weak.has(key) ? .3 : broad.has(key) ? .5 : 1);
  });
  const total = weights.reduce((a, b) => a + b, 0);
  const factor = [0, .3, .8, .85, 1];
  const scored: Array<{ i: number; s: number; cover: number }> = [];
  for (const { i, fields } of rows) {
    const t = index[i];
    if (!t) continue;
    let matched = 0, score = 0, anchors = 0;
    const broadIn = [0, 0, 0, 0, 0];
    fields.forEach((field, n) => {
      const key = wanted[n]?.key ?? "";
      const weight = weights[n] ?? 0;
      if (!field) return;
      matched += weight;
      score += weight * (factor[field] ?? 0);
      if (field < 2) return;
      if (broad.has(key)) broadIn[field] = (broadIn[field] ?? 0) + 1;
      else if (!weak.has(key)) anchors++;
    });
    // Two general words together ("video" + "edit") name a capability; one alone does not.
    const paired = broadIn.some(n => n >= 2);
    const evidence = anchors > 0 || paired || (!specific && broadIn.some(n => n > 0));
    if (!evidence) continue;
    const cover = matched / total;
    scored.push({ i, cover, s: score / total * 10 + (categoryHints.has(t.category) ? .3 : 0)
      + (explicitScopes.has(t.category) ? .6 : 0) + (t.tags.includes("recommended") ? .5 : 0) + (t.description ? .2 : 0) });
  }
  const best = scored.reduce((max, x) => Math.max(max, x.cover), 0);
  const floor = Math.max(.34, best * .6);
  return scored.filter(x => x.cover >= floor).sort((a, b) => b.s - a.s || a.i - b.i).slice(0, limit);
}
