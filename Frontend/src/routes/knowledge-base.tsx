import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/app-shell/AppShell";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FileStatusBadge } from "@/components/FileStatusBadge";
import { InitialsAvatar } from "@/components/InitialsAvatar";
import { FileDetailDrawer } from "@/components/knowledge-base/FileDetailDrawer";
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
import { useWorkspace } from "@/lib/workspace-context";
import { AlertTriangle, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import {
  useDeleteFile,
  useFiles,
  useProjects,
  useReprocessFile,
  useUploadFile,
  useWorkspaceFiles,
} from "@/lib/queries";
import { errorMessage } from "@/lib/http-client";

const ACCEPTED = [".pdf", ".txt", ".py"];

export const Route = createFileRoute("/knowledge-base")({
  head: () => ({
    meta: [
      { title: "Knowledge Base — Cairn" },
      { name: "description", content: "Files, versions, and processing status for the active project's knowledge base." },
      { property: "og:title", content: "Knowledge Base — Cairn" },
      { property: "og:description", content: "Files, versions, and processing status for the active project's knowledge base." },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { attention?: boolean; project?: string } => ({
    attention: search['attention'] === true || search['attention'] === "true" ? true : undefined,
    project: typeof search['project'] === "string" ? (search['project'] as string) : undefined,
  }),
  component: KBPage,
});

function KBPage() {
  return <AppShellWrapper />;
}

function AppShellWrapper() {
  return (
    <AppShell title="Knowledge Base" actions={<UploadAction />}>
      <KBBody />
    </AppShell>
  );
}

function useUpload() {
  const { projectId } = useWorkspace();
  const upload = useUploadFile(projectId);
  const inputRef = useRef<HTMLInputElement>(null);

  const requireProject = () => {
    if (projectId) return true;
    toast.error("Create a project first", {
      description: "Use the Project menu in the sidebar, then choose “New project”.",
    });
    return false;
  };

  const pick = () => {
    if (requireProject()) inputRef.current?.click();
  };

  const submit = async (picked: File[]) => {
    if (!requireProject()) return;
    const valid = picked.filter((f) => ACCEPTED.some((ext) => f.name.toLowerCase().endsWith(ext)));
    const skipped = picked.length - valid.length;
    if (skipped > 0) toast.error(`${skipped} file${skipped === 1 ? "" : "s"} skipped — only PDF, TXT and Python files are supported.`);
    if (valid.length === 0) return;
    toast.info(`Uploading ${valid.length} file${valid.length === 1 ? "" : "s"}…`);
    let ok = 0;
    for (const file of valid) {
      try {
        await upload.mutateAsync(file);
        ok += 1;
      } catch (e) {
        toast.error(`${file.name}: ${errorMessage(e, "upload failed")}`);
      }
    }
    if (ok > 0) toast.success(`${ok} file${ok === 1 ? "" : "s"} uploaded — processing started`);
  };
  return { inputRef, pick, submit };
}


function UploadAction() {
  const { canEdit } = useWorkspace();
  const { inputRef, pick, submit } = useUpload();
  if (!canEdit) {
    return (
      <span className="font-mono text-2xs uppercase tracking-wider text-muted-foreground">
        View-only access
      </span>
    );
  }
  return (
    <>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPTED.join(",")}
        className="hidden"
        onChange={(e) => {
          const picked = Array.from(e.target.files ?? []);
          e.target.value = "";
          void submit(picked);
        }}
      />
      <Button size="sm" onClick={pick} className="bg-primary text-primary-foreground hover:bg-primary/90">
        <Upload className="mr-1.5 h-3.5 w-3.5" />
        Upload files
      </Button>
    </>
  );
}

function Dropzone() {
  const { projectId } = useWorkspace();
  const { inputRef, pick, submit } = useUpload();
  const [over, setOver] = useState(false);
  return (
    <div
      onClick={pick}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        void submit(Array.from(e.dataTransfer.files));
      }}
      className={`mb-4 cursor-pointer rounded-md border border-dashed p-6 text-center transition-colors ${
        over ? "border-primary bg-surface-raised" : "border-border bg-surface hover:bg-surface-raised"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPTED.join(",")}
        className="hidden"
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => {
          const picked = Array.from(e.target.files ?? []);
          e.target.value = "";
          void submit(picked);
        }}
      />
      <p className="text-xs">
        {projectId ? "Drop PDF, TXT or Python files here" : "Create a project to start uploading files"}
      </p>
      <p className="mt-1 text-2xs text-muted-foreground">
        {projectId ? "or click to browse your computer" : "Use the Project menu in the sidebar"}
      </p>
    </div>
  );
}

function KBBody() {
  const { attention, project: requestedProject } = Route.useSearch();
  const { workspaceId, projectId, setProjectId, canEdit } = useWorkspace();
  // Deep-link from a Dashboard project row: switch to that project's files.
  useEffect(() => {
    if (requestedProject && requestedProject !== projectId) setProjectId(requestedProject);
  }, [requestedProject]);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [openFileId, setOpenFileId] = useState<string | null>(null);
  const projectQuery = useFiles(workspaceId, projectId);
  const workspaceQuery = useWorkspaceFiles(workspaceId);
  useProjects(workspaceId);
  const reprocess = useReprocessFile();
  const del = useDeleteFile();
  const loading = attention ? workspaceQuery.isLoading : projectQuery.isLoading;
  const allItems = attention ? workspaceQuery.files : (projectQuery.data ?? []);
  const items = attention
    ? allItems.filter((file) => {
        const version = file.current_version;
        return version.processing_status !== "chunked" || version.embedding_status !== "completed";
      })
    : allItems;

  return (
    <div className="mx-auto max-w-6xl p-6">
      {canEdit && <Dropzone />}
      {attention && (
        <div className="mb-3 flex items-center gap-2 text-xs text-muted-foreground">
          <AlertTriangle className="h-3.5 w-3.5 text-warning" />
          Showing files that need attention
          <Button asChild variant="ghost" size="sm" className="ml-auto h-7 text-2xs">
            <Link to="/knowledge-base" search={{}}>Show all files</Link>
          </Button>
        </div>
      )}
      <div className="overflow-hidden rounded-md border border-border bg-surface">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="text-2xs uppercase tracking-wider text-muted-foreground">Name</TableHead>
              <TableHead className="text-2xs uppercase tracking-wider text-muted-foreground">Type</TableHead>
              <TableHead className="text-2xs uppercase tracking-wider text-muted-foreground">Version</TableHead>
              <TableHead className="text-2xs uppercase tracking-wider text-muted-foreground">Status</TableHead>
              <TableHead className="text-2xs uppercase tracking-wider text-muted-foreground">Chunks</TableHead>
              <TableHead className="text-2xs uppercase tracking-wider text-muted-foreground">Uploaded</TableHead>
              {canEdit && <TableHead className="w-8" />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((f) => {
              const v = f.current_version;
              return (
                <TableRow
                  key={f.id}
                  onClick={() => setOpenFileId(f.id)}
                  className="cursor-pointer border-border hover:bg-surface-raised"
                >
                  <TableCell className="text-xs">
                    <div className="flex items-center gap-2">
                      <span className="truncate">{f.name}</span>
                      <InitialsAvatar name={f.created_by} verb="Uploaded by" />
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-2xs uppercase text-muted-foreground">{f.type}</TableCell>
                  <TableCell className="font-mono text-2xs">v{v.version_number}</TableCell>
                  <TableCell><FileStatusBadge version={v} /></TableCell>
                  <TableCell className="font-mono text-2xs">{f.chunk_count}</TableCell>
                  <TableCell className="font-mono text-2xs text-muted-foreground">
                    {new Date(v.uploaded_at).toISOString().slice(0, 16).replace("T", " ")}
                  </TableCell>
                  {canEdit && (
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 px-2 text-2xs"
                          onClick={(e) => {
                            e.stopPropagation();
                            reprocess.mutate(
                              { projectId: f.project_id, fileId: f.id },
                              {
                                onSuccess: () => toast.success(`Reprocessing ${f.name}`),
                                onError: (err) => toast.error(errorMessage(err)),
                              },
                            );
                          }}
                        >
                          Reprocess
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Delete ${f.name}`}
                          className="h-6 px-2 text-muted-foreground hover:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPendingDeleteId(f.id);
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
            {items.length === 0 && (
              <TableRow>
                <TableCell colSpan={canEdit ? 7 : 6} className="p-6 text-center text-2xs text-muted-foreground">
                  {loading ? "Loading files…" : projectId ? "No files in this project." : "No project yet."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <FileDetailDrawer
        fileId={openFileId}
        projectId={allItems.find((f) => f.id === openFileId)?.project_id ?? projectId}
        onClose={() => setOpenFileId(null)}
      />
      <AlertDialog open={!!pendingDeleteId} onOpenChange={(v) => !v && setPendingDeleteId(null)}>
        <AlertDialogContent className="border-border bg-surface">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base">
              Delete “{items.find((f) => f.id === pendingDeleteId)?.name}”?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              The file, all of its versions and their chunks are removed from this project's knowledge
              base. Answers already citing them keep their existing text.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 text-xs"
              onClick={() => {
                const target = items.find((f) => f.id === pendingDeleteId);
                if (!target) return;
                del.mutate(
                  { projectId: target.project_id, fileId: target.id },
                  {
                    onSuccess: () => toast.success(`Deleted ${target.name}`),
                    onError: (err) => toast.error(errorMessage(err)),
                  },
                );
                setPendingDeleteId(null);
                if (openFileId === target.id) setOpenFileId(null);
              }}
            >
              Delete file
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}