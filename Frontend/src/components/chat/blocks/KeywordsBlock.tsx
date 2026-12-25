import type { KeywordsContent } from "@/lib/artifact-content-types";

export function KeywordsBody({ content }: { content: KeywordsContent }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {content.items.map((k) => (
        <span
          key={k.term}
          title={k.definition}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 font-mono text-2xs"
          style={{ opacity: 0.5 + (k.weight ?? 1) * 0.5 }}
        >
          <span className="flex flex-col">
            <span>{k.term}</span>
            {k.definition && (
              <span className="max-w-[28ch] truncate font-sans text-2xs normal-case text-muted-foreground">
                {k.definition}
              </span>
            )}
          </span>
          {k.weight !== undefined && (
            <span className="text-muted-foreground">{k.weight.toFixed(2)}</span>
          )}
        </span>
      ))}
    </div>
  );
}
