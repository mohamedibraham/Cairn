import { useState, type FormEvent } from "react";
import {
  ArrowUp,
  BarChart3,
  FileText,
  GitBranch,
  HelpCircle,
  Layers,
  ListChecks,
  Loader2,
  Plus,
  RotateCcw,
  Square,
  Tags,
  X,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { ScopeSelector } from "./ScopeSelector";
import { detectRequestedType } from "@/lib/chat-api";
import type { ArtifactType } from "@/lib/view-models";

type Gen = { type: ArtifactType; label: string; icon: typeof BarChart3; hint: string };
const GEN_GROUPS: { label: string; items: Gen[] }[] = [
  { label: "Text", items: [
    { type: "summary", label: "Summary", icon: FileText, hint: "Condense the sources in context" },
    { type: "keywords", label: "Keywords", icon: Tags, hint: "Extract key terms" },
  ] },
  { label: "Visual", items: [
    { type: "chart", label: "Chart", icon: BarChart3, hint: "Plot values found in context" },
    { type: "diagram", label: "Diagram", icon: GitBranch, hint: "Show structure or flow" },
  ] },
  { label: "Study", items: [
    { type: "quiz", label: "Quiz", icon: HelpCircle, hint: "Open questions with answers" },
    { type: "mcq", label: "MCQ", icon: ListChecks, hint: "Multiple-choice set" },
    { type: "flashcards", label: "Flashcards", icon: Layers, hint: "Front/back study cards" },
  ] },
];

export function Composer({
  projectId,
  scopeLabel,
  scopedFileIds,
  onScopeChange,
  onSend,
  sending,
  savingScope,
  scopeOpen,
  onScopeOpenChange,
  error = false,
  onRetry,
  onStop,
  disabled = false,
}: {
  projectId: string;
  scopeLabel?: string;
  scopedFileIds: string[];
  onScopeChange: (ids: string[]) => void;
  onSend: (text: string, requestedType?: ArtifactType) => void;
  sending: boolean;
  savingScope: boolean;
  scopeOpen?: boolean;
  onScopeOpenChange?: (open: boolean) => void;
  error?: boolean;
  onRetry?: () => void;
  onStop?: () => void;
  disabled?: boolean;
}) {
  const [value, setValue] = useState("");
  const [forced, setForced] = useState<ArtifactType | null>(null);

  const detected = forced ?? detectRequestedType(value);

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    const text = value.trim();
    if ((!text && !forced) || sending || disabled) return;
    const prompt =
      text || `Generate a ${forced} from ${scopeLabel ?? "the sources in context"}.`;
    setValue("");
    onSend(prompt, forced ?? undefined);
    setForced(null);
  };

  return (
    <form onSubmit={submit} className="border-t border-border bg-surface p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <ScopeSelector
          projectId={projectId}
          scopedFileIds={scopedFileIds}
          onChange={onScopeChange}
          saving={savingScope}
          {...(scopeOpen !== undefined ? { open: scopeOpen } : {})}
          {...(onScopeOpenChange ? { onOpenChange: onScopeOpenChange } : {})}
        />
        {detected && (
          <span className="inline-flex items-center gap-1.5 rounded-sm border border-primary/50 bg-primary/10 px-2 py-1 font-mono text-2xs uppercase tracking-wider text-primary">
            generate: {detected}
            {forced && (
              <button
                type="button"
                aria-label="Clear generation type"
                onClick={() => setForced(null)}
                className="text-primary/70 hover:text-primary"
              >
                <X className="size-3" />
              </button>
            )}
          </span>
        )}
      </div>
      {error && (
        <div className="mb-2 flex items-center gap-2 rounded-md border border-destructive/50 bg-destructive/10 px-2 py-1.5 text-xs text-destructive">
          Unable to generate response
          {onRetry && (
            <button type="button" onClick={onRetry} className="ml-auto inline-flex items-center gap-1 hover:underline">
              <RotateCcw className="size-3" /> Retry
            </button>
          )}
        </div>
      )}
      <div className="flex items-end gap-2 rounded-md border border-border bg-background px-2 py-2 focus-within:border-primary/60">
        <DropdownMenu>
          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label="Generate artifact"
                    className="flex size-7 shrink-0 items-center justify-center rounded-sm border border-border text-muted-foreground hover:bg-surface-raised hover:text-foreground disabled:opacity-40"
                  >
                    <Plus className="size-3.5" />
                  </button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent>Generate artifact</TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <DropdownMenuContent align="start" className="w-72">
            {GEN_GROUPS.map((grp, gi) => (
              <div key={grp.label}>
                {gi > 0 && <DropdownMenuSeparator />}
                <DropdownMenuLabel className="font-mono text-2xs uppercase tracking-wider text-muted-foreground">
                  {grp.label}
                </DropdownMenuLabel>
                {grp.items.map((g) => (
                  <DropdownMenuItem key={g.type} onSelect={() => setForced(g.type)} className="items-start gap-2">
                    <g.icon className="mt-0.5 size-3.5 text-primary" />
                    <div>
                      <div className="text-xs">{g.label}</div>
                      <div className="text-2xs text-muted-foreground">{g.hint}</div>
                    </div>
                  </DropdownMenuItem>
                ))}
              </div>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <textarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) submit();
          }}
          rows={1}
          disabled={disabled || sending}
          placeholder={
            disabled
              ? "Add a source to start asking questions."
              : sending
                ? "Generating..."
                : forced
                  ? `Add context for the ${forced}…`
                  : "Ask a question..."
          }
          className="max-h-40 flex-1 resize-none bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
        {sending && onStop ? (
          <button
            type="button"
            onClick={onStop}
            aria-label="Stop generating"
            className="flex size-7 shrink-0 items-center justify-center rounded-sm bg-primary text-primary-foreground"
          >
            <Square className="size-3 fill-current" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={disabled || sending || (!value.trim() && !forced)}
            aria-label="Send message"
            className="flex size-7 shrink-0 items-center justify-center rounded-sm bg-primary text-primary-foreground disabled:opacity-40"
          >
            {sending ? <Loader2 className="size-3.5 animate-spin" /> : <ArrowUp className="size-3.5" />}
          </button>
        )}
      </div>
    </form>
  );
}
