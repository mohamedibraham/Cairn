import type { ReactNode } from "react";
import type { SummaryContent } from "@/lib/artifact-content-types";
import { MarkdownText } from "./MarkdownText";

export function SummaryBody({
  content,
  renderCitation,
}: {
  content: SummaryContent;
  renderCitation?: (n: number) => ReactNode;
}) {
  return (
    <div className="max-w-none text-sm leading-relaxed text-foreground">
      <MarkdownText
        text={content.body}
        renderCitation={
          renderCitation ??
          
          ((n) => (
            <span className="mx-0.5 inline-flex items-center rounded-sm border border-border px-1 font-mono text-2xs text-muted-foreground">
              [{n}]
            </span>
          ))
        }
      />
    </div>
  );
}
