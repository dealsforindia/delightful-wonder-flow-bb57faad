import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { ArrowLeft, ArrowRight, Check, ExternalLink, Link2, Loader2, RefreshCw, Search, Sparkles, X } from "lucide-react";
import { FmhyLayout } from "@/components/FmhyLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CategoryPicker } from "@/components/CategoryPicker";
import { searchToolsFn } from "@/lib/tools-data.functions";
import { BROWSE_PAGE_SIZE, lastPage, pageOffset, parseBrowseSearch, SORTS, type BrowseSearch, type Sort } from "@/lib/browse-state";
import type { Tool } from "@/lib/tools-data";

export const Route = createFileRoute("/browse")({
  validateSearch: parseBrowseSearch,
  head: () => ({ meta: [
    { title: "Browse all tools — Unlocked" },
    { name: "description", content: "Find tools by name, category or section across the complete Unlocked directory." },
    { property: "og:title", content: "Browse all Unlocked tools" },
    { property: "og:description", content: "Find tools by name, category or section across the complete directory." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: BrowseRoute,
});

function BrowseRoute() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/browse" });
  const runSearch = useServerFn(searchToolsFn);
  const [debouncedQ, setDebouncedQ] = useState(search.q ?? "");
  useEffect(() => {
    const id = setTimeout(() => setDebouncedQ(search.q ?? ""), 200);
    return () => clearTimeout(id);
  }, [search.q]);
  const { data, isPending, isFetching, isPlaceholderData, error, refetch } = useQuery({
    queryKey: ["tools-search", debouncedQ, search.cat ?? "", search.sort, search.page],
    queryFn: () => runSearch({ data: { q: debouncedQ, ...(search.cat ? { category: search.cat } : {}), sort: search.sort,
      limit: BROWSE_PAGE_SIZE, offset: pageOffset(search.page) } }),
    placeholderData: keepPreviousData, staleTime: 5 * 60 * 1000,
  });
  const results = data?.items ?? [];
  const total = data?.total ?? 0;
  const updating = isFetching || debouncedQ !== (search.q ?? "");
  const listRef = useRef<HTMLDivElement>(null);
  const filtersRef = useRef<HTMLDivElement>(null);
  const [scrollMargin, setScrollMargin] = useState(0);
  useLayoutEffect(() => {
    const node = listRef.current;
    if (!node) return;
    const measure = () => setScrollMargin(node.getBoundingClientRect().top + window.scrollY);
    measure();
    const observer = new ResizeObserver(measure);
    if (filtersRef.current) observer.observe(filtersRef.current);
    window.addEventListener("resize", measure);
    return () => { observer.disconnect(); window.removeEventListener("resize", measure); };
  }, [isPending, error]);
  const virtualizer = useWindowVirtualizer({
    count: results.length, estimateSize: () => 130, overscan: 8, scrollMargin,
    getItemKey: (index) => `${search.page}-${results[index]?.url ?? index}-${index}`,
  });
  useEffect(() => { virtualizer.measure(); }, [data]);
  const [copied, setCopied] = useState(false);
  const [shareError, setShareError] = useState(false);
  function update(params: Partial<BrowseSearch>, replace = false) {
    void navigate({ replace, search: (prev) => {
      const next = { ...prev, ...params };
      if (!next.q) delete next.q;
      if (!next.cat) delete next.cat;
      return next;
    } });
  }
  const clear = () => update({ q: "", cat: "", sort: "relevance", page: 1 });
  function changePage(page: number) {
    update({ page });
    filtersRef.current?.scrollIntoView({ block: "start" });
  }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true); setShareError(false);
      setTimeout(() => setCopied(false), 1600);
    } catch { setShareError(true); }
  }
  const pages = lastPage(total);
  return (
    <FmhyLayout>
      <div ref={filtersRef} className="scroll-mt-20">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 items-start">
          <div className="min-w-0"><h1 className="text-3xl sm:text-4xl font-bold">Browse tools</h1>
            <p className="text-sm text-muted-foreground mt-2">{data ? `${data.totalTools.toLocaleString()} entries` : "Unlocked directory"}</p></div>
          <Button variant="outline" size="icon" onClick={copyLink} aria-label="Copy search link" title={copied ? "Copied" : "Copy search link"}>{copied ? <Check /> : <Link2 />}</Button>
        </div>
        {copied && <p role="status" className="text-xs text-primary mt-2">Search link copied.</p>}
        {shareError && <p role="status" className="text-xs text-muted-foreground mt-2">Copy the page address to share this search.</p>}
        <div className="relative mt-5">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={search.q ?? ""} onChange={(event) => update({ q: event.target.value, page: 1 }, true)}
            aria-label="Search directory" placeholder="Search tools, names or sections…" className="h-12 pl-10 pr-12 text-base" />
          {search.q && <Button variant="ghost" size="icon" className="absolute right-1 top-1.5" aria-label="Clear search" onClick={() => update({ q: "", page: 1 })}><X /></Button>}
        </div>
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] gap-3 items-center">
          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center min-w-0">
            <CategoryPicker {...(search.cat ? { value: search.cat } : {})} onChange={(cat) => update({ cat, page: 1 })} />
            <Select value={search.sort} onValueChange={(value) => update({ sort: value as Sort, page: 1 })}>
              <SelectTrigger aria-label="Sort results" className="h-10 min-w-0 sm:w-40"><SelectValue /></SelectTrigger>
              <SelectContent>{SORTS.map((sort) => <SelectItem key={sort.value} value={sort.value}>{sort.label}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          {(search.q || search.cat || search.sort !== "relevance") && <Button variant="ghost" onClick={clear} className="justify-start sm:justify-center text-muted-foreground"><X />Clear filters</Button>}
        </div>
        <div role="status" aria-live="polite" className="mt-4 flex items-center gap-2 text-xs text-muted-foreground min-h-5">
          {updating && <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />}
          {error ? "Results unavailable" : isPending ? "Loading tools…" : updating ? "Updating results…" : `${total ? pageOffset(search.page) + 1 : 0}–${Math.min(pageOffset(search.page) + results.length, total)} of ${total.toLocaleString()} results`}
        </div>
      </div>
      {error ? <div role="alert" className="mt-6 border-t border-border py-6 space-y-3">
        <p className="text-sm text-destructive">Tools couldn't load. Please try again.</p>
        <Button variant="outline" onClick={() => void refetch()}><RefreshCw />Retry</Button>
      </div> : isPending ? <div className="py-8 space-y-4" aria-hidden="true">{[1, 2, 3, 4].map((i) => <div key={i} className="h-20 rounded-md bg-muted animate-pulse" />)}</div> :
        <div ref={listRef} aria-label="Tool results" aria-busy={updating} className={`mt-5 border-y border-border ${isPlaceholderData ? "opacity-60" : ""}`}>
          {!results.length ? <div className="py-10 text-sm space-y-3">
            <p className="text-muted-foreground">{search.page > pages ? "This results page is no longer available." : `No tools matched${search.q ? ` “${search.q}”` : ""}${search.cat ? ` in ${search.cat}` : ""}.`}</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => search.page > pages ? changePage(1) : clear()}>{search.page > pages ? "First page" : "Reset filters"}</Button>
              <Button variant="outline" asChild><Link to="/ai" search={search.q ? { q: search.q, mode: "search" } : { mode: "search" }}><Sparkles />Find tools</Link></Button>
            </div>
          </div> : <div className="relative w-full" style={{ height: `${virtualizer.getTotalSize()}px` }}>
            {virtualizer.getVirtualItems().map((item) => {
              const tool = results[item.index];
              if (!tool) return null;
              return <div key={item.key} ref={virtualizer.measureElement} data-index={item.index} className="absolute left-0 w-full" style={{ transform: `translateY(${item.start - scrollMargin}px)` }}>
                <ToolRow tool={tool} index={pageOffset(search.page) + item.index} />
              </div>;
            })}
          </div>}
        </div>}
      {!error && !isPending && total > 0 && <nav aria-label="Results pages" className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 mt-5">
        <Button variant="outline" aria-label="Previous results page" disabled={search.page <= 1 || updating} onClick={() => changePage(search.page - 1)}><ArrowLeft /><span className="hidden sm:inline">Previous</span></Button>
        <span className="text-xs text-muted-foreground text-center" aria-current="page">Page {search.page} of {pages}</span>
        <Button variant="outline" aria-label="Next results page" disabled={search.page >= pages || updating} onClick={() => changePage(search.page + 1)}><span className="hidden sm:inline">Next</span><ArrowRight /></Button>
      </nav>}
    </FmhyLayout>
  );
}

