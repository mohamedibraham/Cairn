import { useState } from "react";
import { Check, Circle, X } from "lucide-react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import type { FileVersion } from "@/lib/view-models";
import { pipelineSteps, userFileStatus, USER_STATUS_LABEL, type StepState, type UserFileStatus } from "@/lib/file-status";

const TONE: Record<UserFileStatus, string> = {
  uploaded: "text-muted-foreground border-border",
  processing: "text-warning border-warning/40",
  ready: "text-success border-success/40",
  failed: "text-danger border-danger/40",
};

export function StepIcon({ state }: { state: StepState }) {
  if (state === "done") return <Check className="size-3 text-success" />;
  if (state === "failed") return <X className="size-3 text-danger" />;
  if (state === "active") return <span className="inline-block size-2 rounded-full bg-warning animate-pulse" />;
  return <Circle className="size-2.5 text-muted-foreground" />;
}

type V = Pick<FileVersion, "processing_status" | "embedding_status">;

export function FileStatusBadge({ version }: { version: V }) {
  const [open, setOpen] = useState(false);
  const status = userFileStatus(version);
  const steps = pipelineSteps(version);
  return (
    <HoverCard open={open} onOpenChange={setOpen} openDelay={150} closeDelay={100}>
      <HoverCardTrigger asChild>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setOpen((o) => !o);
          }}
          className={`inline-flex items-center gap-1.5 rounded-sm border bg-surface-raised px-1.5 py-0.5 text-2xs ${TONE[status]}`}
        >
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-current" />
          {USER_STATUS_LABEL[status]}
        </button>
      </HoverCardTrigger>
      <HoverCardContent
        align="start"
        className="w-56 border-border bg-surface-raised p-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-xs font-medium">{USER_STATUS_LABEL[status]}</div>
        <div className="my-2 h-px bg-border" />
        <ul className="space-y-1.5">
          {steps.map((s) => (
            <li key={s.key} className="flex items-center gap-2 text-xs">
              <span className="flex size-3 items-center justify-center"><StepIcon state={s.state} /></span>
              <span className={s.state === "pending" ? "text-muted-foreground" : ""}>{s.label}</span>
            </li>
          ))}
        </ul>
      </HoverCardContent>
    </HoverCard>
  );
}
