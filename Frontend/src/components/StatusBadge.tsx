import type { ProcessingStatus, EmbeddingStatus } from "@/lib/view-models";

type Status = ProcessingStatus | EmbeddingStatus;

const styles: Record<Status, string> = {
  queued:     "bg-surface-raised text-muted-foreground border-border",
  processing: "bg-surface-raised text-warning border-warning/40",
  chunked:    "bg-surface-raised text-success border-success/40",
  pending:    "bg-surface-raised text-muted-foreground border-border",
  embedding:  "bg-surface-raised text-warning border-warning/40",
  completed:  "bg-surface-raised text-success border-success/40",
  failed:     "bg-surface-raised text-danger border-danger/40",
};

export function StatusBadge({ status, label }: { status: Status; label?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-sm border px-1.5 py-0.5 font-mono text-2xs ${styles[status]}`}
    >
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {label ?? status}
    </span>
  );
}
