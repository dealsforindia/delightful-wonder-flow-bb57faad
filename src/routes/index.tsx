import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Sparkles, BookOpen } from "lucide-react";
import { FmhyLayout } from "@/components/FmhyLayout";
import { PAGES } from "@/lib/fmhy-pages";
import { getToolsCount } from "@/lib/tools-data.functions";
import { getIconscoutIcon } from "@/lib/iconscout.functions";
import { useState } from "react";
import { SearchEntry } from "@/components/SearchEntry";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Unlocked — the largest collection of free stuff on the internet" },
      { name: "description", content: "Unlocked — 26,000+ free tools, guides and resources across AI, streaming, gaming, learning, privacy, and more." },
      { property: "og:title", content: "Unlocked — the largest collection of free stuff on the internet" },
      { property: "og:description", content: "The largest collection of free stuff on the internet." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomeRoute,
});

function HomeRoute() {
  const [query, setQuery] = useState("");
  const fetchCount = useServerFn(getToolsCount);
  const { data: count } = useQuery({ queryKey: ["tools-count"], queryFn: () => fetchCount() });
  const main = PAGES.filter((p) => p.group === "main");
  const tools = PAGES.filter((p) => p.group === "tools");
  return (
    <FmhyLayout>
      <section className="text-center pt-4 pb-10 md:pt-6 md:pb-12 relative">
        <div className="mx-auto mb-5 h-14 w-14 rounded-full ring-2 ring-primary/60 overflow-hidden">
          <img src="/logo.jpg" alt="Unlocked" className="h-full w-full object-cover" />
        </div>
        <h1 className="text-4xl sm:text-6xl md:text-7xl font-black break-words fracture-title">
          <span className="ft-un">Un</span>
          <span className="relative inline-block">
            <span className="ft-locked">locked</span>
            <span className="ft-slice ft-slice-top" aria-hidden="true">locked</span>
            <span className="ft-slice ft-slice-bottom" aria-hidden="true">locked</span>
            <span className="ft-scanline" aria-hidden="true"></span>
          </span>
        </h1>

        <p className="mt-4 text-base text-muted-foreground max-w-xl mx-auto">
          Tools, guides & resources. Open to everyone.
        </p>
        <div className="mt-3 text-xs text-muted-foreground font-mono">
          [ {count?.toLocaleString() ?? "26,000+"} entries · {PAGES.length} pages ]
        </div>
        <div className="mt-6 mx-auto max-w-xl">
          <SearchEntry query={query} onQueryChange={setQuery} />
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-1">
          <Button variant="ghost" asChild><Link to="/browse" search={{ sort: "relevance", page: 1 }}>Browse all tools <ArrowRight /></Link></Button>
          <Button variant="ghost" asChild><Link to="/ai"><Sparkles /> AI</Link></Button>
          <Button variant="ghost" asChild><Link to="/$page" params={{ page: "beginners-guide" }}><BookOpen /> Guide</Link></Button>
        </div>
      </section>


      <section>
        <h2 className="text-sm uppercase tracking-widest text-muted-foreground mb-4">Or browse these pages</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {main.map((p) => <PageCard key={p.slug} p={p} />)}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-sm uppercase tracking-widest text-muted-foreground mb-4">Tool sections</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {tools.map((p) => <PageCard key={p.slug} p={p} />)}
        </div>
      </section>
    </FmhyLayout>
  );
}

function PageCard({ p }: { p: (typeof PAGES)[number] }) {
  const fetchIcon = useServerFn(getIconscoutIcon);
  const { data } = useQuery({
    queryKey: ["iconscout-3d", p.short],
    queryFn: () => fetchIcon({ data: { query: p.short, prefer3d: true } }),
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
  });
  const iconUrl = data?.url;
  const is3d = data?.asset === "3d" || data?.asset === "illustration";
  return (
    <Link
      to="/$page"
      params={{ page: p.slug }}
      className="group relative overflow-hidden rounded-lg border border-border bg-card hover:border-primary/60 transition-colors p-4 flex gap-3"
    >
      <span
        className="mt-0.5 shrink-0 h-12 w-12 rounded-lg grid place-items-center text-lg font-bold overflow-hidden"
        aria-hidden="true"
      >
        {iconUrl ? (
          <img
            src={iconUrl}
            alt=""
            className={
              is3d
                ? "h-12 w-12 object-contain transition-transform duration-300 group-hover:scale-105"
                : "h-7 w-7 object-contain icon-invert"
            }
            loading="lazy"
          />
        ) : (
          p.short.slice(0, 2).toUpperCase()
        )}
      </span>
      <div className="min-w-0">
        <div className="font-semibold group-hover:text-primary">
          {p.title}
        </div>
        <p className="text-sm text-muted-foreground line-clamp-2">{p.details}</p>
      </div>
    </Link>
  );
}