function ToolRow({ tool, index }: { tool: Tool; index: number }) {
  let domain = tool.url;
  try { domain = new URL(tool.url).hostname.replace(/^www\./, ""); } catch { /* Keep original URL. */ }
  return (
    <a href={tool.url} target="_blank" rel="noopener noreferrer" className="group grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 px-1 sm:px-3 py-4 border-b border-border hover:bg-accent/40 transition-colors">
      <div className="min-w-0">
        <div className="flex items-start gap-2"><span className="text-xs text-muted-foreground tabular-nums shrink-0 pt-1">{index + 1}.</span><span className="min-w-0 font-semibold group-hover:text-primary break-words">{/^[\s⭐★☆\u2060\u200b]+$/u.test(tool.name) ? domain : tool.name}</span></div>
        <p className="text-xs text-muted-foreground break-words mt-1">{domain} · {tool.category}</p>
        {tool.description && <p className="text-sm leading-6 text-muted-foreground mt-2">{tool.description}</p>}
        <div className="flex flex-wrap items-center gap-1.5 mt-2 text-xs text-muted-foreground">
          <span>{tool.section}</span>
          {tool.tags?.filter((tag) => tag !== "companion").slice(0, 4).map((tag) => <span key={tag} className="px-1.5 py-0.5 rounded border border-border">{tag}</span>)}
        </div>
      </div>
      <ExternalLink className="h-4 w-4 shrink-0 mt-1 text-muted-foreground group-hover:text-primary" aria-label="Opens in a new tab" />
    </a>
  );
}
