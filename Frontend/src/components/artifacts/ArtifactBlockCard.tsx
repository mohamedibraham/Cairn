import type { ReactNode } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { downloadContent } from "@/lib/artifact-content";
import type { ArtifactContent } from "@/lib/artifact-content-types";
import { SummaryBody } from "@/components/chat/blocks/SummaryBlock";
import { ChartBody } from "@/components/chat/blocks/ChartBlock";
import { DiagramBody } from "@/components/chat/blocks/DiagramBlock";
import { KeywordsBody } from "@/components/chat/blocks/KeywordsBlock";
import { QuizBody } from "@/components/chat/blocks/QuizBlock";
import { McqBody } from "@/components/chat/blocks/McqBlock";
import { FlashcardsBody } from "@/components/chat/blocks/FlashcardsBlock";

export function ArtifactBody({
  content,
  height = "h-64",
  renderCitation,
}: {
  content: ArtifactContent;
  height?: string;
  renderCitation?: (n: number) => ReactNode;
}) {
  switch (content.type) {
    case "chart":
      return <div className={height}><ChartBody content={content} /></div>;
    case "diagram":
      return <div className={height}><DiagramBody content={content} /></div>;
    case "summary":
      return <SummaryBody content={content} renderCitation={renderCitation} />;
    case "keywords":
      return <KeywordsBody content={content} />;
    case "quiz":
      return <QuizBody content={content} />;
    case "mcq":
      return <McqBody content={content} />;
    case "flashcards":
      return <FlashcardsBody content={content} />;
  }
}


export function ArtifactBlockCard({
  title,
  content,
  caption,
  height,
  renderCitation,
}: {
  title: string;
  content: ArtifactContent;
  caption?: string;
  height?: string;
  
  renderCitation?: (n: number) => ReactNode;
}) {
  return (
    <figure className="my-3 rounded-md border border-border bg-surface p-3">
      <figcaption className="mb-2 flex items-center gap-2">
        <span className="truncate text-xs font-medium">{title}</span>
        <span className="ml-auto shrink-0 rounded-sm border border-border px-1.5 py-0.5 font-mono text-2xs uppercase tracking-wider text-muted-foreground">
          {content.type}
        </span>
        <button
          aria-label={`Download ${title}`}
          onClick={() => toast.success(`Downloaded ${downloadContent(title, content)}`)}
          className="shrink-0 rounded-sm border border-border p-1 text-muted-foreground hover:bg-surface-raised hover:text-foreground"
        >
          <Download className="size-3" />
        </button>
      </figcaption>
      <ArtifactBody content={content} height={height} renderCitation={renderCitation} />
      {caption && <p className="mt-2 text-2xs text-muted-foreground">{caption}</p>}
    </figure>
  );
}
