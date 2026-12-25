import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { MessageSquare, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell/AppShell";
import { ConversationList } from "@/components/chat/ConversationList";
import { MessageThread } from "@/components/chat/MessageThread";
import { SourceTraceRail } from "@/components/chat/SourceTraceRail";
import { TraceProvider, useTrace } from "@/components/chat/TraceHoverContext";
import { Composer } from "@/components/chat/Composer";
import { ConversationHeader } from "@/components/chat/ConversationHeader";
import { SaveArtifactDialog } from "@/components/chat/SaveArtifactDialog";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useWorkspace } from "@/lib/workspace-context";
import type { ArtifactType } from "@/lib/view-models";
import type { ChatMessage, MessageBlock } from "@/lib/chat-api";
import { errorMessage } from "@/lib/http-client";
import {
  useConversations,
  useCreateConversation,
  useDeleteConversation,
  useFiles,
  useGenerateForMessage,
  useMessages,
  useProjects,
  useRegenerateMessage,
  useSaveArtifactFromMessage,
  useSendMessage,
  useUpdateConversation,
} from "@/lib/queries";


function MobileRail({
  open,
  onOpenChange,
  messages,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  messages: ChatMessage[];
}) {
  const { sticky } = useTrace();
  useEffect(() => {
    if (sticky && window.matchMedia("(max-width: 1023px)").matches) onOpenChange(true);
  }, [sticky]);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-[90vw] max-w-md p-0 lg:hidden">
        <SheetTitle className="sr-only">Sources</SheetTitle>
        <SourceTraceRail messages={messages} />
      </SheetContent>
    </Sheet>
  );
}

