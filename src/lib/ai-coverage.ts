import type { Tool } from "./tools-data";

const stop = new Set(
  (
    "the and for with from that this want need make get got how can are was were will would should could have has had not but all any some what when where which who why out about into over use using used like just also than then them they you your yours our ours their theirs its best good free tool tools site sites website app apps way ways something anything everything stuff things thing really very much many more most find looking show give please recommend take onto goal task step begin plan start create turn automatic automatically auto able to a an do it of me my " +
    "on in at by as or if is be up no so we he me us ok " +
    "online play plays manage managing read reading phone pc device devices finished first prepare prep build pick choose check help run set put add fix try keep stay protect safely friend friends daily natural sounding steady blurry quality size sensitive before uploading while across mistake mistakes product personal organize browse tailor install apply work working new simple easy fast better right real via per ever well high low"
  ).split(" "),
);

const broad = new Set(
  "video audio image file document editor generate convert player manager download downloaders edit create maker builder search app photo picture music game stream streaming viewer reader guide resource list software program platform web youtube".split(" "),
);

const groups = [
  // Video
  ["caption", "subtitle", "closed caption", "caption generation", "subtitle generation", "srt", "auto subtitle", "automatic subtitle"],
  ["screen record", "screen recording", "screen recorder", "screen capture"],
  ["video edit", "video editor", "video editing"],
  ["trim", "trimming", "cut"],
  ["compress", "compression", "compressor", "shrink"],
  ["convert", "conversion", "converter", "transcode", "encode", "encoding", "ffmpeg", "handbrake"],
  ["mkv", "mp4", "video format", "video converter"],
  ["thumbnail", "youtube thumbnail", "video thumbnail"],
  // Audio
  ["transcribe", "transcription", "speech to text", "whisper"],
  ["narration", "voiceover", "voice over", "text to speech", "tts", "read aloud", "speech synthesis"],
  ["noise removal", "remove noise", "noise reduction", "denoise", "background noise", "vocal isolation", "stem splitter"],
  ["daw", "audio editor", "audio editing", "multitrack", "music production", "beat maker", "mix audio", "audio mastering", "master song", "music mixing"],
  ["podcast", "podcasting", "podcast editor", "podcast editing"],
  // Images
  ["remove background", "background removal", "background remover", "cutout", "transparent background"],
  ["upscale", "upscaler", "upscaling", "enlarge", "super resolution", "image enhancer", "photo enhancer", "restore"],
  ["image", "picture", "photo"],
  ["logo", "logo maker", "graphic design", "brand design", "design app", "vector"],
  ["icon", "icons", "svg icon", "vector icon"],
  ["font", "fonts", "typeface", "typography"],
  // Writing
  ["proofread", "proofreading", "grammar checker", "grammar check", "grammar", "spell check", "spelling"],
  ["ocr", "optical character recognition", "extract text", "scanned pdf"],
  ["markdown", "note taking", "note", "notes", "knowledge base", "pkm", "second brain"],
  ["word count", "word counter", "character count", "readability"],
  ["writing", "write", "draft", "essay", "blog"],
  // Jobs / Career
  ["resume", "cv", "curriculum vitae", "resume builder", "cv builder"],
  ["job", "job search", "job board", "career", "hiring", "employment", "vacancy"],
  ["remote job", "remote work", "work from home"],
  ["interview", "interview prep", "interview practice", "mock interview"],
  ["portfolio", "personal site", "personal website"],
  // Study / Learning
  ["flashcard", "spaced repetition", "anki"],
  ["course", "online course", "mooc", "lecture", "tutorial"],
  ["study", "exam", "exam prep", "revision", "quiz", "college"],
  ["academic paper", "research paper", "scholar", "scientific paper", "arxiv", "journal", "academic"],
  ["textbook", "educational book", "ebook"],
  ["citation", "bibliography", "reference manager", "zotero"],
  ["data science", "machine learning", "ai ml", "python"],
  // Coding
  ["code editor", "ide", "programming editor", "vscode", "vscodium", "neovim"],
  ["terminal", "terminal emulator", "shell", "command line", "cli"],
  ["web development", "web dev", "frontend", "fullstack"],
  ["hosting", "static hosting", "static page hosting", "static website", "dynamic page hosting", "deploy", "deployment", "paas", "serverless"],
  ["api", "rest api", "http client", "api testing", "api tool"],
  ["json", "json formatter", "json viewer", "json validator"],
  ["database", "sql", "postgres", "sqlite", "db"],
  // Privacy
  ["password manager", "password managers", "password vault", "passkey", "bitwarden", "keepass", "lesspass"],
  ["2fa", "two factor", "totp", "authenticator", "mfa"],
  ["email alias", "alias", "temp mail", "masked email", "anonymous email", "email privacy", "disposable email"],
  ["adblock", "ad blocker", "ad blocking", "block ad", "tracker blocker", "dns adblocking", "tracking"],
  ["private browser", "privacy browser", "browser privacy", "fingerprinting"],
  ["encrypt", "encryption", "file encryption", "encrypted", "veracrypt", "cryptomator"],
  ["data breach", "breach monitoring", "leaked password", "have i been pwned"],
  // Phone
  ["android", "apk"],
  ["foss apk", "f-droid", "fdroid", "foss app store", "google play alternative", "degoogle"],
  ["ios", "iphone", "ipad"],
  ["sideload", "sideloading", "ipa", "altstore", "sidestore", "jailbreak"],
  ["android automation", "phone automation", "android automate", "macrodroid", "tasker"],
  // Gaming
  ["emulator", "emulation", "retro emulator", "console emulator", "retro"],
  ["rom", "roms", "rom site"],
  ["minecraft mod", "minecraft mods", "modpack", "minecraft fabric", "minecraft forge", "modrinth", "curseforge"],
  ["minecraft launcher", "game launcher", "launcher"],
  ["party game", "multiplayer", "browser game", "trivia", "co op"],
  // General
  ["cloud storage", "file sync", "file backup", "backup", "cloud backup", "sync"],
  ["pdf", "pdf tool", "pdf reader", "pdf editor", "pdf toolkit", "pdf search"],
  ["edit", "editor", "editing"],
  ["generate", "generation", "generator"],
  ["csv", "comma separated values"],
  ["open source", "foss"],
];

