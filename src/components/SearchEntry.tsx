import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Map, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Mode = "directory" | "search" | "roadmap";

export function SearchEntry({ query, onQueryChange, onDone, autoFocus = false }: {
  query: string;
  onQueryChange: (value: string) => void;
  onDone?: () => void;
  autoFocus?: boolean;
}) {
  const [mode, setMode] = useState<Mode>("directory");
  const navigate = useNavigate();
  const modes = [
    { value: "directory", label: "Search", icon: Search },
    { value: "search", label: "Find tools", icon: Sparkles },
    { value: "roadmap", label: "Roadmap", icon: Map },
  ] as const;

  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      const q = query.trim();
      if (q.length < (mode === "directory" ? 1 : 3)) return;
      if (mode === "directory") void navigate({ to: "/browse", search: { q, sort: "relevance", page: 1 } });
      else void navigate({ to: "/ai", search: { q, mode } });
      onDone?.();
    }} className="w-full text-left">
      <div className="grid grid-cols-3 gap-1 mb-3" aria-label="Search mode">
        {modes.map(({ value, label, icon: Icon }) => (
          <Button key={value} type="button" variant={mode === value ? "secondary" : "ghost"}
            aria-pressed={mode === value} onClick={() => setMode(value)}
            className={`h-10 px-1 sm:px-3 text-xs sm:text-sm ${mode === value ? "text-primary border border-border" : "text-muted-foreground"}`}>
            <Icon />{label}
          </Button>
        ))}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 items-center">
        <Input value={query} onChange={(event) => onQueryChange(event.target.value)} autoFocus={autoFocus}
          aria-label="Search tools or describe your goal"
          placeholder={mode === "roadmap" ? "What do you want to achieve?" : "What are you looking for?"}
          className="h-12 min-w-0 bg-card text-base" />
        <Button type="submit" size="icon" className="h-12 w-12" aria-label={`Submit ${modes.find((item) => item.value === mode)?.label ?? "search"}`}
          disabled={query.trim().length < (mode === "directory" ? 1 : 3)}><ArrowRight /></Button>
      </div>
    </form>
  );
}