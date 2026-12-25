import type { Category } from "./tools-data";

export interface EvalCase {
  id: string;
  group:
    | "jobs"
    | "study"
    | "video"
    | "audio"
    | "images"
    | "writing"
    | "coding"
    | "privacy"
    | "phone"
    | "gaming"
    | "empty";
  modePrompt: string;
  /** Explicit multi-task roadmap phrasing used when testing directory-only roadmap fallback. */
  roadmapTasks: string;
  /** At least one of these categories should appear in the top picks (unless expectEmpty is true). */
  expectedCategories: Category[];
  /** Patterns matching on-topic tool names, sections, or descriptions. */
  onTopicPattern: RegExp;
  /** Patterns indicating off-topic/weak filler if matched without matching onTopicPattern. */
  offTopicPattern?: RegExp;
  /** Expected per-step task fit patterns when running roadmapTasks. */
  expectedStepPatterns?: RegExp[];
  /** When true, the directory has no fitting tool and should return empty rather than loose matches. */
  expectEmpty?: boolean;
  /** Nearby category expected in honest-empty suggestions. */
  nearbyCategories?: Category[];
}

export const EVAL_CASES: EvalCase[] = [
  // --- Jobs (3) ---
  {
    id: "jobs-resume-interview",
    group: "jobs",
    modePrompt: "build a resume and prepare for my first job interview",
    roadmapTasks: "build a resume, search for jobs, and practice for interviews",
    expectedCategories: ["Misc", "Learning", "Writing", "AI"],
    onTopicPattern: /resume|cv|interview|career|job|portfolio/i,
    offTopicPattern: /torrent|flac|mp3|astronaut|quant/i,
    expectedStepPatterns: [/resume|cv/i, /job|career|board/i, /interview/i],
  },
  {
    id: "jobs-remote-search",
    group: "jobs",
    modePrompt: "find remote jobs and apply online",
    roadmapTasks: "find remote jobs, tailor a resume, and browse job boards",
    expectedCategories: ["Misc"],
    onTopicPattern: /remote job|job search|job board|career|hiring|4-day week|application/i,
    expectedStepPatterns: [/remote|job/i, /resume|cv/i, /job|career|board/i],
  },
  {
    id: "jobs-resume-builder",
    group: "jobs",
    modePrompt: "free resume CV builder online",
    roadmapTasks: "pick a resume builder and check resume guides",
    expectedCategories: ["Misc", "Writing"],
    onTopicPattern: /resume|cv/i,
    expectedStepPatterns: [/resume|cv/i, /resume|cv|career/i],
  },

  // --- Study (3) ---
  {
    id: "study-flashcards-exams",
    group: "study",
    modePrompt: "study for college exams with flashcards and notes",
    roadmapTasks: "take study notes, make flashcards, and review textbooks",
    expectedCategories: ["Learning", "Writing", "Reading"],
    onTopicPattern: /flashcard|spaced repetition|study|anki|quiz|note|exam|textbook/i,
    expectedStepPatterns: [/note|study|markdown/i, /flashcard|spaced|quiz|study/i, /textbook|ebook|book/i],
  },
  {
    id: "study-courses-data-science",
    group: "study",
    modePrompt: "free online courses to learn data science",
    roadmapTasks: "find free courses, learn python basics, and study data science",
    expectedCategories: ["Learning", "Code", "Reading"],
    onTopicPattern: /course|data science|machine learning|mooc|edx|coursera|khan|learn|python|tutorial/i,
    expectedStepPatterns: [/course|learn|mooc/i, /python|programming|developer/i, /data|machine learning|ai \/ ml|stats/i],
  },
  {
    id: "study-papers-pdf",
    group: "study",
    modePrompt: "find academic research papers and read PDFs",
    roadmapTasks: "search academic papers, open PDF documents, and organize citations",
    expectedCategories: ["Reading", "Learning", "Files", "Writing"],
    onTopicPattern: /academic|paper|research|scholar|arxiv|journal|citation|pdf|bibliography/i,
    expectedStepPatterns: [/paper|academic|scholar|research|arxiv/i, /pdf|reader|ebook|document/i, /citation|reference|bibliograph|zotero|note/i],
  },

  // --- Video (3) ---
  {
    id: "video-auto-subtitles",
    group: "video",
    modePrompt: "add automatic subtitles to my YouTube video",
    roadmapTasks: "download subtitles, transcribe speech to text, and edit subtitle timing",
    expectedCategories: ["Video", "AI", "Audio"],
    onTopicPattern: /subtitle|caption|srt|transcri|whisper/i,
    offTopicPattern: /torrent app|radarr|sonarr|sickgear|medusa|duckietv/i,
    expectedStepPatterns: [/subtitle|caption/i, /transcri|speech|whisper|caption|subtitle/i, /subtitle|caption|editor/i],
  },
  {
    id: "video-record-edit-vlog",
    group: "video",
    modePrompt: "record my screen and edit a YouTube vlog",
    roadmapTasks: "record my screen, edit video clips, and create a video thumbnail",
    expectedCategories: ["Video", "Image", "System"],
    onTopicPattern: /screen record|screen capture|video edit|trim|clip|obs|davinci|kdenlive|shotcut|thumbnail/i,
    expectedStepPatterns: [/screen record|screen capture|record/i, /video edit|editor|trim|cut|upscal/i, /thumbnail|design|image|poster|photo/i],
  },
  {
    id: "video-compress-convert",
    group: "video",
    modePrompt: "compress and convert MKV video files to MP4",
    roadmapTasks: "convert video format to MP4 and compress video file size",
    expectedCategories: ["Video", "Files"],
    onTopicPattern: /convert|transcod|compress|handbrake|ffmpeg|mkv|mp4|encod/i,
    expectedStepPatterns: [/convert|transcod|ffmpeg|handbrake|format/i, /compress|handbrake|ffmpeg|size|encod/i],
  },

  // --- Audio (3) ---
  {
    id: "audio-denoise-podcast",
    group: "audio",
    modePrompt: "remove steady background noise from a podcast recording",
    roadmapTasks: "record podcast audio, remove background noise, and edit audio tracks",
    expectedCategories: ["Audio", "AI"],
    onTopicPattern: /noise|denoise|vocal|stem|audio edit|podcast|clean|isolate|restore/i,
    expectedStepPatterns: [/record|podcast|audio|daw/i, /noise|denoise|clean|stem|vocal|restore/i, /audio edit|daw|editor|sound/i],
  },
  {
    id: "audio-tts-voiceover",
    group: "audio",
    modePrompt: "convert text to natural sounding voiceover narration",
    roadmapTasks: "write the script, generate text to speech narration, and edit the audio",
    expectedCategories: ["AI", "Audio", "Writing"],
    onTopicPattern: /text to speech|tts|voice|narration|speech synthesis|read aloud|eleven|kokoro|piper/i,
    expectedStepPatterns: [/write|script|editor|note/i, /text to speech|tts|voice|speech/i, /audio|editor|daw|sound/i],
  },
  {
    id: "audio-daw-master",
    group: "audio",
    modePrompt: "edit multitrack audio and master a song",
    roadmapTasks: "create beats in a DAW, mix audio tracks, and master the song",
    expectedCategories: ["Audio"],
    onTopicPattern: /daw|audio edit|music production|synth|mix|master|audacity|reaper|lmms|fl studio|track/i,
    expectedStepPatterns: [/daw|beat|synth|music/i, /mix|audio|daw|edit/i, /master|audio|daw|eq/i],
  },

  // --- Images (3) ---
  {
    id: "image-bg-remove-nowm",
    group: "images",
    modePrompt: "remove background from a product photo",
    roadmapTasks: "remove image background, edit the photo, and compress the image",
    expectedCategories: ["Image", "AI"],
    onTopicPattern: /background|remove|cutout|transparent|rembg|bg/i,
    expectedStepPatterns: [/background|remove|cutout/i, /photo|image|edit/i, /compress|optimiz|image/i],
  },
  {
    id: "image-upscale",
    group: "images",
    modePrompt: "upscale blurry photos and enhance image quality",
    roadmapTasks: "upscale low resolution image and compress finished photos",
    expectedCategories: ["Image", "AI"],
    onTopicPattern: /upscal|enlarg|enhance|restore|super resolution|waifu2x|esrgan|denoise/i,
    expectedStepPatterns: [/upscal|enhance|restore|enlarg/i, /compress|optimiz|image|photo/i],
  },
  {
    id: "image-logo-thumbnail",
    group: "images",
    modePrompt: "design a logo and social media thumbnails for a brand",
    roadmapTasks: "find free fonts, pick vector icons, and design a logo",
    expectedCategories: ["Image", "Storage", "AI"],
    onTopicPattern: /logo|graphic design|thumbnail|vector|svg|icon|font|brand|canva|figma|inkscape|mockup/i,
    expectedStepPatterns: [/font|typeface|typography/i, /icon|svg|vector/i, /logo|design|graphic|vector/i],
  },

  // --- Writing (3) ---
  {
    id: "writing-grammar-proofread",
    group: "writing",
    modePrompt: "proofread an essay and fix grammar mistakes",
    roadmapTasks: "draft the essay, check grammar and spelling, and count words",
    expectedCategories: ["Writing", "AI"],
    onTopicPattern: /grammar|proofread|spell|writ|paraphras|languagetool|essay|style|readability|editor/i,
    expectedStepPatterns: [/writ|editor|markdown|draft/i, /grammar|proofread|spell/i, /word|count|text|readability/i],
  },
  {
    id: "writing-markdown-notes",
    group: "writing",
    modePrompt: "take markdown notes and organize a personal knowledge base",
    roadmapTasks: "write markdown notes and sync files across devices",
    expectedCategories: ["Writing", "Files", "Linux/Mac"],
    onTopicPattern: /note|markdown|knowledge|wiki|obsidian|joplin|logseq|pkm|notion/i,
    expectedStepPatterns: [/note|markdown|knowledge|obsidian|joplin/i, /sync|backup|cloud|file/i],
  },
  {
    id: "writing-ocr-pdf",
    group: "writing",
    modePrompt: "extract text from a scanned PDF with OCR",
    roadmapTasks: "run OCR on scanned PDF and edit extracted text",
    expectedCategories: ["Files", "Writing", "Image", "AI"],
    onTopicPattern: /ocr|extract text|pdf|scan|tesseract|optical/i,
    expectedStepPatterns: [/ocr|extract|scan|pdf/i, /text|editor|markdown|document/i],
  },

  // --- Coding (3) ---
  {
    id: "coding-editor-terminal",
    group: "coding",
    modePrompt: "free code editor and terminal to start web development",
    roadmapTasks: "install a code editor, use a terminal emulator, and learn web development",
    expectedCategories: ["Code", "Learning", "Linux/Mac", "System"],
    onTopicPattern: /ide|code editor|vscode|vscodium|neovim|terminal|shell|web dev|developer/i,
    expectedStepPatterns: [/ide|code editor|vscode|neovim|editor/i, /terminal|shell|console/i, /web dev|learn|html|javascript|course/i],
  },
  {
    id: "coding-host-deploy",
    group: "coding",
    modePrompt: "host a static website and deploy a REST API for free",
    roadmapTasks: "host a static website, deploy a backend API, and pick a free database",
    expectedCategories: ["Code", "Internet", "Linux/Mac"],
    onTopicPattern: /host|deploy|static|vercel|netlify|cloudflare|render|railway|paas|vps|server|api/i,
    expectedStepPatterns: [/host|static|deploy|pages/i, /api|host|deploy|serverless|backend|vps/i, /database|sql|postgres|sqlite|db/i],
  },
  {
    id: "coding-api-json",
    group: "coding",
    modePrompt: "test APIs and inspect JSON responses while debugging",
    roadmapTasks: "send HTTP API requests and format JSON data",
    expectedCategories: ["Code", "Internet"],
    onTopicPattern: /api|http|rest|postman|insomnia|bruno|hoppscotch|json|curl|debug/i,
    expectedStepPatterns: [/api|http|rest|request|bruno|hoppscotch/i, /json|format|parse|viewer/i],
  },

  // --- Privacy (3) ---
  {
    id: "privacy-password-2fa",
    group: "privacy",
    modePrompt: "protect my online privacy with a password manager and 2FA",
    roadmapTasks: "choose a password manager, set up 2FA authenticator, and check data breaches",
    expectedCategories: ["Privacy", "System"],
    onTopicPattern: /password|2fa|totp|authenticator|bitwarden|keepass|vault|passkey|breach/i,
    expectedStepPatterns: [/password|bitwarden|keepass|vault/i, /2fa|totp|auth/i, /breach|leak|pwned|privacy/i],
  },
  {
    id: "privacy-alias-adblock",
    group: "privacy",
    modePrompt: "use email aliases and an ad blocker to stop tracking",
    roadmapTasks: "create email aliases, block ads and trackers, and switch to a private browser",
    expectedCategories: ["Privacy", "Internet"],
    onTopicPattern: /email alias|alias|temp mail|adblock|ad block|ublock|tracker|privacy|browser|dns/i,
    expectedStepPatterns: [/alias|email|mail|relay/i, /adblock|ad block|tracker|ublock|dns|filter/i, /browser|firefox|brave|librewolf|mullvad/i],
  },
  {
    id: "privacy-encrypt-files",
    group: "privacy",
    modePrompt: "encrypt sensitive files before uploading to cloud storage",
    roadmapTasks: "encrypt local files and back up to cloud storage",
    expectedCategories: ["Privacy", "Files", "System"],
    onTopicPattern: /encrypt|cryptomator|veracrypt|gpg|age|pgp|cloud|backup|zero.?knowledge/i,
    expectedStepPatterns: [/encrypt|cryptomator|veracrypt|gpg|cipher/i, /cloud|backup|storage|sync/i],
  },

  // --- Phone apps (3) ---
  {
    id: "phone-android-foss",
    group: "phone",
    modePrompt: "open source Android apps without Google Play",
    roadmapTasks: "install an FOSS Android app store and download Android utilities",
    expectedCategories: ["Mobile"],
    onTopicPattern: /android|f-droid|foss|apk|aurora|obtainium|play store|degoogle/i,
    expectedStepPatterns: [/f-droid|foss|apk|store|obtainium|aurora/i, /android|utility|app/i],
  },
  {
    id: "phone-ios-sideload",
    group: "phone",
    modePrompt: "sideload apps and manage files on an iPhone",
    roadmapTasks: "sideload IPA apps on iOS and browse iOS files",
    expectedCategories: ["Mobile"],
    onTopicPattern: /ios|iphone|ipad|sideload|altstore|sidestore|ipa|trollstore|jailbreak/i,
    expectedStepPatterns: [/sideload|ipa|ios|altstore|sidestore/i, /file|ios|iphone|manager/i],
  },
  {
    id: "phone-android-automate",
    group: "phone",
    modePrompt: "automate daily tasks on my Android phone",
    roadmapTasks: "set up Android automation and block mobile ads",
    expectedCategories: ["Mobile", "Privacy"],
    onTopicPattern: /android|automat|macrodroid|tasker|utility|ad|dns/i,
    expectedStepPatterns: [/automat|macrodroid|tasker|android/i, /ad|dns|block|android/i],
  },

  // --- Gaming (3) ---
  {
    id: "gaming-retro-emulators",
    group: "gaming",
    modePrompt: "play retro console games with emulators on PC",
    roadmapTasks: "pick a retro game emulator and organize game ROMs",
    expectedCategories: ["Gaming"],
    onTopicPattern: /emulat|retro|console|retroarch|rom|bios|ps2|nes|snes|dolphin|pcsx2|front.?end/i,
    expectedStepPatterns: [/emulat|retro|console/i, /rom|frontend|launcher|library|emulat/i],
  },
  {
    id: "gaming-minecraft-mods",
    group: "gaming",
    modePrompt: "install and manage Minecraft mods safely",
    roadmapTasks: "pick a Minecraft launcher and browse Minecraft mods",
    expectedCategories: ["Gaming"],
    onTopicPattern: /minecraft|mod|launcher|prism|modrinth|curseforge|fabric|forge|shader/i,
    expectedStepPatterns: [/minecraft|launcher|prism|mod/i, /minecraft|mod|modrinth|curseforge/i],
  },
  {
    id: "gaming-browser-party",
    group: "gaming",
    modePrompt: "free browser multiplayer party games with friends",
    roadmapTasks: "find browser party games and set up voice chat",
    expectedCategories: ["Gaming", "Social", "Internet"],
    onTopicPattern: /party|multiplayer|browser game|trivia|drawing|board|friends|coop|co-op|voice|discord/i,
    expectedStepPatterns: [/party|multiplayer|browser|trivia|game/i, /voice|chat|discord|call/i],
  },

  // --- Honest-empty out-of-scope (3) ---
  {
    id: "empty-quantum-unicorn",
    group: "empty",
    modePrompt: "unicorn quantum teleportation calibrator",
    roadmapTasks: "calibrate unicorn flux and stabilize quantum portal",
    expectedCategories: [],
    onTopicPattern: /$^/,
    expectEmpty: true,
  },
  {
    id: "empty-prescription-glasses",
    group: "empty",
    modePrompt: "order prescription eyeglasses directly from an optometrist",
    roadmapTasks: "book an optometrist eye exam and order prescription lenses",
    expectedCategories: [],
    onTopicPattern: /$^/,
    expectEmpty: true,
  },
  {
    id: "empty-delaware-tax",
    group: "empty",
    modePrompt: "file corporate Delaware franchise tax returns",
    roadmapTasks: "calculate Delaware franchise tax and submit state corporate filings",
    expectedCategories: [],
    onTopicPattern: /$^/,
    expectEmpty: true,
  },
];
