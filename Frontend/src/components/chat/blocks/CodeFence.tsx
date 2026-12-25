import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";

/** Syntax-highlighted code from a markdown fence (shiki is loaded lazily; plain <pre> until ready). */
export function CodeFence({ code, lang }: { code: string; lang?: string | undefined }) {
  const [html, setHtml] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { codeToHtml } = await import("shiki");
      const out = await codeToHtml(code, { lang: lang || "text", theme: "github-dark-default" });
      if (!cancelled) setHtml(out);
    })().catch(() => setHtml(null)); 
    return () => {
      cancelled = true;
    };
  }, [code, lang]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      /* clipboard unavailable */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <div dir="ltr" className="my-2 overflow-hidden rounded-md border border-border bg-background">
      <div className="flex items-center border-b border-border bg-surface px-2 py-1">
        <span className="font-mono text-2xs uppercase tracking-wider text-muted-foreground">{lang || "text"}</span>
        <button
          type="button"
          onClick={copy}
          className="ml-auto inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-2xs text-muted-foreground hover:bg-surface-raised hover:text-foreground"
        >
          {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      {html ? (
        <div
          className="overflow-auto p-3 text-xs [&_pre]:!bg-transparent [&_pre]:font-mono"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : (
        <pre className="overflow-auto p-3 font-mono text-xs text-muted-foreground">{code}</pre>
      )}
    </div>
  );
}
