import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import type { MessageBlock } from "@/lib/chat-api";

type CodeBlockData = Extract<MessageBlock, { type: "code" }>;

export function CodeBlock({ block }: { block: CodeBlockData }) {
  const [html, setHtml] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { codeToHtml } = await import("shiki");
      const out = await codeToHtml(block.code, {
        lang: block.language,
        theme: "github-dark-default",
      });
      if (!cancelled) setHtml(out);
    })().catch(() => setHtml(null));
    return () => {
      cancelled = true;
    };
  }, [block.code, block.language]);

  const copy = () => {
    navigator.clipboard.writeText(block.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <figure className="my-3 overflow-hidden rounded-md border border-border bg-background">
      <figcaption className="flex items-center justify-between border-b border-border px-3 py-1.5">
        <span className="truncate text-xs font-medium">{block.filename ?? block.language}</span>
        <div className="flex items-center gap-2">
          <span className="font-mono text-2xs uppercase tracking-wider text-muted-foreground">
            {block.language}
          </span>
          <button
            onClick={copy}
            aria-label="Copy code"
            className="rounded-sm p-1 text-muted-foreground hover:bg-surface-raised hover:text-foreground"
          >
            {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
          </button>
        </div>
      </figcaption>
      {html ? (
        <div
          className="overflow-auto p-3 text-xs [&_pre]:!bg-transparent [&_pre]:font-mono"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : (
        <pre className="overflow-auto p-3 font-mono text-xs text-muted-foreground">
          {block.code}
        </pre>
      )}
    </figure>
  );
}