const KEEP_TRAILING_S = /(ss|us|is|ias|ics|ios|macos|bios|news|plus|lens|bus|gas|dns|rss|fps|vps|css|tls|aes|sms|tts|aws)$/i;
const root = (s: string) => {
  if (s.length > 5 && s.endsWith("ies")) return s.slice(0, -3) + "y";
  if (s.length > 3 && s.endsWith("s") && !KEEP_TRAILING_S.test(s)) return s.slice(0, -1);
  return s;
};

/** Rewrite common natural-language verb/object phrases into canonical concept strings. */
function normalizePhrases(s: string): string {
  return s
    .replace(/\b(?:find|need|want|looking for)(?: me)?\s+(?:something|anything|sites?|tools?)\s+for\s+work\b/gi, "job search")
    .replace(/\brecord\s+(?:my|your|the|a)?\s*screen\b/gi, "screen record")
    .replace(/\bterminal\s+emulators?\b/gi, "terminal shell")
    .replace(/\bremove\s+(?:the\s+|a\s+|my\s+|any\s+|steady\s+)?background\s+(?:noise|hum|hiss|sound)\b/gi, "noise removal")
    .replace(/\bremove\s+(?:the\s+|a\s+|my\s+|image\s+|photo\s+|product\s+)?background\b/gi, "remove background")
    .replace(/\bpodcast\s+record(?:ing|s)?\b/gi, "podcast audio")
    .replace(/\bextract\s+(?:all\s+|the\s+)?text(?:\s+from\s+(?:a\s+|the\s+)?scanned\s+pdfs?)?\b/gi, "ocr")
    .replace(/\bscanned\s+pdfs?\b/gi, "ocr")
    .replace(/\bwith\s+ocr\b/gi, "ocr")
    .replace(/\bblock\s+(?:online\s+|mobile\s+|web\s+)?ads?\b/gi, "adblock")
    .replace(/\bstop\s+tracking\b/gi, "tracker blocker")
    .replace(/\bopen[- ]source\s+android\b/gi, "foss apk android")
    .replace(/\bwithout\s+google\s+play\b/gi, "foss apk android")
    .replace(/\btext\s+to\s+(?:natural\s+(?:sounding\s+)?)?(?:voiceover|voice\s*over|speech|narration)\b/gi, "text to speech narration")
    .replace(/\b(?:auto|automatic|automatically)\s+(?:add\s+)?(subtitles?|captions?)\b/gi, "caption generation")
    .replace(/\badd\s+(?:auto|automatic)\s+(subtitles?|captions?)\b/gi, "caption generation")
    .replace(/\bvideo\s+clips?\b/gi, "video editing")
    .replace(/\b(?:youtube\s+)?vlog\b/gi, "video editing")
    .replace(/\b(?:static\s+)?website\s+host(?:ing)?\b|\bhost\s+(?:a\s+)?(?:static\s+)?website\b/gi, "static page hosting")
    .replace(/\bdeploy\s+(?:a\s+)?(?:rest\s+|backend\s+)?api\b/gi, "dynamic page hosting api")
    .replace(/\btest\s+apis?\b|\bsend\s+http\s+api\s+requests?\b/gi, "api testing")
    .replace(/\bformat\s+json\b|\binspect\s+json\b/gi, "json formatter")
    .replace(/\bprivate\s+browser\b/gi, "browser privacy")
    .replace(/\bdata\s+breach(?:es)?\b/gi, "data breach")
    .replace(/\bparty\s+games?\b/gi, "party game")
    .replace(/\bretro\s+console\s+games?\b|\bretro\s+games?\b/gi, "retro emulator")
    .replace(/\bautomate\s+(?:daily\s+)?tasks?\s+on\s+(?:my\s+)?android(?:\s+phone)?\b/gi, "android automation")
    .replace(/\bpassword\s+managers?\b/gi, "password manager")
    .replace(/\bemail\s+alias(?:es)?\b/gi, "email alias")
    .replace(/\bresearch\s+papers?\b/gi, "research paper")
    .replace(/\bacademic\s+papers?\b/gi, "academic paper")
    .replace(/\bresume\s+cv\b|\bcv\s+resume\b/gi, "resume")
    .replace(/\bfirst\s+job\s+interview\b/gi, "job interview")
    .replace(/\bremote\s+jobs?\b/gi, "remote job")
    .replace(/\bminecraft\s+mods?\b/gi, "minecraft mod")
    .replace(/\bminecraft\s+launchers?\b/gi, "minecraft launcher")
    .replace(/\b(?:upscale|enlarge)\s+(?:low\s+resolution\s+|blurry\s+)?(?:photos?|images?)\b/gi, "upscale image")
    .replace(/\b(?:mix|master)\s+(?:audio\s+|a\s+|the\s+)?(?:tracks?|songs?)\b/gi, "audio editor daw")
    .replace(/\bedit\s+audio\s+tracks?\b/gi, "audio editor daw")
    .replace(/\bwrite\s+(?:the\s+)?script\b/gi, "writing text editor")
    .replace(/\b(?:check|fix)\s+grammar\b/gi, "grammar check")
    .replace(/\bcheck\s+(?:my\s+)?spelling\b/gi, "spelling grammar")
    .replace(/\bword\s+count(?:er|s)?\b|\bcount\s+words?\b/gi, "word count")
    .replace(/\bfree\s+(?:online\s+)?courses?\b/gi, "course")
    .replace(/\bmanage\s+files?\s+on\s+(?:an?\s+)?iphone\b|\bbrowse\s+ios\s+files?\b/gi, "ios file manager")
    .replace(/\bsideload\s+(?:ipa\s+)?apps?\s+on\s+(?:an?\s+)?(?:iphone|ios|ipad)\b/gi, "ios sideloading")
    .replace(/\bcompress\s+video\b/gi, "video compression")
    .replace(/\bconvert\s+video\b/gi, "video converter")
    .replace(/\btwo[- ]factor\b/gi, "2fa");
}

