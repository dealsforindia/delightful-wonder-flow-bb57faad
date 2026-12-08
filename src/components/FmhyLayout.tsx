import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Menu, Search, Sparkles, Sun, Moon, BookOpen, LayoutGrid, ArrowUpRight } from "lucide-react";
import { PAGES } from "@/lib/fmhy-pages";
import { searchContent } from "@/lib/content-search";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { SearchEntry } from "@/components/SearchEntry";

export function FmhyLayout({ children, aside, workspace = false }: { children: ReactNode; aside?: ReactNode; workspace?: boolean }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [q, setQ] = useState("");
  const [navOpen, setNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [dark, setDark] = useState(false);
  useEffect(() => { setNavOpen(false); setSearchOpen(false); setQ(""); }, [pathname]);
  useEffect(() => {
    const saved = localStorage.getItem("unlocked-theme");
    const isDark = saved ? saved === "dark" : true;
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);
  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("unlocked-theme", next ? "dark" : "light");
  }
  const sectionHits = useMemo(() => q.trim().length >= 2 ? searchContent(q, 6) : [], [q]);
  const filtered = q.trim() ? PAGES.filter((p) => `${p.title} ${p.short} ${p.details}`.toLowerCase().includes(q.toLowerCase())).slice(0, 6) : [];
  const closeSearch = () => { setSearchOpen(false); setQ(""); };
  const navClass = "inline-flex h-9 items-center gap-2 px-3 rounded-md text-sm text-muted-foreground hover:bg-accent hover:text-foreground";
  const activeClass = " bg-accent text-foreground font-semibold";
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:bg-background focus:p-3">Skip to content</a>
      <header className="sticky top-0 z-40 bg-header backdrop-blur-xl border-b border-border">
        <div className="mx-auto max-w-[1400px] px-4 md:px-6 h-14 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
          <div className="min-w-0 flex items-center gap-3">
            <Link to="/" aria-label="Unlocked home" className="min-w-0 inline-flex items-center gap-2 font-bold text-base shrink-0">
              <img src="/logo.jpg" alt="" className="h-7 w-7 rounded-full ring-1 ring-primary object-cover" />
              <span className="hidden min-[360px]:inline">Unlocked<span className="text-primary">.</span></span>
            </Link>
            <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1 ml-3">
              <Link to="/browse" search={{ sort: "relevance", page: 1 }} aria-current={pathname === "/browse" ? "page" : undefined} className={navClass + (pathname === "/browse" ? activeClass : "")}><LayoutGrid className="h-4 w-4" /> Browse</Link>
              <Link to="/ai" aria-current={pathname === "/ai" ? "page" : undefined} className={navClass + (pathname === "/ai" ? activeClass : "")}><Sparkles className="h-4 w-4" /> AI</Link>
              <Link to="/$page" params={{ page: "beginners-guide" }} aria-current={pathname === "/beginners-guide" ? "page" : undefined} className={navClass + (pathname === "/beginners-guide" ? activeClass : "")}><BookOpen className="h-4 w-4" /> Guide</Link>
            </nav>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="h-9 w-9 md:w-40 md:justify-start p-0 md:px-3 text-muted-foreground" aria-label="Open search"><Search /><span className="hidden md:inline">Search</span></Button>
              </DialogTrigger>
              <DialogContent aria-describedby={undefined} className="max-w-2xl w-[calc(100%-2rem)] rounded-lg max-h-[calc(100dvh-2rem)] flex flex-col p-4 sm:p-6">
                <DialogTitle>Find your next tool</DialogTitle>
                <SearchEntry query={q} onQueryChange={setQ} onDone={closeSearch} autoFocus />
                <div className="min-h-0 overflow-y-auto space-y-5">
                  {sectionHits.length > 0 && <section>
                    <h2 className="text-xs text-muted-foreground mb-2">Sections</h2>
                    <div className="space-y-1">{sectionHits.map((h, i) => (
                      <a key={`${h.pageSlug}-${h.anchor}-${i}`} href={`/${h.pageSlug}#${h.anchor}`} onClick={closeSearch} className="block rounded-md px-3 py-2 hover:bg-accent">
                        <span className="text-xs text-muted-foreground">{h.pageTitle}</span>
                        <span className="block font-medium text-sm">{h.heading}</span>
                        <span className="block text-xs text-muted-foreground line-clamp-2 mt-1">{h.snippet}</span>
                      </a>
                    ))}</div>
                  </section>}
                  {filtered.length > 0 && <section>
                    <h2 className="text-xs text-muted-foreground mb-2">Pages</h2>
                    <div className="grid sm:grid-cols-2 gap-1">{filtered.map((p) => (
                      <Link key={p.slug} to="/$page" params={{ page: p.slug }} onClick={closeSearch} className="block p-3 rounded-md hover:bg-accent">
                        <span className="text-sm font-medium">{p.title}</span><span className="block text-xs text-muted-foreground mt-1 line-clamp-2">{p.details}</span>
                      </Link>
                    ))}</div>
                  </section>}
                </div>
              </DialogContent>
            </Dialog>
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} title={dark ? "Switch to light mode" : "Switch to dark mode"}>{dark ? <Sun /> : <Moon />}</Button>
            <Dialog open={navOpen} onOpenChange={setNavOpen}>
              <DialogTrigger asChild><Button variant="ghost" size="icon" aria-label="Open menu" title="Menu"><Menu /></Button></DialogTrigger>
              <DialogContent aria-describedby={undefined} className="left-0 top-0 translate-x-0 translate-y-0 h-dvh w-[min(320px,90vw)] max-w-none rounded-none sm:rounded-none flex flex-col p-4">
                <DialogTitle className="pb-4 border-b border-border">Unlocked</DialogTitle>
                <nav aria-label="Main menu" className="grid grid-cols-2 gap-2">
                  <Button variant="outline" asChild><Link to="/browse" search={{ sort: "relevance", page: 1 }} onClick={() => setNavOpen(false)}><LayoutGrid />Browse</Link></Button>
                  <Button variant="outline" asChild><Link to="/ai" onClick={() => setNavOpen(false)}><Sparkles />AI</Link></Button>
                </nav>
                <div className="min-h-0 flex-1 overflow-y-auto"><SideNav pathname={pathname} onNavigate={() => setNavOpen(false)} /></div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>
      <div className={`mx-auto max-w-[1400px] px-4 md:px-6 grid grid-cols-1 md:grid-cols-[200px_minmax(0,1fr)] gap-6 md:gap-8 ${workspace ? "py-3 md:py-5" : "py-6 md:py-8"} ${aside ? "xl:grid-cols-[200px_minmax(0,1fr)_220px]" : ""}`}>
        <aside className="hidden md:block"><SideNav pathname={pathname} /></aside>
        <main id="main-content" className="min-w-0" tabIndex={-1}>{children}</main>
        {aside && <aside className="hidden xl:block">{aside}</aside>}
      </div>
      {!workspace && <footer className="border-t border-border mt-10 py-6 text-center text-xs text-muted-foreground">Unlocked · Open to everyone.</footer>}
    </div>
  );
}

