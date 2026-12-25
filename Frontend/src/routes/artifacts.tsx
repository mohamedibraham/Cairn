import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  BarChart3,
  Download,
  GitBranch,
  FileText,
  HelpCircle,
  Layers,
  ListChecks,
  Plus,
  Tags,
} from "lucide-react";
import { AppShell } from "@/components/app-shell/AppShell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ArtifactViewer } from "@/components/artifacts/ArtifactViewer";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useWorkspace } from "@/lib/workspace-context";
import {
  artifactScopeId,
  artifactScopeKind,
  artifactScopeLabel,
  downloadArtifact,
} from "@/lib/artifact-content";
import { type ArtifactType, type GeneratedArtifact } from "@/lib/view-models";
import { useArtifacts, useFiles, useGenerateArtifact, useProjects } from "@/lib/queries";
import { errorMessage } from "@/lib/http-client";

export const Route = createFileRoute("/artifacts")({
  head: () => ({
    meta: [
      { title: "Artifacts — Cairn" },
      { name: "description", content: "Generated summaries, quizzes, charts, diagrams, flashcards, MCQs, and keyword sets across your knowledge base." },
      { property: "og:title", content: "Artifacts — Cairn" },
      { property: "og:description", content: "Generated summaries, quizzes, charts, diagrams, flashcards, MCQs, and keyword sets across your knowledge base." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ArtifactsPage,
});

const ICONS: Record<ArtifactType, typeof BarChart3> = {
  chart: BarChart3,
  diagram: GitBranch,
  summary: FileText,
  quiz: HelpCircle,
  flashcards: Layers,
  mcq: ListChecks,
  keywords: Tags,
};

const TABS: { value: "all" | ArtifactType; label: string }[] = [
  { value: "all", label: "All" },
  { value: "chart", label: "Chart" },
  { value: "diagram", label: "Diagram" },
  { value: "summary", label: "Summary" },
  { value: "quiz", label: "Quiz" },
  { value: "flashcards", label: "Flashcards" },
  { value: "mcq", label: "MCQ" },
  { value: "keywords", label: "Keywords" },
];

function ArtifactsPage() {
  return (
    <AppShell title="Artifacts" actions={<NewArtifactAction />}>
      <ArtifactsBody />
    </AppShell>
  );
}

const GENERATABLE: { value: ArtifactType; label: string }[] = [
  { value: "summary", label: "Summary" },
  { value: "keywords", label: "Keywords" },
  { value: "chart", label: "Chart" },
  { value: "diagram", label: "Diagram" },
  { value: "quiz", label: "Quiz" },
  { value: "mcq", label: "MCQ" },
  { value: "flashcards", label: "Flashcards" },
];

function NewArtifactAction() {
  const { canEdit, workspaceId, projectId } = useWorkspace();
  const { data: files = [] } = useFiles(workspaceId, projectId);
  const generate = useGenerateArtifact(projectId);
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<ArtifactType>("summary");
  const [scope, setScope] = useState<string>("project"); 
  const [topic, setTopic] = useState("");
  if (!canEdit) return null;

  const readyFiles = files.filter(
    (f) => f.current_version.processing_status === "chunked" && f.current_version.embedding_status === "completed",
  );

  const submit = async () => {
    try {
      const a = await generate.mutateAsync({
        type,
        scope_type: scope === "project" ? "project" : "file",
        scope_file_id: scope === "project" ? null : scope,
        topic: topic.trim() || null,
      });
      toast.success(`Generated “${a.title}”`);
      setOpen(false);
      setTopic("");
    } catch (e) {
      toast.error(errorMessage(e, "Could not generate the artifact"));
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-md bg-primary px-2.5 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
      >
        <Plus className="size-3.5" />
        New artifact
      </button>
      <Dialog open={open} onOpenChange={(v) => !generate.isPending && setOpen(v)}>
        <DialogContent className="border-border bg-surface sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">New artifact</DialogTitle>
            <DialogDescription className="text-xs">
              Generated from this project's indexed sources. This can take a little while.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-2xs uppercase tracking-wider text-muted-foreground">Type</Label>
              <Select value={type} onValueChange={(v) => setType(v as ArtifactType)}>
                <SelectTrigger className="h-8 border-border bg-background text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {GENERATABLE.map((t) => (
                    <SelectItem key={t.value} value={t.value} className="text-xs">{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-2xs uppercase tracking-wider text-muted-foreground">Context</Label>
              <Select value={scope} onValueChange={setScope}>
                <SelectTrigger className="h-8 border-border bg-background text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="project" className="text-xs">Entire project</SelectItem>
                  {readyFiles.map((f) => (
                    <SelectItem key={f.id} value={f.id} className="text-xs">{f.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="art-topic" className="text-2xs uppercase tracking-wider text-muted-foreground">
                Topic (optional)
              </Label>
              <Input
                id="art-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. main risks and mitigations"
                className="h-8 border-border bg-background text-xs"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" size="sm" className="text-xs" disabled={generate.isPending} onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" className="text-xs" disabled={generate.isPending} onClick={submit}>
              {generate.isPending ? "Generating…" : "Generate"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ArtifactsBody() {
  const { workspaceId, projectId } = useWorkspace();
  const [type, setType] = useState<"all" | ArtifactType>("all");
  const [scopeKind, setScopeKind] = useState<"all" | "project" | "file">("all");
  const [scopeId, setScopeId] = useState<string>("all");
  const [open, setOpen] = useState<GeneratedArtifact | null>(null);

  const { data: all = [], isLoading, error } = useArtifacts(projectId);
  const { data: files = [] } = useFiles(workspaceId, projectId);
  const { data: projects = [] } = useProjects(workspaceId);
  const projectName = projects.find((p) => p.id === projectId)?.name;
  const fileName = (id: string) => files.find((f) => f.id === id)?.name;
  const labelFor = (a: GeneratedArtifact) => artifactScopeLabel(a, { file: fileName, ...(projectName ? { project: projectName } : {}) });

  const shown = useMemo(
    () =>
      all.filter((a) => {
        if (type !== "all" && a.artifact_type !== type) return false;
        if (scopeKind !== "all" && artifactScopeKind(a) !== scopeKind) return false;
        if (scopeId !== "all" && artifactScopeId(a) !== scopeId) return false;
        return true;
      }),
    [all, type, scopeKind, scopeId],
  );

  
  const scopeOptions = scopeKind === "file" ? files.map((f) => ({ id: f.id, label: f.name })) : [];

  return (
    <>
      <div className="mx-auto max-w-6xl p-6">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap gap-1">
            {TABS.map((t) => (
              <button
                key={t.value}
                onClick={() => setType(t.value)}
                className={`rounded-sm border px-2.5 py-1 font-mono text-2xs uppercase tracking-wider ${
                  type === t.value
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border text-muted-foreground hover:bg-surface-raised"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="ml-auto flex items-center gap-2">
            <span className="text-2xs uppercase tracking-wider text-muted-foreground">Context</span>
            <Select
              value={scopeKind}
              onValueChange={(v) => {
                setScopeKind(v as typeof scopeKind);
                setScopeId("all");
              }}
            >
              <SelectTrigger className="h-7 w-28 border-border bg-background text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">All contexts</SelectItem>
                <SelectItem value="project" className="text-xs">Project</SelectItem>
                <SelectItem value="file" className="text-xs">File</SelectItem>
              </SelectContent>
            </Select>
            {scopeKind === "file" && (
              <Select value={scopeId} onValueChange={setScopeId}>
                <SelectTrigger className="h-7 w-56 border-border bg-background text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="text-xs">
                    Any file
                  </SelectItem>
                  {scopeOptions.map((o) => (
                    <SelectItem key={o.id} value={o.id} className="text-xs">
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="rounded-md border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            Loading artifacts…
          </div>
        ) : error ? (
          <div className="rounded-md border border-dashed border-destructive/50 p-10 text-center text-sm text-destructive">
            {errorMessage(error)}
          </div>
        ) : shown.length === 0 ? (
          <div className="rounded-md border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            No artifacts match these filters.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((a) => {
              const Icon = ICONS[a.artifact_type];
              return (
                <Card
                  key={a.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setOpen(a)}
                  onKeyDown={(e) => e.key === "Enter" && setOpen(a)}
                  className="cursor-pointer border-border bg-surface transition-colors hover:bg-surface-raised"
                >
                  <CardContent className="p-4">
                    <div className="mb-3 flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-sm bg-primary/15 text-primary">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <span className="font-mono text-2xs uppercase tracking-wider text-muted-foreground">
                        {a.artifact_type}
                      </span>
                      <button
                        aria-label={`Download ${a.title}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          toast.success(`Downloaded ${downloadArtifact(a, labelFor(a))}`);
                        }}
                        className="ml-auto rounded-sm border border-border p-1 text-muted-foreground hover:bg-background hover:text-foreground"
                      >
                        <Download className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="text-sm font-medium">{a.title}</div>
                    <div className="mt-3 flex items-center justify-between font-mono text-2xs text-muted-foreground">
                      <span className="truncate">{labelFor(a)}</span>
                      <span>{new Date(a.created_at).toISOString().slice(0, 10)}</span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <ArtifactViewer artifact={open} onOpenChange={(v) => !v && setOpen(null)} />
    </>
  );
}
