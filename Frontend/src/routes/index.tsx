import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, MoreHorizontal, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { WorkspaceAccessDialog } from "@/components/workspace/WorkspaceAccessDialog";
import { useWorkspace } from "@/lib/workspace-context";
import { useProfile } from "@/lib/profile-store";
import { InitialsAvatar } from "@/components/InitialsAvatar";
import { FileStatusBadge } from "@/components/FileStatusBadge";
import { relativeTime } from "@/lib/file-status";
import { errorMessage } from "@/lib/http-client";
import { pluralize } from "@/lib/utils";
import type { WorkspaceView } from "@/lib/adapters";
import {
  useCreateProject,
  useCreateWorkspace,
  useDashboard,
  useDeleteProject,
  useDeleteWorkspace,
  useLeaveWorkspace,
  useFiles,
  useJoinRequests,
  useProjects,
  useSetWorkspaceVisibility,
  useWorkspaceFiles,
} from "@/lib/queries";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — Cairn" },
      { name: "description", content: "Project stats, recent files, and recent conversations across your knowledge workspace." },
      { property: "og:title", content: "Dashboard — Cairn" },
      { property: "og:description", content: "Project stats, recent files, and recent conversations across your knowledge workspace." },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  return (
    <AppShell title="Dashboard">
      <DashboardBody />
    </AppShell>
  );
}


function Creator({ name, verb }: { name: string; verb: string }) {
  const profile = useProfile();
  if (!name || name === profile.name) return null;
  return <InitialsAvatar name={name} verb={verb} />;
}

function FirstWorkspace({ onCreated }: { onCreated: (id: string) => void }) {
  const create = useCreateWorkspace();
  const [name, setName] = useState("");
  const submit = async () => {
    if (!name.trim()) return;
    try {
      const ws = await create.mutateAsync({ name: name.trim() });
      onCreated(ws.id);
      toast.success(`Created ${ws.name}`);
    } catch (e) {
      toast.error(errorMessage(e, "Could not create the workspace"));
    }
  };
  return (
    <div className="mx-auto flex max-w-md flex-col items-center p-10 text-center">
      <h2 className="text-lg font-semibold">Create your first workspace</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        A workspace holds your projects, files and conversations. You can invite other people to it later.
      </p>
      <div className="mt-5 flex w-full gap-2">
        <Input
          value={name}
          autoFocus
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void submit()}
          placeholder="Research Lab"
          className="h-9 bg-background text-sm"
        />
        <Button className="h-9" disabled={!name.trim() || create.isPending} onClick={() => void submit()}>
          {create.isPending ? "Creating…" : "Create"}
        </Button>
      </div>
    </div>
  );
}