const tokenize = (s: string) =>
  (s.normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).map(root);

const aliases = new Map(
  groups.flatMap((group) => {
    const normalized = Array.from(new Set(group.map((s) => tokenize(s).join(" "))));
    return normalized.map((term) => [term, normalized] as const);
  }),
);

const constraints = /\b(?:no|without)\s+(?:sign[ -]?up|log[ -]?in|registration|watermarks?|uploads?|payments?)\b/gi;
const EXPLICIT_SCOPES = new Set([
  "audio", "video", "image", "gaming", "mobile", "privacy", "writing", "code", "learning", "reading", "files", "misc",
]);
const SCOPE_TO_CATEGORY: Readonly<Record<string, string>> = {
  audio: "audio",
  video: "video",
  image: "image",
  photo: "image",
  picture: "image",
  music: "audio",
  game: "gaming",
  gaming: "gaming",
  android: "mobile",
  ios: "mobile",
  iphone: "mobile",
  mobile: "mobile",
  phone: "mobile",
  privacy: "privacy",
  writing: "writing",
  write: "writing",
  essay: "writing",
  draft: "writing",
  code: "code",
  coding: "code",
  study: "learning",
  course: "learning",
  resume: "misc",
  job: "misc",
  career: "misc",
  pdf: "files",
};
const TORRENT_WORDS = /\b(?:torrent|torrents|torrenting|magnet|seed|seeding|tracker|radarr|sonarr|lidarr|sickgear|medusa|usenet|piracy|debrid)\b/i;