export const Route = createFileRoute("/chat")({
  head: () => ({
    meta: [
      { title: "Chat — Cairn" },
      { name: "description", content: "Ask questions across your project with cited answers and a persistent Source Trace Rail." },
      { property: "og:title", content: "Chat — Cairn" },
      { property: "og:description", content: "Ask questions across your project with cited answers and a persistent Source Trace Rail." },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { c?: string; project?: string } => ({
    c: typeof search['c'] === "string" ? (search['c'] as string) : undefined,
    project: typeof search['project'] === "string" ? (search['project'] as string) : undefined,
  }),
  component: ChatPage,
});

function ChatPage() {
  // AppShell owns the WorkspaceProvider, so the TopBar action is lifted via state.
  const [actions, setActions] = useState<ReactNode>(undefined);
  return (
    <AppShell title="Chat" actions={actions}>
      <ChatBody setActions={setActions} />
    </AppShell>
  );
}

function ChatBody({ setActions }: { setActions: (a: ReactNode) => void }) {
  const { c: requestedConvId, project: requestedProject } = Route.useSearch();
  const { workspaceId, projectId, setProjectId, canEdit } = useWorkspace();
  const { data: projects = [] } = useProjects(workspaceId);
  const { data: convs = [], isLoading: convsLoading } = useConversations(workspaceId, projectId);
  const { data: files = [] } = useFiles(workspaceId, projectId);

  const [activeConvId, setActiveConvId] = useState("");
  const [draft, setDraft] = useState(false); 
  const messagesQuery = useMessages(projectId, activeConvId || undefined);
  const msgs: ChatMessage[] = activeConvId ? (messagesQuery.data ?? []) : [];

  const createConv = useCreateConversation(projectId);
  const updateConv = useUpdateConversation(projectId);
  const deleteConv = useDeleteConversation(projectId);
  const send = useSendMessage(projectId);
  const regenerate = useRegenerateMessage(projectId, activeConvId);
  const generateForMessage = useGenerateForMessage(projectId, activeConvId);
  const saveArtifact = useSaveArtifactFromMessage(projectId);

  const [savingScope, setSavingScope] = useState(false);
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [artifactOpen, setArtifactOpen] = useState(false);
  const [artifactSourceId, setArtifactSourceId] = useState<string | null>(null);
  const [scopeOpen, setScopeOpen] = useState(false);
  const [railOpen, setRailOpen] = useState(false);
  const [railWidth, setRailWidth] = useState(340);
  const [sendError, setSendError] = useState<{ text: string; type?: ArtifactType } | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const sending = send.isPending;
  const readyCount = files.filter(
    (f) => f.current_version.processing_status === "chunked" && f.current_version.embedding_status === "completed",
  ).length;
  const processingCount = files.filter((f) => {
    const v = f.current_version;
    return v.processing_status !== "failed" && v.embedding_status !== "failed" && !(v.processing_status === "chunked" && v.embedding_status === "completed");
  }).length;
  const noSources = files.length === 0;

  
  useEffect(() => {
    if (requestedProject && requestedProject !== projectId) setProjectId(requestedProject);
    
  }, [requestedProject]);

  
  useEffect(() => {
    setDraft(false);
    setActiveConvId("");
    setSendError(null);
  }, [projectId]);

  
  useEffect(() => {
    if (draft || convsLoading) return;
    if (activeConvId && convs.some((c) => c.id === activeConvId)) return;
    const target = convs.find((c) => c.id === requestedConvId) ?? convs[0];
    setActiveConvId(target?.id ?? "");
  }, [convs, convsLoading, draft, activeConvId, requestedConvId]);

  const activeConv = convs.find((c) => c.id === activeConvId);

  const selectConv = (id: string) => {
    setDraft(false);
    setSendError(null);
    setActiveConvId(id);
  };

  const handleScopeChange = async (ids: string[]) => {
    if (!activeConv) return;
    setSavingScope(true);
    try {
      await updateConv.mutateAsync({ conversationId: activeConv.id, fileIds: ids });
      toast.success(ids.length === 0 ? "Scope set to whole project" : `Scope narrowed to ${ids.length} file(s)`);
    } catch (e) {
      toast.error(errorMessage(e, "Could not change the context"));
    } finally {
      setSavingScope(false);
    }
  };

  const handleSend = async (text: string, requestedType?: ArtifactType, conversationId: string = activeConvId) => {
    if (!conversationId) return;
    setSendError(null);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      await send.mutateAsync({
        conversationId,
        content: text,
        signal: ctrl.signal,
        ...(requestedType ? { requestedType } : {}),
      });
    } catch (e) {
      if (ctrl.signal.aborted) return; // stopped by the user
      setSendError({ text, ...(requestedType ? { type: requestedType } : {}) });
      toast.error(errorMessage(e, "Unable to generate response"));
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleRetry = () => {
    if (!sendError || !activeConv) return;
    const { text, type } = sendError;
    void handleSend(text, type);
  };

  const startConversation = async (text: string, requestedType?: ArtifactType) => {
    try {
      const conv = await createConv.mutateAsync({ title: text.slice(0, 60) });
      setDraft(false);
      setActiveConvId(conv.id);
      await handleSend(text, requestedType, conv.id);
    } catch (e) {
      toast.error(errorMessage(e, "Could not start the conversation"));
    }
  };

  // Opens a fresh, unsaved draft: nothing is persisted until the first message is sent.
  const startNew = () => {
    abortRef.current?.abort();
    setSendError(null);
    setDraft(true);
    setActiveConvId("");
  };

  const newButton = canEdit ? (
    <Button size="sm" onClick={startNew}>
      <Plus className="size-3.5" />
      New conversation
    </Button>
  ) : undefined;

  useEffect(() => {
    setActions(newButton);
    return () => setActions(undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canEdit]);

  const handleRegenerate = async (id: string) => {
    setRegeneratingId(id);
    try {
      await regenerate.mutateAsync(id);
    } catch (e) {
      toast.error(errorMessage(e, "Could not regenerate the answer"));
    } finally {
      setRegeneratingId(null);
    }
  };

  const handleGenerateType = async (id: string, type: ArtifactType) => {
    setGeneratingId(id);
    try {
      await generateForMessage.mutateAsync({ messageId: id, type });
    } catch (e) {
      toast.error(errorMessage(e, `Could not generate the ${type}`));
    } finally {
      setGeneratingId(null);
    }
  };

  const openSaveArtifact = (messageId: string) => {
    setArtifactSourceId(messageId);
    setArtifactOpen(true);
  };

  const sourceMessage = msgs.find((m) => m.id === artifactSourceId);
  const sourceBlock = sourceMessage?.blocks.find(
    (b): b is Extract<MessageBlock, { type: "artifact" }> => b.type === "artifact",
  );

  const suggestions = [
    "Summarize the main findings across these sources",
    "Compare the key differences between documents",
    "Find evidence for a specific claim",
  ];
  // shown in the middle column when no conversation is open (first time, or after pressing "New conversation")
  const emptyState = (
    <div className="flex h-full items-center justify-center p-6">
      <div className="w-full max-w-lg text-center">
        <MessageSquare className="mx-auto mb-3 size-6 text-primary" />
        <h2 className="text-lg font-semibold">Ask questions about your project</h2>
        <p className="mt-1 font-mono text-xs text-muted-foreground">
          {files.length} file{files.length === 1 ? "" : "s"} · {readyCount} ready · {processingCount} processing
        </p>
        {noSources ? (
          <p className="mt-4 text-sm text-muted-foreground">Add a source to start asking questions.</p>
        ) : (
          <>
            <div className="mt-5 space-y-2">
              {suggestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void startConversation(q)}
                  className="block w-full rounded-md border border-border bg-surface px-3 py-2 text-left text-sm hover:border-primary/60 hover:bg-surface-raised"
                >
                  {q}
                </button>
              ))}
            </div>
            <div className="mt-5 text-left">
              <Composer
                projectId={projectId}
                scopeLabel="Entire project"
                scopedFileIds={[]}
                onScopeChange={() => {}}
                onSend={(text, type) => void startConversation(text, type)}
                sending={sending || createConv.isPending}
                savingScope={false}
                scopeOpen={false}
                onScopeOpenChange={() => {}}
                error={false}
                onRetry={() => {}}
                onStop={handleStop}
                disabled={noSources}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );

  const scopeLabel =
    !activeConv || activeConv.scoped_file_ids.length === 0
      ? "Entire project"
      : `${activeConv.scoped_file_ids.length} file${activeConv.scoped_file_ids.length > 1 ? "s" : ""}`;

  const hasList = convs.length > 0;
  const gridClass =
    "grid h-full min-h-0 grid-cols-1 " +
    (hasList
      ? activeConv
        ? "md:[grid-template-columns:260px_1fr] lg:[grid-template-columns:260px_1fr_auto_var(--rail-w)]"
        : "md:[grid-template-columns:260px_1fr]"
      : activeConv
        ? "lg:[grid-template-columns:1fr_auto_var(--rail-w)]"
        : "");

  const startDrag = (e: React.PointerEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = railWidth;
    const move = (ev: PointerEvent) =>
      setRailWidth(Math.min(640, Math.max(260, startW + (startX - ev.clientX))));
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  return (
    <TraceProvider>
      <div
        className={gridClass}
        style={{ ["--rail-w" as string]: `${railWidth}px` }}
      >
        {hasList && (
          <div className="hidden min-h-0 md:block">
            <ConversationList
              items={convs}
              activeId={activeConv?.id ?? ""}
              onSelect={selectConv}
              {...(canEdit ? { onNew: startNew } : {})}
            />
          </div>
        )}
        {activeConv ? (
          <div className="flex h-full min-h-0 min-w-0 flex-col">
            <ConversationHeader
              key={activeConv.id}
              title={activeConv.title}
              projectName={projects.find((p) => p.id === activeConv.project_id)?.name ?? ""}
              contextLabel={scopeLabel}
              canEdit={canEdit}
              onRename={async (t) => {
                try {
                  await updateConv.mutateAsync({ conversationId: activeConv.id, title: t });
                  toast.success("Conversation renamed");
                } catch (e) {
                  toast.error(errorMessage(e, "Could not rename the conversation"));
                }
              }}
              onDelete={async () => {
                try {
                  await deleteConv.mutateAsync(activeConv.id);
                  setActiveConvId(""); // the effect above selects the next conversation
                  toast.success("Conversation deleted");
                } catch (e) {
                  toast.error(errorMessage(e, "Could not delete the conversation"));
                }
              }}
              onChangeContext={() => setScopeOpen(true)}
              onOpenSources={() => setRailOpen(true)}
            />
            <MessageThread
              messages={msgs}
              pendingAssistant={sending}
              regeneratingId={regeneratingId}
              onRegenerate={handleRegenerate}
              onSaveArtifact={openSaveArtifact}
              onGenerateType={handleGenerateType}
              generatingId={generatingId}
            />
            <Composer
              projectId={projectId}
              scopeLabel={scopeLabel}
              scopedFileIds={activeConv.scoped_file_ids}
              onScopeChange={handleScopeChange}
              onSend={(text, type) => void handleSend(text, type)}
              sending={sending}
              savingScope={savingScope}
              scopeOpen={scopeOpen}
              onScopeOpenChange={setScopeOpen}
              error={!!sendError}
              onRetry={handleRetry}
              onStop={handleStop}
              disabled={noSources}
            />
          </div>
        ) : (
          <div className="min-h-0 min-w-0">{emptyState}</div>
        )}
        {activeConv && (
          <>
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize sources panel"
              onPointerDown={startDrag}
              className="hidden w-1 cursor-col-resize bg-border/40 transition-colors hover:bg-trace/60 lg:block"
            />
            <div className="hidden min-h-0 lg:block">
              <SourceTraceRail messages={msgs} />
            </div>
          </>
        )}
      </div>
      <MobileRail open={railOpen} onOpenChange={setRailOpen} messages={msgs} />
      <SaveArtifactDialog
        open={artifactOpen}
        onOpenChange={setArtifactOpen}
        projectId={projectId}
        {...(sourceBlock ? { defaultType: sourceBlock.content.type } : {})}
        onSave={(payload) => {
          if (!artifactSourceId) return;
          saveArtifact.mutate(
            {
              messageId: artifactSourceId,
              type: payload.artifact_type,
              title: sourceBlock?.title ?? "Saved from chat",
              selectedContent: sourceMessage?.content ?? "",
              scope: payload.scope,
              ...(sourceBlock && sourceBlock.content.type === payload.artifact_type
                ? { content: sourceBlock.content as unknown as Record<string, unknown> }
                : {}),
            },
            {
              onSuccess: () =>
                toast.success(
                  `Saved ${payload.artifact_type} artifact — scope ${"project_id" in payload.scope ? "project" : "file"}`,
                ),
              onError: (e) => toast.error(errorMessage(e, "Could not save the artifact")),
            },
          );
        }}
      />
    </TraceProvider>
  );
}