function DashboardBody() {
  // AppShell wraps its own WorkspaceProvider — we're inside it.
  const { workspaceId, projectId, myWorkspaces, isLoading: wsLoading, setWorkspaceId } = useWorkspace();
  const dash = useDashboard(workspaceId);
  const { data: projectsInWs = [] } = useProjects(workspaceId);
  const { files: workspaceFiles } = useWorkspaceFiles(workspaceId);
  const { data: projectFiles = [], isLoading: filesLoading } = useFiles(workspaceId, projectId);
  const recentConvs = dash.data?.recent_conversations ?? [];
  const attention = workspaceFiles.reduce(
    (counts, file) => {
      const version = file.current_version;
      if (version.processing_status === "failed" || version.embedding_status === "failed") counts.failed += 1;
      else if (version.processing_status !== "chunked" || version.embedding_status !== "completed") counts.processing += 1;
      return counts;
    },
    { processing: 0, failed: 0 },
  );

  const stats = [
    { label: "Projects", value: dash.data?.project_count ?? projectsInWs.length },
    { label: "Files", value: dash.data?.file_count ?? workspaceFiles.length },
    { label: "Conversations", value: dash.data?.conversation_count ?? 0 },
  ];

  // brand-new account: nothing to show until the first workspace exists
  if (!wsLoading && myWorkspaces.length === 0) return <FirstWorkspace onCreated={setWorkspaceId} />;

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <div className="grid grid-cols-3 gap-3">
        {stats.map((s) => (
          <Card key={s.label} className="border-border bg-surface">
            <CardContent className="p-4">
              <div className="text-2xs uppercase tracking-wider text-muted-foreground">{s.label}</div>
              <div className="mt-1 font-mono text-2xl">{s.value}</div>
              <div className="mt-0.5 text-2xs text-muted-foreground">in this workspace</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <WorkspacesSection />
      <ProjectsSection />

      {(attention.processing > 0 || attention.failed > 0) && (
        <section className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-md border border-warning/40 bg-surface px-4 py-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-warning" />
            <h2 className="text-sm font-medium">Needs attention</h2>
          </div>
          <div className="flex min-w-0 flex-1 flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {attention.processing > 0 && <span>{pluralize(attention.processing, "file")} {attention.processing === 1 ? "is" : "are"} still processing</span>}
            {attention.failed > 0 && <span>{pluralize(attention.failed, "file")} failed indexing</span>}
          </div>
          <Button asChild variant="outline" size="sm" className="h-7 text-2xs">
            <Link to="/knowledge-base" search={{ attention: true }}>View files</Link>
          </Button>
        </section>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-border bg-surface">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Recent files</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ul className="divide-y divide-border">
              {projectFiles.slice(0, 6).map((f) => {
                const v = f.current_version;
                return (
                  <li key={f.id} className="flex items-center gap-3 px-4 py-2.5">
                    <span className="shrink-0 font-mono text-2xs uppercase text-muted-foreground">{f.type}</span>
                    <span className="min-w-0 flex-1 truncate text-xs" title={f.name}>{f.name}</span>
                    <Creator name={f.created_by} verb="Uploaded by" />
                    <FileStatusBadge version={v} />
                  </li>
                );
              })}
              {projectFiles.length === 0 && (
                <li className="p-4 text-2xs text-muted-foreground">{filesLoading ? "Loading…" : "No files yet."}</li>
              )}
            </ul>
          </CardContent>
        </Card>

        <Card className="border-border bg-surface">
          <CardHeader className="pb-2 flex-row items-center">
            <CardTitle className="text-sm font-medium">Recent conversations</CardTitle>
            <Link to="/chat" className="ml-auto text-2xs text-primary hover:underline">Open chat</Link>
          </CardHeader>
          <CardContent className="p-0">
            <ul className="divide-y divide-border">
              {recentConvs.map((c) => (
                <li key={c.id} className="flex items-center gap-3 px-4 py-2.5">
                  <span className="min-w-0 flex-1 truncate text-xs" title={c.title}>{c.title}</span>
                  <span className="shrink-0 font-mono text-2xs text-muted-foreground">
                    {pluralize(c.message_count, "msg")} · Context: {c.context_label}
                  </span>
                </li>
              ))}
              {recentConvs.length === 0 && (
                <li className="p-4 text-2xs text-muted-foreground">No conversations yet.</li>
              )}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function WorkspaceRow({
  w,
  canEdit,
  onManage,
  onDelete,
  onMakeShared,
  onLeave,
}: {
  w: WorkspaceView;
  canEdit: boolean;
  onManage: () => void;
  onDelete: () => void;
  onMakeShared: () => void;
  onLeave: () => void;
}) {
  const { data: requests } = useJoinRequests(w.id, w.my_role === "owner" && w.visibility === "shared");
  const pending = requests?.length ?? 0;
  const count = w.project_count ?? 0;
  return (
    <li className="flex items-center gap-3 px-4 py-2.5">
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium" title={w.name}>{w.name}</div>
        <div className="mt-0.5 text-2xs text-muted-foreground">
          {w.visibility === "shared" ? "Shared" : "Private"} · {pluralize(count, "project")}
        </div>
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        <div className="relative">
          <Button size="sm" className="h-7 text-2xs" onClick={onManage}>
            Manage access
          </Button>
          {w.visibility === "shared" && pending > 0 && (
            <span
              title={`${pluralize(pending, "pending request")}`}
              className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-warning px-1 font-mono text-2xs text-background"
            >
              {pending}
            </span>
          )}
        </div>
        {canEdit && (
          <Button variant="outline" size="sm" className="h-7 text-2xs" onClick={onMakeShared}>
            Make {w.visibility === "shared" ? "private" : "shared"}
          </Button>
        )}
        {!canEdit && (
          <Button variant="outline" size="sm" className="h-7 text-2xs text-destructive" onClick={onLeave}>
            Leave
          </Button>
        )}
        {canEdit && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" aria-label={`More actions for ${w.name}`} className="h-7 w-7 px-0 text-muted-foreground">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44 border-border bg-surface-raised">
              <DropdownMenuSeparator className="bg-border" />
              <DropdownMenuItem className="text-xs text-destructive focus:bg-surface focus:text-destructive" onSelect={onDelete}>
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </li>
  );
}

function WorkspacesSection() {
  const { canEdit, workspaceId, setWorkspaceId, myWorkspaces } = useWorkspace();
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [wsName, setWsName] = useState("");
  const createWs = useCreateWorkspace();
  const setVisibility = useSetWorkspaceVisibility();
  const deleteWs = useDeleteWorkspace();
  const leaveWs = useLeaveWorkspace();
  const [leaveId, setLeaveId] = useState<string | null>(null);
  const pendingLeave = myWorkspaces.find((w) => w.id === leaveId);
  const active = myWorkspaces.find((w) => w.id === openId);
  const pendingDelete = myWorkspaces.find((w) => w.id === confirmId);

  const manage = (id: string) => setOpenId(id);

  const submitWorkspace = async () => {
    if (!wsName.trim()) return;
    try {
      const ws = await createWs.mutateAsync({ name: wsName.trim() });
      setWsName("");
      setCreating(false);
      setWorkspaceId(ws.id);
      toast.success(`Created ${ws.name}`);
    } catch (e) {
      toast.error(errorMessage(e, "Could not create the workspace"));
    }
  };

  const toggleVisibility = async (w: WorkspaceView) => {
    const next = w.visibility === "shared" ? "private" : "shared";
    try {
      await setVisibility.mutateAsync({ workspaceId: w.id, visibility: next });
      toast.success(`${w.name} is now ${next === "shared" ? "Shared" : "Private"}`);
      if (next === "shared") setOpenId(w.id);
    } catch (e) {
      toast.error(errorMessage(e, "Could not change visibility"));
    }
  };

  return (
    <Card className="border-border bg-surface">
      <CardHeader className="flex-row items-center pb-2">
        <CardTitle className="text-sm font-medium">Workspaces</CardTitle>
        {/* any signed-in user can create a workspace (and becomes its owner) */}
        <Button
          size="sm"
          className="ml-auto h-7 bg-primary text-2xs text-primary-foreground hover:bg-primary/90"
          onClick={() => setCreating(true)}
        >
          <Plus className="mr-1 h-3 w-3" />
          New workspace
        </Button>
      </CardHeader>
      <CardContent className="p-0">
        <ul className="divide-y divide-border">
          {myWorkspaces.map((w) => (
            <WorkspaceRow
              key={w.id}
              w={w}
              canEdit={w.my_role === "owner"}
              onLeave={() => setLeaveId(w.id)}
              onManage={() => manage(w.id)}
              onDelete={() => setConfirmId(w.id)}
              onMakeShared={() => void toggleVisibility(w)}
            />
          ))}
        </ul>
      </CardContent>

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="border-border bg-surface sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">New workspace</DialogTitle>
            <DialogDescription className="text-xs">
              Workspaces group projects, their files and conversations.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="ws-name" className="text-2xs uppercase tracking-wider text-muted-foreground">
              Name
            </Label>
            <Input
              id="ws-name"
              value={wsName}
              onChange={(e) => setWsName(e.target.value)}
              placeholder="Research Lab"
              className="border-border bg-background text-sm"
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" size="sm" className="text-xs" onClick={() => setCreating(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={!wsName.trim() || createWs.isPending}
              className="bg-primary text-xs text-primary-foreground hover:bg-primary/90"
              onClick={submitWorkspace}
            >
              {createWs.isPending ? "Creating…" : "Create workspace"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {active && (
        <WorkspaceAccessDialog
          workspaceId={active.id}
          workspaceName={active.name}
          open={!!openId}
          onOpenChange={(v) => !v && setOpenId(null)}
          canManage={canEdit}
        />
      )}
      <AlertDialog open={!!leaveId} onOpenChange={(v) => !v && setLeaveId(null)}>
        <AlertDialogContent className="border-border bg-surface">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base">Leave workspace?</AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              You will lose access to “{pendingLeave?.name}” and its projects and files. To come back you
              will need to join again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 text-xs"
              onClick={async () => {
                const id = leaveId;
                if (!id) return;
                const name = pendingLeave?.name;
                try {
                  await leaveWs.mutateAsync(id);
                  if (id === workspaceId) {
                    const next = myWorkspaces.find((w) => w.id !== id);
                    if (next) setWorkspaceId(next.id);
                  }
                  toast.success(`You left ${name}`);
                } catch (e) {
                  toast.error(errorMessage(e, "Could not leave the workspace"));
                }
                setLeaveId(null);
              }}
            >
              Leave workspace
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={!!confirmId} onOpenChange={(v) => !v && setConfirmId(null)}>
        <AlertDialogContent className="border-border bg-surface">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base">Delete workspace?</AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              Deleting “{pendingDelete?.name}” also deletes all of its projects, files and conversations, and
              removes access for every member. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 text-xs"
              onClick={async () => {
                const id = confirmId;
                if (!id) return;
                const name = pendingDelete?.name;
                try {
                  await deleteWs.mutateAsync(id);
                  setConfirmId(null);
                  if (id === workspaceId) {
                    const next = myWorkspaces.find((w) => w.id !== id);
                    if (next) setWorkspaceId(next.id);
                  }
                  toast.success(`Deleted ${name}`);
                } catch (e) {
                  setConfirmId(null);
                  toast.error(errorMessage(e, "Could not delete the workspace"));
                }
              }}
            >
              Delete workspace
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

function ProjectsSection() {
  const { canEdit, workspaceId, projectId, setProjectId } = useWorkspace();
  const { data: list = [], isLoading } = useProjects(workspaceId);
  const createPrj = useCreateProject(workspaceId);
  const deletePrj = useDeleteProject(workspaceId);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const pendingDelete = list.find((p) => p.id === confirmId);

  const submit = async () => {
    if (!name.trim()) return;
    try {
      const p = await createPrj.mutateAsync({ name: name.trim(), description: description.trim() });
      setName("");
      setDescription("");
      setCreating(false);
      setProjectId(p.id);
      toast.success(`Created ${p.name}`);
    } catch (e) {
      toast.error(errorMessage(e, "Could not create the project"));
    }
  };

  return (
    <Card className="border-border bg-surface">
      <CardHeader className="flex-row items-center pb-2">
        <CardTitle className="text-sm font-medium">Projects</CardTitle>
        {canEdit && (
          <Button
            size="sm"
            className="ml-auto h-7 bg-primary text-2xs text-primary-foreground hover:bg-primary/90"
            onClick={() => setCreating(true)}
          >
            <Plus className="mr-1 h-3 w-3" />
            New project
          </Button>
        )}
      </CardHeader>
      <CardContent className="p-0">
        <ul className="divide-y divide-border">
          {list.map((p) => {
            const fileCount = p.file_count;
            const updatedAt = p.updated_at;
            return (
              <li key={p.id} className="flex items-center gap-3 px-4 py-2.5">
                <div className="min-w-0 flex-1">
                  <button
                    onClick={() => setProjectId(p.id)}
                    title={p.name}
                    className={`block max-w-full truncate text-left text-xs hover:underline ${
                      p.id === projectId ? "text-primary" : ""
                    }`}
                  >
                    {p.name}
                  </button>
                  <div className="mt-0.5 truncate text-2xs text-muted-foreground" title={p.description}>
                    {p.description || "No description"}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1 font-mono text-2xs text-muted-foreground">
                    <Link
                      to="/knowledge-base"
                      search={{ project: p.id }}
                      className="inline-flex items-center gap-0.5 text-foreground/80 hover:text-primary hover:underline"
                    >
                      {pluralize(fileCount, "file")} →
                    </Link>
                    {updatedAt && <span>· Updated {relativeTime(updatedAt)}</span>}
                  </div>
                </div>
                {canEdit && (
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Delete ${p.name}`}
                    className="h-7 shrink-0 px-2 text-muted-foreground hover:text-destructive"
                    onClick={() => setConfirmId(p.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </li>
            );
          })}
          {list.length === 0 && (
            <li className="p-4 text-2xs text-muted-foreground">{isLoading ? "Loading…" : "No projects in this workspace yet."}</li>
          )}
        </ul>
      </CardContent>

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="border-border bg-surface sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">New project</DialogTitle>
            <DialogDescription className="text-xs">
              Projects group the files and conversations inside this workspace.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="prj-name" className="text-2xs uppercase tracking-wider text-muted-foreground">
                Name
              </Label>
              <Input
                id="prj-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Regulatory Compliance Review"
                className="border-border bg-background text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prj-desc" className="text-2xs uppercase tracking-wider text-muted-foreground">
                Description
              </Label>
              <Textarea
                id="prj-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What this project collects and answers."
                className="min-h-20 border-border bg-background text-sm"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" size="sm" className="text-xs" onClick={() => setCreating(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={!name.trim() || createPrj.isPending}
              className="bg-primary text-xs text-primary-foreground hover:bg-primary/90"
              onClick={submit}
            >
              {createPrj.isPending ? "Creating…" : "Create project"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirmId} onOpenChange={(v) => !v && setConfirmId(null)}>
        <AlertDialogContent className="border-border bg-surface">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base">Delete “{pendingDelete?.name}”?</AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              This also deletes {pluralize(pendingDelete?.file_count ?? 0, "file")} in this project,
              along with their versions, chunks and conversations. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 text-xs"
              onClick={async () => {
                const id = confirmId!;
                const label = pendingDelete?.name;
                try {
                  await deletePrj.mutateAsync(id);
                  setConfirmId(null);
                  toast.success(`Deleted ${label}`); 
                } catch (e) {
                  setConfirmId(null);
                  toast.error(errorMessage(e, "Could not delete the project"));
                }
              }}
            >
              Delete project
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
