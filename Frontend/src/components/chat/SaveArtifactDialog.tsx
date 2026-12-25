import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ArtifactType } from "@/lib/view-models";
import { useWorkspace } from "@/lib/workspace-context";
import { useFiles, useProjects } from "@/lib/queries";

const TYPES: ArtifactType[] = [
  "summary",
  "chart",
  "diagram",
  "quiz",
  "mcq",
  "flashcards",
  "keywords",
];

export function SaveArtifactDialog({
  open,
  onOpenChange,
  projectId,
  defaultType,
  onSave,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  projectId: string;
  defaultType?: ArtifactType;
  onSave: (payload: {
    artifact_type: ArtifactType;
    scope: { project_id: string } | { file_id: string };
  }) => void;
}) {
  const [type, setType] = useState<ArtifactType>(defaultType ?? "summary");
  const [scope, setScope] = useState<string>("project");
  const { workspaceId } = useWorkspace();
  const { data: projectFiles = [] } = useFiles(workspaceId, projectId);
  const { data: projects = [] } = useProjects(workspaceId);
  const project = projects.find((p) => p.id === projectId);

  useEffect(() => {
    if (open && defaultType) setType(defaultType);
  }, [open, defaultType]);


  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Save as artifact</DialogTitle>
          <DialogDescription>
            Artifacts belong to a project or a single file — never to one message.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <div className="mb-1.5 text-2xs uppercase tracking-wider text-muted-foreground">
              Artifact type
            </div>
            <div className="flex flex-wrap gap-1.5">
              {TYPES.map((t) => (
                <button
                  key={t}
                  onClick={() => setType(t)}
                  className={`rounded-sm border px-2 py-1 font-mono text-2xs ${
                    type === t
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border text-muted-foreground hover:bg-surface-raised"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-2xs uppercase tracking-wider text-muted-foreground">
              Context
            </div>
            <div className="max-h-56 space-y-1 overflow-auto">
              <label className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-xs hover:bg-surface-raised">
                <input
                  type="radio"
                  name="artifact-scope"
                  checked={scope === "project"}
                  onChange={() => setScope("project")}
                  className="accent-[var(--primary)]"
                />
                Whole project — {project?.name}
              </label>
              {projectFiles.map((f) => (
                <label
                  key={f.id}
                  className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-xs hover:bg-surface-raised"
                >
                  <input
                    type="radio"
                    name="artifact-scope"
                    checked={scope === f.id}
                    onChange={() => setScope(f.id)}
                    className="accent-[var(--primary)]"
                  />
                  <span className="truncate font-mono text-2xs">{f.name}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <button
            onClick={() => onOpenChange(false)}
            className="rounded-md border border-border px-3 py-1.5 text-xs hover:bg-surface-raised"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onSave({
                artifact_type: type,
                scope: scope === "project" ? { project_id: projectId } : { file_id: scope },
              });
              onOpenChange(false);
            }}
            className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
          >
            Save artifact
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