export function queryConcepts(query: string) {
  const normalized = normalizePhrases(query.replace(constraints, " "));
  const words = tokenize(normalized);
  const found = new Map<string, string[]>();
  for (let i = 0; i < words.length && found.size < 24;) {
    let term = words[i];
    for (let n = Math.min(3, words.length - i); n > 1; n--) {
      const phrase = words.slice(i, i + n).join(" ");
      if (aliases.has(phrase)) {
        term = phrase;
        break;
      }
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
  } catch {
    return null;
  }
}

export function indexSearchTools(tools: readonly Tool[]) {
  return tools.map((t) => ({
    name: terms(t.name),
    desc: terms(t.description ?? ""),
    section: terms(t.section),
    category: t.category.toLowerCase(),
    sectionRaw: t.section.toLowerCase(),
    nameRaw: t.name.toLowerCase(),
    domain: indexedWebDomain(t.url),
    tags: t.tags ?? [],
    description: (t.description ?? "").toLowerCase(),
    companion: (t.tags ?? []).includes("companion"),
  }));
}

function conceptHitsTool(
  t: ReturnType<typeof indexSearchTools>[number],
  key: string,
  matches: string[],
) {
  const name = matches.some((x) => t.name.has(x));
  const desc = matches.some((x) => t.desc.has(x));
  const section = matches.some((x) => t.section.has(x));
  const badge =
    (key === "open source" && t.tags.includes("open source")) ||
    (key === "android" && t.tags.includes("android")) ||
    (key === "ios" && t.tags.includes("ios"));
  const category = (broad.has(key) || EXPLICIT_SCOPES.has(key)) && matches.includes(t.category);
  return { name, desc, section, badge, category, hit: name || desc || section || badge || category };
}

function singlePassRank(
  index: ReturnType<typeof indexSearchTools>,
  query: string,
  limit: number,
  categoryHints: Set<string>,
  relaxRatio = 0.62,
) {
  const wanted = queryConcepts(query);
  if (!wanted.length || limit < 1) return [];
  const specific = wanted.filter((c) => !broad.has(c.key)).length;
  const need = wanted.length <= 2 ? wanted.length : Math.ceil(wanted.length * relaxRatio);
  const needSpecific = specific <= 2 ? specific : Math.ceil(specific * relaxRatio);
  const scored: Array<{ i: number; s: number }> = [];
  const explicitScopes = new Set(
    wanted
      .map((c) => SCOPE_TO_CATEGORY[c.key])
      .filter((c): c is string => Boolean(c)),
  );
  const wantsTorrent = TORRENT_WORDS.test(query);
  const wantsReddit = /\b(?:reddit|subreddit)\b/i.test(query);
  const wantsMac = /\b(?:mac|macos|osx)\b/i.test(query);
  const wantsLinux = /\b(?:linux|ubuntu|fedora|arch|debian)\b/i.test(query);
  const wantsMobile = /\b(?:android|ios|iphone|ipad|phone|mobile|apk|ipa|f-?droid|sideload)\b/i.test(query);
  const wantsForeignLang = /\b(?:japanese|chinese|korean|spanish|french|german|russian|arabic|hindi|portuguese|italian|polish|turkish|dutch|vietnamese|thai|indonesian|multi[- ]?language|non[- ]?english|translat)\b/i.test(query);
  const wantsArchive = /\b(?:archive|archives|history|historic|inspiration|gallery|museum)\b/i.test(query);
  const wantsChess = /\bchess\b/i.test(query);
  const noSignup = /\b(?:no|without)\s+(?:sign[ -]?up|log[ -]?in|registration)\b/i.test(query);
  const noWatermark = /\b(?:no|without)\s+watermarks?\b/i.test(query);
  const noUploads = /\b(?:no|without)\s+uploads?\b/i.test(query);
  const noPayment = /\b(?:no|without)\s+payments?\b/i.test(query);

  for (let i = 0; i < index.length; i++) {
    const t = index[i];
    if (!t.domain || t.companion) continue;
    if (
      noSignup &&
      (t.tags.includes("signup") ||
        !/\b(?:no (?:sign[ -]?up|log[ -]?in|registration)|without (?:an account|registration)|no account (?:needed|required))\b/.test(
          t.description,
        ))
    ) {
      continue;
    }
    if (noWatermark && !/\b(?:no watermarks?|watermark[- ]free|without (?:a )?watermarks?)\b/.test(t.description)) continue;
    if (noUploads && !/\b(?:no uploads?|without upload(?:s|ing)?|runs? locally|works? offline|client[- ]side)\b/.test(t.description)) continue;
    if (noPayment && t.tags.includes("paid")) continue;

    let hits = 0;
    let anchors = 0;
    let evidence = 0;
    let score = 0;
    for (const { key, matches } of wanted) {
      const m = conceptHitsTool(t, key, matches);
      if (!m.hit) continue;
      hits++;
      const isAnchor = !broad.has(key);
      if (isAnchor) anchors++;
      if ((isAnchor || !specific) && (m.name || m.desc || m.badge || m.section)) evidence++;
      if (isAnchor) {
        score += m.name ? 10 : m.desc || m.badge ? 7 : m.section ? (key.includes(" ") ? 8 : 5) : 2;
      } else {
        // Broad words break ties; they must never outrank a specific anchor.
        score += m.name ? 2 : m.desc || m.badge ? 1.5 : m.section ? 1 : 1.5;
      }
    }

    if (hits >= need && anchors >= needSpecific && evidence) {
      let total = score + (10 * hits) / wanted.length;
      if (categoryHints.has(t.category)) total += 3.5;
      if (explicitScopes.has(t.category)) total += 4;
      if (t.tags.includes("recommended")) total += 1.5;
      if (!wantsTorrent && (t.category === "torrenting" || /\btorrent/.test(t.sectionRaw) || /\btorrent\b/.test(t.description))) {
        total -= 5;
      }
      if (!wantsReddit && /^r\//.test(t.nameRaw)) {
        total -= 1.5;
      }
      if (!wantsMac && !wantsLinux && t.category === "linux/mac" && !explicitScopes.has("code")) {
        total -= 2;
      }
      if (!wantsMobile && t.category === "mobile") {
        total -= 4;
      }
      if (!wantsForeignLang && (t.category === "non-english" || /\b(?:japanese|chinese|korean|spanish|french|german|russian|arabic|hindi|european)\b/.test(t.sectionRaw))) {
        total -= 4;
      }
      if (!wantsArchive && (/\barchives?\b/.test(t.nameRaw) || /\barchives?\b/.test(t.description))) {
        total -= 7;
      }
      if (!wantsChess && /\bchess\b/.test(t.sectionRaw)) {
        total -= 6;
      }
      if (/\b(?:remove|denoise|noise|record|edit|mix|master)\b/i.test(query) && /\bpodcast streaming\b/.test(t.sectionRaw)) {
        total -= 12;
      }
      if (/\b(?:ios|iphone|ipad)\b/i.test(query) && !/\bandroid\b/i.test(query) && /\bandroid\b/.test(t.sectionRaw)) {
        total -= 4;
      }
      if (/\bandroid\b/i.test(query) && !/\b(?:ios|iphone|ipad)\b/i.test(query) && /\bios\b/.test(t.sectionRaw)) {
        total -= 4;
      }
      scored.push({ i, s: total });
    }
  }
  return scored.sort((a, b) => b.s - a.s || a.i - b.i).slice(0, limit);
}

function splitCompoundQuery(query: string): string[] {
  const parts = query
    .split(/\s*(?:[;,]+|\b(?:and then|and also|and|plus|from)\b)\s*/i)
    .map((p) => p.trim())
    .filter((p) => queryConcepts(p).some((c) => !broad.has(c.key)));
  return parts.length >= 2 ? parts.slice(0, 4) : [];
}

export function coverageRank(
  index: ReturnType<typeof indexSearchTools>,
  query: string,
  limit: number,
  categoryHints = new Set<string>(),
) {
  if (limit < 1) return [];
  const strict = singlePassRank(index, query, limit, categoryHints, 0.62);
  const clauses = /\band\b|,/i.test(query) ? splitCompoundQuery(query) : [];
  if (clauses.length >= 2) {
    // Interleave tools matching both halves first, then distinct top matches
    // from each requested sub-need so one half cannot crowd out the other.
    const merged = new Map<number, number>();
    const fullWanted = queryConcepts(query);
    for (const entry of strict) {
      const t = index[entry.i];
      const matchesAllClauses = clauses.every((clause) => {
        const cWanted = queryConcepts(clause).filter((c) => !broad.has(c.key));
        return cWanted.length > 0 && cWanted.some((c) => conceptHitsTool(t, c.key, c.matches).hit);
      });
      if (matchesAllClauses || fullWanted.length <= 2) merged.set(entry.i, entry.s + 2);
    }
    const perClause = clauses.map((clause) => singlePassRank(index, clause, Math.max(4, Math.ceil(limit / 2)), categoryHints, 0.66));
    const maxLen = Math.max(0, ...perClause.map((arr) => arr.length));
    for (let pos = 0; pos < maxLen && merged.size < limit; pos++) {
      for (const bucket of perClause) {
        const item = bucket[pos];
        if (!item) continue;
        if (!merged.has(item.i)) merged.set(item.i, item.s);
        if (merged.size >= limit) break;
      }
    }
    if (merged.size > 0) {
      return Array.from(merged, ([i, s]) => ({ i, s })).slice(0, limit);
    }
  }
  if (strict.length >= Math.min(limit, 3)) return strict;

  const fallbackClauses = splitCompoundQuery(query);
  if (fallbackClauses.length >= 2) {
    const merged = new Map<number, number>();
    for (const entry of strict) merged.set(entry.i, entry.s + 2);
    const perClause = fallbackClauses.map((clause) => singlePassRank(index, clause, Math.max(4, Math.ceil(limit / 2)), categoryHints, 0.66));
    const maxLen = Math.max(0, ...perClause.map((arr) => arr.length));
    for (let pos = 0; pos < maxLen && merged.size < limit; pos++) {
      for (const bucket of perClause) {
        const item = bucket[pos];
        if (!item) continue;
        if (!merged.has(item.i)) merged.set(item.i, item.s);
        if (merged.size >= limit) break;
      }
    }
    if (merged.size > strict.length) {
      return Array.from(merged, ([i, s]) => ({ i, s })).slice(0, limit);
    }
  }

  return strict;
}

/**
 * Deterministic check confirming a tool genuinely fits a specific roadmap step's
 * action (not just the overall goal). Requires at least one specific concept
 * from the action to match the tool's name, description, section, or badge.
 */
export function stepFitsTool(action: string, tool: Tool): boolean {
  const wanted = queryConcepts(action);
  if (!wanted.length) return false;
  const entry = indexSearchTools([tool])[0];
  if (!entry || !entry.domain || entry.companion) return false;
  const specific = wanted.filter((c) => !broad.has(c.key));
  const target = specific.length ? specific : wanted;
  return target.some(({ key, matches }) => {
    const m = conceptHitsTool(entry, key, matches);
    return m.name || m.desc || m.section || m.badge;
  });
}
