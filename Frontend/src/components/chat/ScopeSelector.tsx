import { useState } from "react";
import { Check, ChevronDown, FileText } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useWorkspace } from "@/lib/workspace-context";
import { useFiles } from "@/lib/queries";

export function ScopeSelector({
  projectId,
  scopedFileIds,
  onChange,
  saving,
  open: openProp,
  onOpenChange,
}: {
  projectId: string;
  scopedFileIds: string[];
  onChange: (ids: string[]) => void;
  saving?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [openLocal, setOpenLocal] = useState(false);
  const open = openProp ?? openLocal;
  const setOpen = (o: boolean) => {
    setOpenLocal(o);
    onOpenChange?.(o);
  };
  const { workspaceId } = useWorkspace();
  const { data: projectFiles = [] } = useFiles(workspaceId, projectId);

  const label =
    scopedFileIds.length === 0
      ? "Entire project"
      : scopedFileIds.length === 1
        ? (projectFiles.find((f) => f.id === scopedFileIds[0])?.name ?? "1 file")
        : `${scopedFileIds.length} files`;

  const toggle = (id: string) => {
    onChange(
      scopedFileIds.includes(id)
        ? scopedFileIds.filter((x) => x !== id)
        : [...scopedFileIds, id],
    );
  };

  return (
    <div className="flex items-center gap-2 text-2xs text-muted-foreground">
      <span>Context:</span>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button className="inline-flex items-center gap-1 rounded-sm border border-border bg-background px-2 py-0.5 font-mono text-2xs text-foreground hover:bg-surface-raised">
            {label}
            <ChevronDown className="size-3" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-72 p-1">
          <button
            onClick={() => onChange([])}
            className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-xs hover:bg-surface-raised"
          >
            <span className="flex size-3 items-center justify-center">
              {scopedFileIds.length === 0 && <Check className="size-3 text-primary" />}
            </span>
            Entire project
          </button>
          <div className="my-1 h-px bg-border" />
          <div className="max-h-64 overflow-auto">
            {projectFiles.map((f) => {
              const on = scopedFileIds.includes(f.id);
              return (
                <button
                  key={f.id}
                  onClick={() => toggle(f.id)}
                  className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-xs hover:bg-surface-raised"
                >
                  <span className="flex size-3 items-center justify-center">
                    {on && <Check className="size-3 text-primary" />}
                  </span>
                  <FileText className="size-3 text-muted-foreground" />
                  <span className="truncate">{f.name}</span>
                </button>
              );
            })}
          </div>
        </PopoverContent>
      </Popover>
      {saving && <span className="font-mono text-2xs text-trace">saving…</span>}
    </div>
  );
}