function SideNav({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  const groups: Array<[string, typeof PAGES]> = [
    ["Explore", PAGES.filter((p) => p.group === "main")],
    ["Tools", PAGES.filter((p) => p.group === "tools")],
    ["More", PAGES.filter((p) => p.group === "meta")],
  ];
  return (
    <nav aria-label="Directory pages" className="text-sm space-y-5 md:sticky md:top-20 md:max-h-[calc(100dvh-6rem)] md:overflow-y-auto md:pr-2">
      {groups.map(([label, items]) => (
        <div key={label}><div className="text-xs text-muted-foreground mb-2 px-2">{label}</div>
          <ul className="space-y-0.5">{items.map((p) => {
            const active = !p.href && pathname === `/${p.slug}`;
            const cls = `flex items-center gap-2 px-2 py-2 rounded-md border-l-2 transition-colors ${active ? "bg-accent border-primary text-foreground font-medium" : "border-transparent text-muted-foreground hover:text-foreground hover:bg-accent/60"}`;
            return <li key={p.slug}>{p.href ? <a href={p.href} onClick={onNavigate} className={cls}>{p.title}<ArrowUpRight className="h-3 w-3 ml-auto shrink-0" /></a> :
              <Link to="/$page" params={{ page: p.slug }} onClick={onNavigate} aria-current={active ? "page" : undefined} className={cls}>{p.title}</Link>}</li>;
          })}</ul>
        </div>
      ))}
    </nav>
  );
}
