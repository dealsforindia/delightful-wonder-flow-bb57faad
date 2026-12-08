import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import { ExternalLink } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function MarkdownView({ source }: { source: string }) {
  return (
    <article className="prose-fmhy">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSlug, [rehypeAutolinkHeadings, { behavior: "wrap" }]]}
        components={{
          a: ({ href, children, ...rest }) => {
            const external = href && /^https?:\/\//.test(href);
            return (
              <a
                {...rest}
                href={href}
                target={external ? "_blank" : undefined}
                rel={external ? "noopener noreferrer" : undefined}
                className="text-primary hover:underline inline-flex items-center gap-0.5"
              >
                {children}
                {external && <ExternalLink className="h-3 w-3 opacity-60" />}
              </a>
            );
          },
          h1: ({ children, ...rest }) => <h1 {...rest} className="scroll-mt-24 text-3xl md:text-4xl font-bold tracking-tight mt-8 mb-4 text-foreground">{children}</h1>,
          h2: ({ children, ...rest }) => <h2 {...rest} className="scroll-mt-24 text-2xl font-semibold tracking-tight mt-10 mb-3 pt-4 border-t border-border text-primary">{children}</h2>,
          h3: ({ children, ...rest }) => <h3 {...rest} className="scroll-mt-24 text-lg font-semibold mt-6 mb-2 text-foreground">{children}</h3>,
          ul: ({ children, ...rest }) => <ul {...rest} className="list-disc pl-6 space-y-2 my-4">{children}</ul>,
          ol: ({ children, ...rest }) => <ol {...rest} className="list-decimal pl-6 space-y-2 my-4">{children}</ol>,
          p: ({ children, ...rest }) => <p {...rest} className="my-3 leading-relaxed text-muted-foreground">{children}</p>,
          blockquote: ({ children, ...rest }) => (
            <blockquote {...rest} className="border-l-4 border-primary/70 bg-muted/60 rounded-r px-4 py-2 my-4 text-sm">{children}</blockquote>
          ),
          code: ({ children, ...rest }) => <code {...rest} className="px-1.5 py-0.5 rounded bg-muted text-[0.85em] font-mono text-primary">{children}</code>,
          hr: () => <hr className="my-8 border-border" />,
          img: ({ src, alt }) => <img src={src} alt={alt} loading="lazy" className="rounded-lg my-4" />,
        }}
      >
        {source}
      </ReactMarkdown>
    </article>
  );
}

export function TableOfContents({ source, mobile = false }: { source: string; mobile?: boolean }) {
  const navRef = useRef<HTMLElement>(null);
  const [items, setItems] = useState<Array<{ id: string; text: string; level: number }>>([]);
  const [active, setActive] = useState<string>("");

  useEffect(() => {
    const collect = () => {
      setActive("");
      const hs = Array.from(navRef.current?.closest(".wiki-page")?.querySelectorAll<HTMLHeadingElement>(".prose-fmhy h2, .prose-fmhy h3") ?? []);
      setItems(hs.map((h) => ({ id: h.id, text: h.textContent || "", level: h.tagName === "H2" ? 2 : 3 })));
    };
    collect();
    const t = setTimeout(collect, 400);
    return () => clearTimeout(t);
  }, [source]);

  useEffect(() => {
    if (items.length === 0) return;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-80px 0px -70% 0px" },
    );
    for (const it of items) {
      const el = document.getElementById(it.id);
      if (el) obs.observe(el);
    }
    return () => obs.disconnect();
  }, [items]);

  if (items.length === 0) return <nav ref={navRef} aria-label="On this page" />;
  if (mobile) return (
    <nav ref={navRef} aria-label="On this page" className="mb-6 xl:hidden">
      <Select value={active || undefined} onValueChange={(id) => {
        setActive(id);
        const heading = document.getElementById(id);
        heading?.scrollIntoView({ block: "start" });
        if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
        window.history.replaceState(null, "", `#${id}`);
      }}>
        <SelectTrigger aria-label="On this page" className="h-11 w-full bg-background"><SelectValue placeholder="On this page" /></SelectTrigger>
        <SelectContent>{items.map((h) => <SelectItem key={h.id} value={h.id} className={h.level === 3 ? "pl-6" : ""}>{h.text}</SelectItem>)}</SelectContent>
      </Select>
    </nav>
  );
  return (
    <nav ref={navRef} aria-label="On this page" className="sticky top-20 text-sm">
      <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">On this page</div>
      <ul className="space-y-1 max-h-[70vh] overflow-auto pr-2">
        {items.map((h) => (
          <li key={h.id} className={h.level === 3 ? "pl-3" : ""}>
            <a
              href={`#${h.id}`}
              aria-current={active === h.id ? "location" : undefined}
              className={`block py-1.5 hover:text-primary transition-colors ${active === h.id ? "text-primary font-medium" : "text-muted-foreground"}`}
            >
              {h.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
