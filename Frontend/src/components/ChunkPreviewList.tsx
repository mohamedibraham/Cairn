import { useEffect, useState } from "react";
import type { Chunk } from "@/lib/view-models";

function CodeExcerpt({ code }: { code: string }) {
  const [html, setHtml] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { codeToHtml } = await import("shiki");
      const out = await codeToHtml(code, { lang: "python", theme: "github-dark-default" });
      if (!cancelled) setHtml(out);
    })().catch(() => setHtml(null));
    return () => {
      cancelled = true;
    };
  }, [code]);

  if (html) {
    return (
      <div
        className="overflow-auto text-xs [&_pre]:!bg-transparent [&_pre]:font-mono"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }
  return <pre className="overflow-auto font-mono text-xs text-muted-foreground">{code}</pre>;
}

/**
 * Chunk rendering pattern shared with the Source Trace Rail file-preview state:
 * page/line ref + excerpt, hairline card, mono metadata.
 */
export function ChunkPreviewList({
  chunks,
  code = false,
  emptyLabel = "No chunks for this version yet.",
}: {
  chunks: Chunk[];
  code?: boolean;
  emptyLabel?: string;
}) {
  if (chunks.length === 0) {
    return <p className="text-2xs text-muted-foreground">{emptyLabel}</p>;
  }
  return (
    <ol className="space-y-2">
      {chunks.map((c, i) => (
        <li key={c.id} className="rounded-md border border-border bg-background p-2">
          <div className="mb-1 flex items-center gap-2">
            <span className="font-mono text-2xs text-trace">[{i + 1}]</span>
            <span className="font-mono text-2xs text-muted-foreground">#{c.chunk_index}</span>
            <span className="ml-auto font-mono text-2xs text-muted-foreground">
              {c.page_or_line_ref}
            </span>
          </div>
          {code ? (
            <CodeExcerpt code={c.content_excerpt} />
          ) : (
            <p className="text-xs leading-relaxed text-muted-foreground">{c.content_excerpt}</p>
          )}
        </li>
      ))}
    </ol>
  );
}
