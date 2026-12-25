import { Download } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ArtifactBody } from "@/components/artifacts/ArtifactBlockCard";
import { artifactScopeLabel, downloadArtifact } from "@/lib/artifact-content";
import type { GeneratedArtifact } from "@/lib/view-models";
import { toast } from "sonner";
import { useWorkspace } from "@/lib/workspace-context";
import { useFiles, useProjects } from "@/lib/queries";

export function ArtifactViewer({
  artifact,
  onOpenChange,
}: {
  artifact: GeneratedArtifact | null;
  onOpenChange: (v: boolean) => void;
}) {
  const { workspaceId, projectId } = useWorkspace();
  const { data: files = [] } = useFiles(workspaceId, projectId);
  const { data: projects = [] } = useProjects(workspaceId);
  const projectName = projects.find((p) => p.id === projectId)?.name;
  const scopeLabel = artifact
    ? artifactScopeLabel(artifact, {
        file: (id) => files.find((f) => f.id === id)?.name,
        ...(projectName ? { project: projectName } : {}),
      })
    : "";
  return (
    <Dialog open={!!artifact} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[92vh] w-[96vw] max-w-none flex-col gap-0 overflow-hidden border-border bg-background p-0 sm:max-w-none">
        {artifact && (
          <>
            <header className="flex shrink-0 items-start gap-3 border-b border-border bg-surface py-3 pl-5 pr-14">
              <div className="min-w-0">
                <DialogTitle className="truncate text-base font-medium">{artifact.title}</DialogTitle>
                <DialogDescription className="mt-0.5 font-mono text-2xs text-muted-foreground">
                  {artifact.artifact_type} · {scopeLabel} ·{" "}
                  {new Date(artifact.created_at).toISOString().slice(0, 10)}
                </DialogDescription>
              </div>
              <div className="ml-auto flex shrink-0 items-center gap-2">
                <button
                  onClick={() => toast.success(`Downloaded ${downloadArtifact(artifact, scopeLabel)}`)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                >
                  <Download className="size-3.5" />
                  Download
                </button>
              </div>
            </header>
            <div className="min-h-0 flex-1 overflow-auto p-5">
              <div className="mx-auto max-w-4xl">
                <ArtifactBody content={artifact.content} height="h-[62vh]" />
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
