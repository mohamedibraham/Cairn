import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import type { ArtifactType, MessageCitation } from "@/lib/view-models";
import { findCitation, type ChatMessage, type MessageBlock, type RichCitation } from "@/lib/chat-api";
import { useTrace, isActive } from "./TraceHoverContext";
import { useWorkspace } from "@/lib/workspace-context";
import { useMembers } from "@/lib/queries";
import { useProfile } from "@/lib/profile-store";
import { MessageActions } from "./MessageActions";
import { ArtifactBlockCard } from "@/components/artifacts/ArtifactBlockCard";
import { CodeBlock } from "./blocks/CodeBlock";
import { MarkdownText } from "./blocks/MarkdownText";

function CitationChip({
  n,
  citation,
  ctx,
}: {
  n: number;
  citation: MessageCitation;
  ctx: ReturnType<typeof useTrace>;
}) {
  const active = isActive(ctx, citation.id);
  return (
    <span
      data-marker-id={citation.id}
      onMouseEnter={() => ctx.setHover(citation.id)}
      onMouseLeave={() => ctx.setHover(null)}
      role="button"
      tabIndex={0}
      aria-label={`Open source ${n}`}
      onClick={(e) => {
        e.stopPropagation();
        ctx.select(citation.id);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          ctx.select(citation.id);
        }
      }}
      className={`mx-0.5 inline-flex cursor-pointer items-center rounded-sm border px-1 py-0 font-mono text-2xs text-trace transition-colors ${
        active ? "border-trace bg-trace/10 animate-pulse-trace" : "border-trace/40 hover:bg-trace/10"
      }`}
    >
      [{n}]
    </span>
  );
}

