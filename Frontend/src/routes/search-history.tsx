import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Search } from "lucide-react";
import { AppShell } from "@/components/app-shell/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useWorkspace } from "@/lib/workspace-context";
import type { WorkspaceSearchHit } from "@/lib/view-models";
import { useSearchHistory, useWorkspaceSearch } from "@/lib/queries";
import { errorMessage } from "@/lib/http-client";

export const Route = createFileRoute("/search-history")({
  head: () => ({
    meta: [
      { title: "Search History — Cairn" },
      { name: "description", content: "Search every project in the active workspace and review previous search sessions." },
      { property: "og:title", content: "Search History — Cairn" },
      { property: "og:description", content: "Search every project in the active workspace and review previous search sessions." },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  return (
    <AppShell title="Search History">
      <SearchBody />
    </AppShell>
  );
}

function SearchBody() {
  const { workspaceId, myWorkspaces } = useWorkspace();
  const workspace = myWorkspaces.find((w) => w.id === workspaceId);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<WorkspaceSearchHit[] | null>(null);
  const [filter, setFilter] = useState("");
  const search = useWorkspaceSearch(workspaceId);
  const history = useSearchHistory(workspaceId);
  const sessions = history.data ?? [];
  const searching = search.isPending;

  
  useEffect(() => {
    setResults(null);
    setQ("");
  }, [workspaceId]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!q.trim() || searching) return;
    setResults(null);
    try {
      const r = await search.mutateAsync({ query: q.trim() });
      setResults(r.hits);
    } catch (err) {
      toast.error(errorMessage(err, "Search failed"));
    }
  };

  const filtered = useMemo(() => {
    const f = filter.trim().toLowerCase();
    if (!f) return sessions;
    return sessions.filter((s) => s.query.toLowerCase().includes(f));
  }, [sessions, filter]);

  return (
    <div className="mx-auto max-w-4xl space-y-8 p-6">
      <section>
        <h2 className="mb-3 font-mono text-2xs uppercase tracking-wider text-muted-foreground">
          Search — {workspace?.name ?? "workspace"} (all projects)
        </h2>
        <form onSubmit={onSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search chunks across every project in this workspace…"
              className="border-border bg-surface pl-8 text-sm"
            />
          </div>
          <Button
            type="submit"
            disabled={searching || !q.trim()}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {searching ? "Searching…" : "Search"}
          </Button>
        </form>

        {searching && (
          <ol className="mt-4 space-y-2">
            {[0, 1, 2].map((i) => (
              <li key={i} className="rounded-md border border-border bg-background p-2">
                <div className="mb-2 flex items-center gap-2">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="ml-auto h-3 w-10" />
                </div>
                <Skeleton className="h-3 w-full" />
              </li>
            ))}
          </ol>
        )}

        {!searching && results !== null && (
          <>
            {results.length === 0 ? (
              <p className="mt-4 text-2xs text-muted-foreground">No matching chunks in this workspace.</p>
            ) : (
              <ol className="mt-4 space-y-2">
                {results.map((hit, i) => (
                  <li key={hit.chunk.id} className="rounded-md border border-border bg-background p-2">
                    <div className="mb-1 flex items-center gap-2">
                      <span className="font-mono text-2xs text-trace">[{i + 1}]</span>
                      <span className="truncate text-xs font-medium" title={hit.file.name}>
                        {hit.file.name}
                      </span>
                      <span
                        className="truncate rounded-sm border border-border px-1.5 py-0.5 font-mono text-2xs text-muted-foreground"
                        title={hit.project.name}
                      >
                        {hit.project.name}
                      </span>
                      <span className="ml-auto shrink-0 font-mono text-2xs text-muted-foreground">
                        {hit.chunk.page_or_line_ref}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {hit.chunk.content_excerpt}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center gap-3">
          <h2 className="text-2xs uppercase tracking-wider text-muted-foreground">Past searches</h2>
          <Input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter past searches…"
            className="ml-auto h-7 w-56 border-border bg-surface text-xs"
          />
        </div>
        {filtered.length === 0 ? (
          <p className="rounded-md border border-border bg-surface p-4 text-2xs text-muted-foreground">
            {sessions.length === 0
              ? "No searches yet in this workspace. Run a search above to start building history."
              : "No past searches match this filter."}
          </p>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-md border border-border bg-surface">
            {filtered.map((s) => {
              const scopeLabel = s.project_name ?? "All projects";
              return (
                <li key={s.id} className="flex items-center gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs" title={s.query}>{s.query}</div>
                    <div className="mt-0.5 font-mono text-2xs text-muted-foreground">
                      {scopeLabel} · {s.result_count} result{s.result_count === 1 ? "" : "s"} ·{" "}
                      {new Date(s.created_at).toISOString().slice(0, 16).replace("T", " ")}
                    </div>
                  </div>
                  {s.conversation_id ? (
                    <Link
                      to="/chat"
                      search={{
                        c: s.conversation_id,
                        ...(s.conversation_project_id ? { project: s.conversation_project_id } : {}),
                      }}
                      className="shrink-0 text-2xs text-primary hover:underline"
                    >
                      Open conversation →
                    </Link>
                  ) : (
                    <span className="shrink-0 font-mono text-2xs text-muted-foreground">no conversation</span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
