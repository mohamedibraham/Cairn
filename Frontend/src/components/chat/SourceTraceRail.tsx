import { ArrowLeft } from "lucide-react";
import type { Chunk, FileItem } from "@/lib/view-models";
import { citationNumber, type ChatMessage, type RichCitation } from "@/lib/chat-api";
import { citationSource } from "@/lib/adapters";
import { useWorkspace } from "@/lib/workspace-context";
import { useFileDetail } from "@/lib/queries";
import { isActive, useTrace } from "./TraceHoverContext";

const TYPE_LABEL: Record<FileItem["type"], string> = { pdf: "PDF", txt: "TXT", python: "PY" };

function refNumber(ref: string) {
  return Number.parseInt(ref.replace(/\D+/g, ""), 10) || null;
}

export function sourceLabel(file: FileItem, chunk: Chunk) {
  const n = refNumber(chunk.page_or_line_ref);
  if (n === null) return TYPE_LABEL[file.type];
  const unit = file.type === "pdf" ? "Page" : "Line";
  return `${TYPE_LABEL[file.type]} · ${unit} ${n}`;
}

const clip = (t: string) => (t.length > 360 ? `${t.slice(0, 360)}…` : t);

/** Neighbouring chunks of the cited one (real text from the file's chunk preview). */
function useNeighbours(c: RichCitation | undefined) {
  const { workspaceId, projectId } = useWorkspace();
  const detail = useFileDetail(workspaceId, projectId, c?.file_id);
  const chunks = detail.data?.chunks ?? [];
  const i = c ? chunks.findIndex((x) => x.id === c.chunk_id) : -1;
  return {
    prev: i > 0 ? chunks[i - 1] : undefined,
    next: i >= 0 ? chunks[i + 1] : undefined,
    loading: detail.isLoading,
  };
}

function LineViewer({ citation, prev, next }: { citation: RichCitation; prev?: Chunk | undefined; next?: Chunk | undefined }) {
  const start = citation.line_start;
  const lines = citation.excerpt.split("\n");
  return (
    <div className="overflow-auto rounded-md border border-border bg-background font-mono text-xs">
      {prev && (
        <div className="whitespace-pre-wrap border-l-2 border-transparent px-2 py-1 text-muted-foreground">
          {clip(prev.content_excerpt)}
        </div>
      )}
      {lines.map((text, i) => (
        <div
          key={i}
          className="flex gap-3 border-l-2 border-trace bg-trace/10 px-2 py-1 text-foreground"
        >
          <span className="w-8 shrink-0 select-none text-right opacity-60">{start !== null ? start + i : ""}</span>
          <span className="whitespace-pre-wrap">{text}</span>
        </div>
      ))}
      {next && (
        <div className="whitespace-pre-wrap border-l-2 border-transparent px-2 py-1 text-muted-foreground">
          {clip(next.content_excerpt)}
        </div>
      )}
    </div>
  );
}

function PdfViewer({ citation, prev, next }: { citation: RichCitation; prev?: Chunk | undefined; next?: Chunk | undefined }) {
  return (
    <div className="rounded-md border border-border bg-background p-4">
      {citation.page_number !== null && (
        <div className="mb-3 font-mono text-2xs uppercase tracking-wider text-muted-foreground">
          Page {citation.page_number}
        </div>
      )}
      <div className="space-y-2 text-xs leading-relaxed text-muted-foreground">
        {prev && <p>{clip(prev.content_excerpt)}</p>}
        <p className="rounded-sm border-l-2 border-trace bg-trace/10 px-2 py-1 text-foreground">{citation.excerpt}</p>
        {next && <p>{clip(next.content_excerpt)}</p>}
      </div>
    </div>
  );
}

function SourceViewer({ citationId, messages }: { citationId: string; messages: ChatMessage[] }) {
  const ctx = useTrace();
  let found: { n: number; citation: RichCitation } | null = null;
  for (const m of messages) {
    const c = m.citations.find((x) => x.id === citationId);
    if (c) found = { n: citationNumber(c, m.citations), citation: c };
  }
  const { prev, next } = useNeighbours(found?.citation);
  return (
    <div className="flex-1 space-y-3 overflow-auto p-3">
      <button
        type="button"
        onClick={ctx.clear}
        className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3" /> All sources
      </button>
      {!found ? (
        <p className="text-2xs text-muted-foreground">This source is no longer available.</p>
      ) : (
        (() => {
          const { file, chunk } = citationSource(found.citation);
          return (
            <>
              <div className="flex items-center gap-2">
                <span className="font-mono text-2xs text-trace">[{found.n}]</span>
                <span className="truncate text-xs font-medium">{file.name}</span>
                <span className="ml-auto shrink-0 font-mono text-2xs text-muted-foreground">
                  {sourceLabel(file, chunk)}
                </span>
              </div>
              {file.type === "pdf" ? (
                <PdfViewer citation={found.citation} prev={prev} next={next} />
              ) : (
                <LineViewer citation={found.citation} prev={prev} next={next} />
              )}
            </>
          );
        })()
      )}
    </div>
  );
}

export function SourceTraceRail({ messages }: { messages: ChatMessage[] }) {
  const ctx = useTrace();
  const assistant = messages.filter((m) => m.role === "assistant");

  return (
    <aside className="flex h-full min-h-0 flex-col border-l border-border bg-surface">
      <div className="border-b border-border px-3 py-2 text-2xs uppercase tracking-wider text-muted-foreground">
        {ctx.sticky ? "Source viewer" : "Source trace"}
      </div>
      {ctx.sticky ? (
        <SourceViewer citationId={ctx.sticky} messages={messages} />
      ) : (
        <div className="flex-1 space-y-4 overflow-auto p-3">
          {assistant.map((m) => (
            <div key={m.id}>
              <div className="mb-1.5 truncate font-mono text-2xs text-muted-foreground">
                {m.content.slice(0, 48)}…
              </div>
              {m.citations.length === 0 ? (
                <p className="rounded-md border border-dashed border-border px-2 py-1.5 text-2xs text-muted-foreground">
                  No sources for this response.
                </p>
              ) : (
                <ol className="space-y-2">
                  {m.citations.map((mc) => {
                    const { file, chunk } = citationSource(mc);
                    const active = isActive(ctx, mc.id);
                    return (
                      <li
                        key={mc.id}
                        data-rail-id={mc.id}
                        onMouseEnter={() => ctx.setHover(mc.id)}
                        onMouseLeave={() => ctx.setHover(null)}
                        onClick={() => ctx.select(mc.id)}
                        className={`cursor-pointer rounded-md border p-2 transition-colors ${
                          active
                            ? "border-trace bg-trace/5 animate-pulse-trace"
                            : "border-border bg-background hover:bg-surface-raised"
                        }`}
                      >
                        <div className="mb-1 flex items-center gap-2">
                          <span className="font-mono text-2xs text-trace">[{citationNumber(mc, m.citations)}]</span>
                          <span className="truncate text-xs font-medium hover:underline">{file.name}</span>
                          <span className="ml-auto shrink-0 font-mono text-2xs text-muted-foreground">
                            {sourceLabel(file, chunk)}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-muted-foreground">{chunk.content_excerpt}</p>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          ))}
          {assistant.length === 0 && (
            <p className="text-2xs text-muted-foreground">No sources for this response.</p>
          )}
        </div>
      )}
    </aside>
  );
}