function MismatchCard({
  block,
  busy,
  onGenerate,
}: {
  block: Extract<MessageBlock, { type: "mismatch" }>;
  busy: boolean;
  onGenerate: (type: ArtifactType) => void;
}) {
  return (
    <div className="rounded-md border border-border bg-surface/40 p-3">
      <div className="mb-1 font-mono text-2xs uppercase tracking-wider text-warning">
        {block.requested} not a fit
      </div>
      <p className="text-xs text-muted-foreground">{block.reason}</p>
      {block.alternatives.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-2xs uppercase tracking-wider text-muted-foreground">
            try instead
          </span>
          {block.alternatives.map((t) => (
            <button
              key={t}
              type="button"
              disabled={busy}
              onClick={() => onGenerate(t)}
              className="rounded-sm border border-border px-2 py-0.5 font-mono text-2xs uppercase tracking-wider hover:border-primary/60 hover:text-primary disabled:opacity-40"
            >
              {t}
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={() => onGenerate(block.requested)}
        className="mt-2 inline-flex items-center gap-1.5 text-xs text-primary hover:underline disabled:opacity-40"
      >
        {busy && <Loader2 className="size-3 animate-spin" />}
        Generate {block.requested} anyway
      </button>
    </div>
  );
}

function Block({
  block,
  citations,
  ctx,
  busy,
  onGenerate,
  plain,
}: {
  block: MessageBlock;
  plain: boolean;
  citations: RichCitation[];
  ctx: ReturnType<typeof useTrace>;
  busy: boolean;
  onGenerate: (type: ArtifactType) => void;
}) {
  if (block.type === "text") {
    if (plain)
      return (
        <p dir="auto" className="whitespace-pre-wrap">
          {block.text}
        </p>
      );
    return (
      <MarkdownText
        text={block.text}
        renderCitation={(n) => {
          const c = findCitation(citations, n);
          return c ? <CitationChip n={n} citation={c} ctx={ctx} /> : null;
        }}
      />
    );
  }
  if (block.type === "artifact")
    return (
      <ArtifactBlockCard
        title={block.title}
        content={block.content}
        {...(block.caption ? { caption: block.caption } : {})}
      />
    );
  if (block.type === "mismatch")
    return <MismatchCard block={block} busy={busy} onGenerate={onGenerate} />;
  return <CodeBlock block={block} />;
}


export function MessageThread({
  messages,
  pendingAssistant,
  regeneratingId,
  onRegenerate,
  onSaveArtifact,
  onGenerateType,
  generatingId,
}: {
  messages: ChatMessage[];
  pendingAssistant: boolean;
  regeneratingId: string | null;
  onRegenerate: (id: string) => void;
  onSaveArtifact: (id: string) => void;
  onGenerateType: (messageId: string, type: ArtifactType) => void;
  generatingId: string | null;
}) {
  const ctx = useTrace();
  const { workspaceId } = useWorkspace();
  const profile = useProfile();
  // Sender names only matter once a workspace is shared with more than one person.
  const multiMember = (useMembers(workspaceId).data?.length ?? 0) > 1;
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [connector, setConnector] = useState<string | null>(null);

  const activeId = ctx.active ?? ctx.sticky;
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (!pendingAssistant) return setPhase(0);
    const t = setTimeout(() => setPhase(1), 900);
    return () => clearTimeout(t);
  }, [pendingAssistant]);

  useLayoutEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, pendingAssistant]);

  useLayoutEffect(() => {
    if (!activeId || !containerRef.current) {
      setConnector(null);
      return;
    }
    const container = containerRef.current;
    const marker = container.querySelector<HTMLElement>(`[data-marker-id="${activeId}"]`);
    const rail = document.querySelector<HTMLElement>(`[data-rail-id="${activeId}"]`);
    if (!marker || !rail) {
      setConnector(null);
      return;
    }
    const cRect = container.getBoundingClientRect();
    const mRect = marker.getBoundingClientRect();
    const rRect = rail.getBoundingClientRect();
    const x1 = mRect.right - cRect.left;
    const y1 = mRect.top + mRect.height / 2 - cRect.top;
    const x2 = cRect.right - cRect.left;
    const y2 = rRect.top + rRect.height / 2 - cRect.top;
    const cx = (x1 + x2) / 2;
    setConnector(`M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`);
  }, [activeId]);

  return (
    <div ref={containerRef} className="relative flex h-full min-h-0 flex-col bg-background">
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-auto px-6 py-6">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`animate-msg-in flex ${m.role === "user" ? "justify-end" : "justify-start w-full"}`}
          >
            <div className={`group ${m.role === "user" ? "max-w-[72ch]" : "w-full max-w-4xl"}`}>
              <div className="mb-1 font-mono text-2xs uppercase tracking-wider text-muted-foreground">
                {m.role}
                {multiMember && (
                  <span className="ml-2 normal-case tracking-normal text-foreground/70">
                    {m.sender_name ?? (m.role === "user" ? profile.name : "Assistant")}
                  </span>
                )}
              </div>
              <div className="space-y-2 text-sm leading-relaxed">
                {m.blocks.map((b, i) => (
                  <Block
                    key={i}
                    block={b}
                    plain={m.role === "user"}
                    citations={m.citations}
                    ctx={ctx}
                    busy={generatingId === m.id}
                    onGenerate={(t) => onGenerateType(m.id, t)}
                  />
                ))}
              </div>
              {m.role === "assistant" && (
                <MessageActions
                  content={m.content}
                  regenerating={regeneratingId === m.id}
                  onRegenerate={() => onRegenerate(m.id)}
                  onSaveArtifact={() => onSaveArtifact(m.id)}
                />
              )}
            </div>
          </div>
        ))}

        {pendingAssistant && (
          <div className="animate-msg-in flex justify-start">
            <div className="max-w-[72ch]">
              <div className="mb-1 font-mono text-2xs uppercase tracking-wider text-muted-foreground">
                assistant
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin text-trace" />
                <span className="text-xs">{phase === 0 ? "Searching project sources..." : "Generating answer..."}</span>
              </div>
              <div className="mt-2 space-y-1.5">
                <div className="h-2 w-64 animate-pulse rounded-sm bg-surface-raised" />
                <div className="h-2 w-48 animate-pulse rounded-sm bg-surface-raised" />
              </div>
            </div>
          </div>
        )}
      </div>

      {connector && (
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden
          style={{ transition: "opacity 150ms ease-out" }}
        >
          <path
            d={connector}
            fill="none"
            stroke="var(--trace)"
            strokeWidth={1}
            strokeOpacity={0.5}
            strokeDasharray="3 3"
          />
        </svg>
      )}
    </div>
  );
}
