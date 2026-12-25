import { useState } from "react";
import { ChevronLeft, ChevronRight, List, RotateCcw } from "lucide-react";
import type { FlashcardsContent } from "@/lib/artifact-content-types";

const navBtn =
  "inline-flex items-center gap-1 rounded-sm border border-border px-2 py-1 text-xs hover:bg-surface-raised disabled:opacity-40";

export function FlashcardsBody({ content }: { content: FlashcardsContent }) {
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [asList, setAsList] = useState(false);
  const card = content.cards[i];

  if (asList) {
    return (
      <div className="space-y-2">
        <button
          onClick={() => setAsList(false)}
          className="inline-flex items-center gap-1.5 rounded-sm border border-border px-2 py-1 text-2xs text-muted-foreground hover:bg-surface-raised"
        >
          <RotateCcw className="size-3" /> Browse one at a time
        </button>
        {content.cards.map((c) => (
          <div key={c.id} className="rounded-md border border-border bg-surface p-3">
            <div className="text-sm font-medium">{c.front}</div>
            <div className="mt-1 text-xs text-muted-foreground">{c.back}</div>
          </div>
        ))}
      </div>
    );
  }

  if (!card) return null;

  return (
    <div className="space-y-3">
      <button
        onClick={() => setAsList(true)}
        className="inline-flex items-center gap-1.5 rounded-sm border border-border px-2 py-1 text-2xs text-muted-foreground hover:bg-surface-raised"
      >
        <List className="size-3" /> View all as list
      </button>
      <button
        onClick={() => setFlipped((f) => !f)}
        className="flex min-h-40 w-full items-center justify-center rounded-md border border-border bg-surface p-8 text-center transition-colors hover:bg-surface-raised"
      >
        <span className={flipped ? "text-sm text-muted-foreground" : "text-base font-medium"}>
          {flipped ? card.back : card.front}
        </span>
      </button>
      <div className="flex items-center justify-between">
        <button
          className={navBtn}
          disabled={i === 0}
          onClick={() => {
            setI((n) => n - 1);
            setFlipped(false);
          }}
        >
          <ChevronLeft className="size-3" /> Prev
        </button>
        <span className="font-mono text-2xs text-muted-foreground">
          {i + 1} / {content.cards.length} · click card to flip
        </span>
        <button
          className={navBtn}
          disabled={i === content.cards.length - 1}
          onClick={() => {
            setI((n) => n + 1);
            setFlipped(false);
          }}
        >
          Next <ChevronRight className="size-3" />
        </button>
      </div>
    </div>
  );
}
