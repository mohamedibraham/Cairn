import { useRef, useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { StepIcon } from "@/components/FileStatusBadge";
import { pipelineSteps, userFileStatus, USER_STATUS_LABEL } from "@/lib/file-status";
import { ChunkPreviewList } from "@/components/ChunkPreviewList";
import { useWorkspace } from "@/lib/workspace-context";
import { useDeleteFile, useFileDetail, useReprocessFile, useUploadNewVersion } from "@/lib/queries";
import { errorMessage } from "@/lib/http-client";
import { FilePlus2, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";

const fmt = (iso: string) => new Date(iso).toISOString().slice(0, 16).replace("T", " ");
const ACCEPT = ".pdf,.txt,.py";

export function FileDetailDrawer({
  fileId,
  projectId: projectIdProp,
  onClose,
}: {
  fileId: string | null;
  /** Project that owns the file (defaults to the active project). */
  projectId?: string;
  onClose: () => void;
}) {
  const { workspaceId, projectId: activeProjectId, canEdit } = useWorkspace();
  const projectId = projectIdProp ?? activeProjectId;
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const detail = useFileDetail(workspaceId, projectId, fileId ?? undefined);
  const newVersion = useUploadNewVersion(projectId);
  const reprocess = useReprocessFile();
  const del = useDeleteFile();
  const busy = newVersion.isPending || reprocess.isPending;

  const file = detail.data?.file;
  const versions = detail.data?.versions ?? [];
  const chunks = detail.data?.chunks ?? [];
  const active =
    versions.find((v) => v.id === selectedVersionId) ??
    versions.find((v) => v.id === file?.current_version_id) ??
    versions[0];
  const isCurrent = !!file && active?.id === file.current_version_id;

  return (
    <Sheet open={!!fileId} onOpenChange={(o) => !o && (setSelectedVersionId(null), onClose())}>
      <SheetContent className="flex w-full flex-col gap-0 border-border bg-surface p-0 sm:max-w-md">
        {fileId && !file && (
          <div className="p-6 text-xs text-muted-foreground">
            <SheetTitle className="sr-only">File details</SheetTitle>
            {detail.error ? errorMessage(detail.error) : "Loading file…"}
          </div>
        )}
        {file && active && (
          <>
            <SheetHeader className="border-b border-border p-4">
              <SheetTitle className="text-sm">{file.name}</SheetTitle>
              <SheetDescription className="font-mono text-2xs uppercase text-muted-foreground">
                {file.type} · {versions.length} version{versions.length === 1 ? "" : "s"} · Uploaded by {file.created_by}
              </SheetDescription>
              {canEdit ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  <input
                    ref={inputRef}
                    type="file"
                    accept={ACCEPT}
                    className="hidden"
                    onChange={(e) => {
                      const picked = e.target.files?.[0];
                      e.target.value = "";
                      if (!picked) return;
                      newVersion.mutate(
                        { fileId: file.id, file: picked },
                        {
                          onSuccess: () => {
                            setSelectedVersionId(null); // jump to the new current version
                            toast.success("New version uploaded — processing started");
                          },
                          onError: (err) => toast.error(errorMessage(err)),
                        },
                      );
                    }}
                  />
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => inputRef.current?.click()}>
                    <FilePlus2 className="mr-1.5 h-3.5 w-3.5" />
                    {newVersion.isPending ? "Uploading…" : "Upload new version"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      reprocess.mutate(
                        { projectId, fileId: file.id },
                        {
                          onSuccess: () => toast.success("Reprocessing started"),
                          onError: (err) => toast.error(errorMessage(err)),
                        },
                      )
                    }
                  >
                    <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${reprocess.isPending ? "animate-spin" : ""}`} />
                    Reprocess
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-danger hover:text-danger"
                    onClick={() => setConfirmDelete(true)}
                  >
                    <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              ) : (
                <p className="mt-2 font-mono text-2xs uppercase tracking-wider text-muted-foreground">
                  View-only access
                </p>
              )}
            </SheetHeader>

            <div className="min-h-0 flex-1 space-y-5 overflow-auto p-4">
              <section className="rounded-md border border-border bg-background p-3">
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-muted-foreground">Status:</span>
                  <span className="font-medium">{USER_STATUS_LABEL[userFileStatus(active)]}</span>
                  <span className="ml-auto font-mono text-2xs text-muted-foreground">v{active.version_number}</span>
                </div>
                {file.error_message && isCurrent && (
                  <p className="mt-2 text-2xs text-destructive">{file.error_message}</p>
                )}
                <div className="mt-3 text-2xs uppercase tracking-wider text-muted-foreground">Pipeline:</div>
                <ul className="mt-1.5 space-y-1">
                  {pipelineSteps(active).filter((s) => s.key !== "upload").map((s) => (
                    <li key={s.key} className="flex items-center gap-2 text-xs">
                      <span className={s.state === "pending" ? "text-muted-foreground" : ""}>{s.short}</span>
                      <span className="flex size-3 items-center justify-center"><StepIcon state={s.state} /></span>
                    </li>
                  ))}
                </ul>
              </section>

              <section>
                <h3 className="mb-2 text-2xs uppercase tracking-wider text-muted-foreground">
                  Version history
                </h3>
                <ol className="space-y-2">
                  {versions.map((v) => (
                    <li key={v.id}>
                      <button
                        onClick={() => setSelectedVersionId(v.id)}
                        className={`w-full rounded-md border p-2 text-left transition-colors ${
                          v.id === active.id
                            ? "border-primary/50 bg-surface-raised"
                            : "border-border bg-background hover:bg-surface-raised"
                        }`}
                      >
                        <div className="mb-1.5 flex items-center gap-2">
                          <span className="font-mono text-2xs">v{v.version_number}</span>
                          {v.id === file.current_version_id && (
                            <span className="font-mono text-2xs text-primary">current</span>
                          )}
                          <span className="ml-auto font-mono text-2xs text-muted-foreground">
                            {fmt(v.uploaded_at)}
                          </span>
                        </div>
                        <div className="text-2xs text-muted-foreground">
                          Status: <span className="text-foreground">{USER_STATUS_LABEL[userFileStatus(v)]}</span>
                        </div>
                      </button>
                    </li>
                  ))}
                </ol>
              </section>

              <section>
                <h3 className="mb-2 text-2xs uppercase tracking-wider text-muted-foreground">
                  Chunk preview · v{active.version_number}
                </h3>
                {isCurrent ? (
                  <ChunkPreviewList chunks={chunks} code={file.type === "python"} />
                ) : (
                  <p className="text-2xs text-muted-foreground">
                    Chunk preview is available for the current version only.
                  </p>
                )}
              </section>
            </div>

            <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete {file.name}?</AlertDialogTitle>
                  <AlertDialogDescription>
                    The file and all of its versions are removed from this project's knowledge base.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      del.mutate(
                        { projectId, fileId: file.id },
                        {
                          onSuccess: () => toast.success("File deleted"),
                          onError: (err) => toast.error(errorMessage(err)),
                        },
                      );
                      setConfirmDelete(false);
                      onClose();
                    }}
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
