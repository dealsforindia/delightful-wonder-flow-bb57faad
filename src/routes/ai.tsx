import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useEffect, useMemo, useRef, useState } from "react";
import { FmhyLayout } from "@/components/FmhyLayout";
import { Button } from "@/components/ui/button";
import { MarkdownView } from "@/components/MarkdownView";
import { Brain, MessageSquare, Pin, RefreshCw, Search, Map, Sparkles, Loader2, LayoutGrid, BookOpen, Send, Square, ArrowDown, Plus, Check, ExternalLink, X } from "lucide-react";

type AiSearchParams = { q?: string; mode?: "search" | "roadmap" };

export const Route = createFileRoute("/ai")({
  validateSearch: (search: Record<string, unknown>): AiSearchParams => ({
    q: typeof search.q === "string" ? search.q : undefined,
    mode: search.mode === "search" || search.mode === "roadmap" ? search.mode : undefined,
  }),
  head: () => ({
    meta: [
      { title: "AI Concierge · Unlocked" },
      {
        name: "description",
        content:
          "Chat with Unlocked's concierge. Ask what you want to do — get real free tools from 26,000+ entries and step-by-step workflows, refined turn by turn.",
      },
      { property: "og:title", content: "Unlocked AI Concierge" },
      { property: "og:description", content: "A conversation that turns 'I want to earn from X' into a real toolkit." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AiRoute,
});

const STORAGE_KEY = "unlocked.ai.chat.v1";
const MEMORY_KEY = "unlocked.ai.memory.v1";

const SEARCH_EXAMPLES = [
  "Free tools to remove image background without watermark",
  "Resume builders and interview practice for my first job",
  "JavaScript libraries to modernize a website",
];

const ROADMAP_EXAMPLES = [
  "Build a portfolio and prepare for my first job",
  "Edit and publish my first YouTube video",
  "Set up a private cloud backup system",
];

function loadInitial(): UIMessage[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((m): m is UIMessage =>
      !!m && typeof m === "object" && typeof m.id === "string" &&
      ["user", "assistant"].includes(m.role) && Array.isArray(m.parts),
    ) : [];
  } catch {
    return [];
  }
}

function loadMemory(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(MEMORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function textOf(m: UIMessage): string {
  return m.parts
    .map((p) => (p.type === "text" ? p.text : ""))
    .join("")
    .trim();
}

function AiRoute() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const [restored, setRestored] = useState(false);
  const [followLatest, setFollowLatest] = useState(true);
  const [stopped, setStopped] = useState(false);
  const [input, setInput] = useState("");
  const [memory, setMemory] = useState<string[]>([]);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    const resize = () => {
      const node = workspaceRef.current;
      if (!node) return;
      const available = (viewport?.height ?? window.innerHeight) - Math.max(0, node.getBoundingClientRect().top) - 12;
      node.style.height = `${Math.max(240, available)}px`;
    };
    resize();
    viewport?.addEventListener("resize", resize);
    window.addEventListener("resize", resize);
    return () => { viewport?.removeEventListener("resize", resize); window.removeEventListener("resize", resize); };
  }, []);
  const rememberedCalls = useRef(new Set<string>());

  const [mode, setMode] = useState<"auto" | "search" | "roadmap">(search.mode ?? "auto");
  useEffect(() => {
    if (search.mode) setMode(search.mode);
  }, [search.mode]);

  const memoryString = memory.join("\n- ");
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/ai-chat",
        body: { mode, memory: memory.length ? `- ${memoryString}` : "" },
      }),
    [mode, memoryString, memory.length],
  );

  const { messages, sendMessage, status, error, setMessages, stop, regenerate, clearError } = useChat({
    transport,
  });

  useEffect(() => {
    const saved = loadInitial();
    for (const message of saved) {
      for (const part of message.parts) {
        if (part.type === "tool-remember_user" && "toolCallId" in part) rememberedCalls.current.add(part.toolCallId);
      }
    }
    setMessages(saved);
    setMemory(loadMemory());
    setRestored(true);
  }, [setMessages]);

  const busy = status === "submitted" || status === "streaming";

  // capture remember_user tool outputs → persist to localStorage
  useEffect(() => {
    if (!restored) return;
    const facts = new Set(memory);
    let changed = false;
    for (const m of messages) {
      if (m.role !== "assistant") continue;
      for (const p of m.parts) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const pp = p as any;
        if (pp.type === "tool-remember_user" && pp.state === "output-available") {
          if (rememberedCalls.current.has(pp.toolCallId)) continue;
          rememberedCalls.current.add(pp.toolCallId);
          const fact = pp.output?.fact;
          if (typeof fact === "string" && fact.trim() && !facts.has(fact.trim())) {
            facts.add(fact.trim());
            changed = true;
          }
        }
      }
    }
    if (changed) {
      const next = Array.from(facts).slice(-20);
      setMemory(next);
      try { localStorage.setItem(MEMORY_KEY, JSON.stringify(next)); } catch { /* Storage may be disabled. */ }
    }
  }, [messages, memory, restored]);

  // persist chat
  useEffect(() => {
    if (!restored) return;
    try {
      if (messages.length === 0) localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch { /* Chat still works when device storage is unavailable. */ }
  }, [messages, restored]);

  useEffect(() => {
    if (followLatest) scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, status, followLatest]);

  const seeded = useRef(false);
  useEffect(() => {
    if (seeded.current || !restored || busy) return;
    if (!search.q || search.q.trim().length < 3) return;
    seeded.current = true;
    const q = search.q.trim();
    const prompt =
      mode === "roadmap"
        ? `Build me a roadmap for: ${q}`
        : mode === "search"
          ? `Find the best free tools for: ${q}`
          : q;
    setFollowLatest(true);
    void sendMessage({ text: prompt });
    void navigate({ search: {} });
  }, [search.q, search.mode, messages.length, sendMessage, navigate, mode, restored, busy]);

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const text = input.trim();
    if (text.length < 2 || busy || !restored) return;
    setStopped(false);
    setFollowLatest(true);
    clearError();
    setInput("");
    await sendMessage({ text });
    composerRef.current?.focus();
  }

  function quoteBack(text: string) {
    const trimmed = text.slice(0, 400).replace(/\s+/g, " ").trim();
    if (!trimmed) return;
    const quoted = `> ${trimmed}\n\n`;
    setInput((prev) => (prev.trim() ? `${quoted}${prev}` : quoted));
    composerRef.current?.focus();
    composerRef.current?.setSelectionRange(quoted.length + 1000, quoted.length + 1000);
  }

  function reset() {
    void stop();
    clearError();
    setStopped(false);
    setMessages([]);
    setInput("");
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* Optional storage. */ }
    composerRef.current?.focus();
  }

  function forgetMemory(fact?: string) {
    const next = fact ? memory.filter((f) => f !== fact) : [];
    setMemory(next);
    try {
      if (next.length) localStorage.setItem(MEMORY_KEY, JSON.stringify(next));
      else localStorage.removeItem(MEMORY_KEY);
    } catch { /* Optional storage. */ }
  }

  const examples = mode === "roadmap" ? ROADMAP_EXAMPLES : SEARCH_EXAMPLES;

  return (
    <FmhyLayout workspace>
      <div ref={workspaceRef} className="max-w-3xl mx-auto flex flex-col h-[calc(100dvh-6rem)] min-h-0">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 pb-3 border-b border-border shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] sm:text-xs text-muted-foreground truncate">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="truncate">Unlocked · Tools & workflows</span>
            </div>
            <h1 className="mt-1 text-lg sm:text-2xl font-extrabold tracking-tight">
              AI Concierge
            </h1>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {messages.length > 0 && !busy && !error && (
              <Button variant="ghost"
                onClick={() => { setStopped(false); setFollowLatest(true); void regenerate(); }}
                title="Regenerate last answer"
                aria-label="Regenerate last answer"
                className="h-11 w-11 grid place-items-center rounded-lg border border-border text-muted-foreground hover:bg-accent"
              >
                <RefreshCw className="h-4 w-4" />
              </Button>
            )}
            {messages.length > 0 && (
              <Button variant="ghost"
                onClick={reset}
                aria-label="New conversation" title="New conversation"
                disabled={busy}
                className="text-xs px-2.5 h-11 rounded-lg border border-border hover:bg-accent shrink-0"
              >
                <Plus className="h-4 w-4" /><span className="hidden sm:inline">New</span>
              </Button>
            )}
          </div>
        </div>


        {memory.length > 0 && (
          <details className="mt-2 shrink-0 text-xs">
            <summary className="cursor-pointer text-muted-foreground py-2">Remembered preferences ({memory.length})</summary>
            <div className="flex items-center justify-between mb-1.5">
              <span className="uppercase tracking-widest text-[10px] text-muted-foreground inline-flex items-center gap-1">
                <Brain className="h-3 w-3" /> Remembering about you
              </span>
              <Button variant="ghost"
                onClick={() => forgetMemory()}
                className="text-[10px] text-muted-foreground hover:text-destructive"
              >
                forget all
              </Button>
            </div>
            <ul className="flex flex-wrap gap-1.5">
              {memory.map((f) => (
                <li key={f}>
                  <Button variant="ghost"
                    onClick={() => forgetMemory(f)}
                    title="Click to forget"
                    className="px-2 py-0.5 rounded-full bg-background border border-border hover:border-destructive hover:text-destructive transition"
                  >
                    {f} <X className="h-3 w-3" />
                  </Button>
                </li>
              ))}
            </ul>
          </details>
        )}

        <div className="grid grid-cols-3 gap-1 pt-3 pb-1 shrink-0">
          {([
            ["auto", "Auto", "Let AI decide", Sparkles],
            ["search", "Find tools", "Find tools", Search],
            ["roadmap", "Roadmap", "Step-by-step", Map],
          ] as const).map(([value, label, hint, Icon]) => {
            const active = mode === value;
            return (
              <Button variant="ghost"
                key={value}
                type="button"
                onClick={() => setMode(value)}
                aria-pressed={active}
                disabled={busy}
                title={hint}
                className={`h-10 px-1 sm:px-3 py-1.5 rounded-md text-xs font-medium border whitespace-nowrap transition inline-flex items-center gap-1.5 ${
                  active
                    ? "bg-accent border-primary/50 text-foreground"
                    : "border-border text-muted-foreground hover:bg-accent"
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </Button>
            );
          })}
        </div>

        <div ref={scrollRef} aria-label="Conversation" onScroll={() => {
          const el = scrollRef.current;
          if (el) setFollowLatest(el.scrollHeight - el.scrollTop - el.clientHeight < 100);
        }} className="flex-1 min-h-0 overflow-y-auto py-4 space-y-6 scrollbar-hide">
          {messages.length === 0 && (
            <div className="text-sm text-muted-foreground space-y-3">
              <div className="flex flex-wrap gap-1.5 pt-1">
                {examples.map((ex) => (
                  <Button variant="ghost"
                    key={ex}
                    onClick={() => { setInput(ex); composerRef.current?.focus(); }}
                    disabled={!restored}
                    className="h-auto min-h-11 whitespace-normal px-3 py-2 text-sm rounded-md border border-border hover:bg-accent hover:border-primary/40 text-muted-foreground text-left transition"
                  >
                    {ex}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, index) => (
            <MessageView key={m.id} message={m} active={busy && index === messages.length - 1} onAskAbout={quoteBack} />
          ))}

          {busy && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              {status === "submitted" ? "Finding the right resources…" : "Working on your reply…"}
            </div>
          )}

          {stopped && !busy && <p role="status" className="text-xs text-muted-foreground">Reply stopped. Completed results are kept.</p>}

          {error && (
            <div role="alert" className="p-3 rounded-lg border border-destructive/40 bg-destructive/10 text-sm text-destructive">
              <p>{error.message || "Something went wrong"}</p>
              <Button variant="outline" size="sm" className="mt-3" onClick={() => { clearError(); setStopped(false); setFollowLatest(true); void regenerate(); }}><RefreshCw />Retry reply</Button>
            </div>
          )}
        </div>

        {!followLatest && messages.length > 0 && (
          <Button variant="outline" size="sm" className="self-center mb-2" onClick={() => {
            setFollowLatest(true);
            scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
          }}><ArrowDown /> Latest reply</Button>
        )}

        <form onSubmit={submit} className="pt-3 border-t border-border pb-[env(safe-area-inset-bottom)] shrink-0">
          <div className="flex gap-2 items-end">
            <textarea
              ref={composerRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  void submit();
                }
              }}
              rows={Math.min(6, Math.max(1, input.split("\n").length))}
              placeholder="What do you want to do?"
              aria-label="Your request"
              className="flex-1 min-w-0 min-h-[44px] max-h-40 px-4 py-2.5 rounded-xl bg-card border border-border resize-none focus:outline-none focus:ring-2 focus:ring-ring focus:border-primary text-sm"
            />
            {busy ? (
              <Button variant="ghost"
                type="button"
                onClick={() => { void stop(); setStopped(true); }}
                className="h-11 w-11 grid place-items-center rounded-xl border border-destructive text-destructive hover:bg-destructive/10 shrink-0"
                title="Stop"
                aria-label="Stop generating"
              >
                <Square className="h-4 w-4" />
              </Button>
            ) : (
              <Button variant="ghost"
                type="submit"
                disabled={!restored || busy || input.trim().length < 2}
                className="h-11 w-11 grid place-items-center rounded-xl bg-primary text-primary-foreground disabled:opacity-50 shrink-0 hover:bg-primary/90"
                title="Send"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </Button>
            )}
          </div>
        </form>
      </div>
    </FmhyLayout>
  );
}

function MessageView({ message, active, onAskAbout }: { message: UIMessage; active: boolean; onAskAbout: (text: string) => void }) {
  const isUser = message.role === "user";

  if (isUser) {
    return (
      <div className="flex justify-end min-w-0">
        <div className="max-w-[90%] min-w-0 rounded-lg px-4 py-2.5 bg-primary text-primary-foreground text-sm whitespace-pre-wrap break-words">
          {textOf(message)}
        </div>
      </div>
    );
  }

  const text = textOf(message);

  return (
    <div className="space-y-3 group">
      {message.parts.map((part, idx) => {
        if (part.type === "reasoning") {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const r = part as any;
          const t: string = r.text ?? "";
          if (!t.trim()) return null;
          return <ReasoningBlock key={idx} text={t} />;
        }
        if (part.type === "text") {
          if (!part.text.trim()) return null;
          return (
            <div key={idx} className="text-sm leading-relaxed prose-fmhy-small">
              <MarkdownView source={part.text} />
            </div>
          );
        }
        if (part.type.startsWith("tool-") || part.type === "dynamic-tool") {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const p = part as any;
          const name: string = p.toolName || part.type.replace(/^tool-/, "");
          const state: string = p.state;
          if (state === "input-streaming" || state === "input-available") {
            if (!active) return <div key={idx} className="text-xs text-muted-foreground">Stopped before this result was ready.</div>;
            const label =
              name === "build_roadmap" ? "Designing your roadmap…" :
              name === "list_categories" ? "Scanning the taxonomy…" :
              name === "browse_category" ? "Browsing the directory…" :
              name === "compare_tools" ? "Pulling entries to compare…" :
              name === "remember_user" ? "Noting that for later…" :
              "Searching the directory…";
            return (
              <div key={idx} className="text-xs text-muted-foreground flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                {label}
              </div>
            );
          }
          if (state === "output-available") {
            return <ToolResultCard key={idx} name={name} output={p.output} onAskAbout={onAskAbout} />;
          }
          if (state === "output-error") {
            return (
              <div key={idx} className="text-xs text-destructive">
                Tool failed: {p.errorText || "unknown error"}
              </div>
            );
          }
        }
        return null;
      })}

      {text && (
        <div className="flex gap-1.5">
          <Button variant="ghost"
            onClick={() => onAskAbout(text)}
            className="text-[11px] px-2 py-1 rounded-md border border-border hover:bg-accent hover:border-primary/40 text-muted-foreground inline-flex items-center gap-1"
            title="Quote this reply into your next question"
          >
            <Pin className="h-3 w-3" /> Ask about this
          </Button>
        </div>
      )}
    </div>
  );
}

function ReasoningBlock({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <details
      open={open}
      onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}
      className="rounded-lg border border-dashed border-border bg-muted/30 text-xs"
    >
      <summary className="cursor-pointer select-none px-2.5 py-1.5 text-muted-foreground inline-flex items-center gap-1.5">
        <MessageSquare className="h-3 w-3" /> {open ? "Hide" : "Show"} thinking
      </summary>
      <div className="px-3 py-2 whitespace-pre-wrap text-muted-foreground/90 leading-relaxed">
        {text}
      </div>
    </details>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function ToolResultCard({ name, output, onAskAbout }: { name: string; output: any; onAskAbout: (text: string) => void }) {
  if (name === "search_tools") return <SearchCard output={output} onAskAbout={onAskAbout} />;
  if (name === "build_roadmap") return <RoadmapCardView output={output} onAskAbout={onAskAbout} />;
  if (name === "list_categories") return <CategoriesCard output={output} />;
  if (name === "browse_category") return <BrowseCard output={output} onAskAbout={onAskAbout} />;
  if (name === "compare_tools") return <CompareCard output={output} />;
  if (name === "remember_user") {
    return (
      <div className="text-xs text-primary flex items-center gap-1.5">
        <Brain className="h-3.5 w-3.5" /> Remembered: <span className="italic">{output?.fact}</span>
      </div>
    );
  }
  return null;
}

type ToolRow = { i: number; name: string; url: string; category: string; section: string; why?: string };

function SearchCard({ output, onAskAbout }: { output: { query: string; results: ToolRow[] }; onAskAbout: (text: string) => void }) {
  const { results, query } = output;
  if (!results?.length) return <div className="text-xs text-muted-foreground italic">No matches for "{query}".</div>;
  return (
    <div className="border-y border-border min-w-0">
      <div className="px-3 py-2 text-[11px] uppercase tracking-widest text-muted-foreground bg-muted/40 flex items-start gap-1.5 break-words">
        <Search className="h-3.5 w-3.5" /> Found {results.length} for "{query}"
      </div>
      <ul className="divide-y divide-border">
        {results.map((r) => <ToolRowLi key={r.i} r={r} onAskAbout={onAskAbout} />)}
      </ul>
    </div>
  );
}

function ToolRowLi({ r, onAskAbout }: { r: ToolRow; onAskAbout: (text: string) => void }) {
  let domain = r.url;
  try { domain = new URL(r.url).hostname.replace(/^www\./, ""); } catch { /* Keep original URL. */ }
  return (
    <li className="py-4 min-w-0">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 items-start">
        <div className="min-w-0">
          <a href={r.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-sm text-primary hover:underline break-words">{r.name}</a>
          <p className="text-xs text-muted-foreground mt-1 break-words">{domain} · {r.category}</p>
        </div>
        <Button variant="outline" size="icon" asChild><a href={r.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${r.name}`} title={`Open ${r.name}`}><ExternalLink /></a></Button>
      </div>
      {r.why && <p className="text-sm text-muted-foreground leading-6 mt-2 break-words">{r.why}</p>}
      <div className="mt-2 flex flex-wrap gap-2 items-center">
        <span className="text-xs text-muted-foreground break-words">{r.section}</span>
        <Button variant="ghost" size="sm" className="text-xs h-9 text-muted-foreground" onClick={() => onAskAbout(`Tell me more about ${r.name}: ${r.url}`)}><Pin />Ask about this</Button>
      </div>
    </li>
  );
}

function RoadmapCardView({ output, onAskAbout }: {
  onAskAbout: (text: string) => void;
  output: {
    goal: string; title: string; totalMinutes: number;
    steps: Array<{ i: number; name: string; url: string; category: string; section: string; action: string; output: string; why: string; estMinutes: number }>;
  };
}) {
  const { title, totalMinutes, steps, goal } = output;
  const [completed, setCompleted] = useState<Set<number>>(new Set());
  const currentStep = steps?.findIndex((_, i) => !completed.has(i)) ?? -1;
  if (!steps?.length) return <p className="text-sm text-muted-foreground">No reliable roadmap found for this goal. Add a specific outcome or constraint.</p>;
  return (
    <div className="border-y border-border min-w-0">
      <div className="py-3 grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] gap-2">
        <div>
          <div className="text-xs text-muted-foreground flex items-start gap-1.5 break-words">
            <Map className="h-3.5 w-3.5" /> Roadmap · {goal}
          </div>
          <div className="font-semibold text-sm mt-0.5">{title}</div>
        </div>
        <div className="text-[11px] text-muted-foreground">{completed.size}/{steps.length} done · ~{totalMinutes} min</div>
      </div>
      <ol className="divide-y divide-border">
        {steps.map((s, i) => (
          <li key={`${s.i}-${i}`} className={`py-4 flex gap-3 ${i === currentStep ? "bg-accent/30" : ""}`}>
            <Button variant={completed.has(i) ? "default" : "outline"} size="icon"
              className="h-11 w-11 shrink-0 text-xs" aria-label={`Mark step ${i + 1} ${completed.has(i) ? "incomplete" : "complete"}`}
              aria-pressed={completed.has(i)} title={completed.has(i) ? "Mark incomplete" : "Mark complete"}
              onClick={() => setCompleted((current) => {
                const next = new Set(current);
                if (next.has(i)) next.delete(i); else next.add(i);
                return next;
              })}>
              {completed.has(i) ? <Check /> : i + 1}
            </Button>
            <div className="min-w-0 flex-1">
              <div className="text-xs text-muted-foreground mb-1">{completed.has(i) ? "Completed" : i === currentStep ? "Current step" : `Step ${i + 1}`}</div>
              <div className="text-sm leading-6 font-medium break-words">{s.action}</div>
              <div className="mt-1 flex items-baseline gap-2 flex-wrap text-xs">
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline inline-flex items-center gap-1 break-words">{s.name}<ExternalLink className="h-3 w-3 shrink-0" /></a>
                <span className="text-muted-foreground">{s.category}</span>
                <span className="ml-auto text-muted-foreground">~{s.estMinutes} min</span>
              </div>
              {s.why && <div className="mt-2 text-sm leading-6 text-muted-foreground break-words">Why: {s.why}</div>}
              {s.output && <div className="mt-1 text-sm leading-6 text-muted-foreground break-words">You'll have: {s.output}</div>}
              <Button variant="ghost" size="sm" className="mt-2 text-muted-foreground h-9" onClick={() => onAskAbout(`Help me with step ${i + 1}: ${s.action}. Tool: ${s.name}`)}><Pin />Ask about this step</Button>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function CategoriesCard({ output }: {
  output: { total: number; categories: Array<{ category: string; count: number; sections: Array<{ name: string; count: number }> }> };
}) {
  return (
    <div className="border-y border-border min-w-0">
      <div className="px-3 py-2 text-[11px] uppercase tracking-widest text-muted-foreground bg-muted/40 flex items-start gap-1.5 break-words">
        <LayoutGrid className="h-3.5 w-3.5" /> {output.categories.length} categories · {output.total.toLocaleString()} tools
      </div>
      <ul className="divide-y divide-border">
        {output.categories.map((c) => (
          <li key={c.category} className="p-3 text-xs">
            <div className="flex items-baseline gap-2">
              <span className="font-semibold text-sm">{c.category}</span>
              <span className="text-muted-foreground">{c.count.toLocaleString()}</span>
            </div>
            <div className="mt-1 flex flex-wrap gap-1 text-[11px] text-muted-foreground">
              {c.sections.slice(0, 8).map((s) => (
                <span key={s.name} className="px-1.5 py-0.5 rounded bg-muted">{s.name} · {s.count}</span>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function BrowseCard({ output, onAskAbout }: {
  onAskAbout: (text: string) => void;
  output: { category: string; section: string | null; totalInCategory: number; results: ToolRow[] };
}) {
  return (
    <div className="border-y border-border min-w-0">
      <div className="px-3 py-2 text-[11px] uppercase tracking-widest text-muted-foreground bg-muted/40 flex items-start gap-1.5 break-words">
        <BookOpen className="h-3.5 w-3.5" /> {output.category}{output.section ? ` · ${output.section}` : ""} · showing {output.results.length} of {output.totalInCategory}
      </div>
      <ul className="divide-y divide-border">
        {output.results.map((r) => <ToolRowLi key={r.i} r={r} onAskAbout={onAskAbout} />)}
      </ul>
    </div>
  );
}

function CompareCard({ output }: {
  output: { results: Array<{ query: string; found: boolean; i?: number; name?: string; url?: string; category?: string; section?: string }> };
}) {
  return (
    <div className="border-y border-border min-w-0">
      <div className="px-3 py-2 text-[11px] uppercase tracking-widest text-muted-foreground bg-muted/40 flex items-start gap-1.5 break-words">
        <Sparkles className="h-3.5 w-3.5" /> Compare · {output.results.length} tools
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border">
        {output.results.map((r, i) => (
          <div key={i} className="p-3 text-xs">
            {r.found ? (
              <>
                <a href={r.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-sm text-primary hover:underline">
                  {r.name}
                </a>
                <div className="text-muted-foreground mt-0.5">{r.section}</div>
                <div className="text-[10px] uppercase tracking-wider mt-1 text-muted-foreground">{r.category}</div>
                <div className="text-[11px] text-primary break-all mt-1">{r.url}</div>
              </>
            ) : (
              <div className="text-muted-foreground italic">"{r.query}" not in the directory.</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
