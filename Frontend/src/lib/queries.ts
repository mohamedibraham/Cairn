import { useCallback } from "react";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import * as WS from "./workspace-api";
import * as KB from "./kb-api";
import * as CHAT from "./chat-api";
import type { ChatMessage } from "./chat-api";
import * as ART from "./artifacts-api";
import * as SEARCH from "./search-api";
import * as A from "./adapters";
import { ApiError, apiRequest } from "./http-client";
import { useUser } from "./auth-store";
import type { ArtifactGenerateRequest, ArtifactScope, ArtifactType, SearchScope, UserRole, WorkspaceVisibility } from "./api-types";

export const qk = {
  workspaces: ["workspaces"] as const,
  dashboard: (wid: string) => ["dashboard", wid] as const,
  members: (wid: string) => ["members", wid] as const,
  invite: (wid: string) => ["invite", wid] as const,
  requests: (wid: string) => ["requests", wid] as const,
  projects: (wid: string) => ["projects", wid] as const,
  files: (pid: string) => ["files", pid] as const,
  file: (pid: string, fid: string) => ["file", pid, fid] as const,
  conversations: (pid: string) => ["conversations", pid] as const,
  messages: (cid: string) => ["messages", cid] as const,
  artifacts: (pid: string) => ["artifacts", pid] as const,
  searchHistory: (wid: string) => ["search-history", wid] as const,
  activity: (wid: string) => ["activity", wid] as const,
};


function useAuthed() {
  return !!useUser();
}


export function useWorkspaces() {
  const enabled = useAuthed();
  return useQuery({
    queryKey: qk.workspaces,
    enabled,
    queryFn: async () => (await WS.listWorkspaces()).map(A.toWorkspaceView),
  });
}

export function useDashboard(workspaceId: string) {
  const enabled = useAuthed() && !!workspaceId;
  return useQuery({ queryKey: qk.dashboard(workspaceId), enabled, queryFn: () => WS.getDashboard(workspaceId) });
}

export function useCreateWorkspace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { name: string; visibility?: WorkspaceVisibility }) => WS.createWorkspace(v.name, v.visibility),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.workspaces }),
  });
}
export function useSetWorkspaceVisibility() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { workspaceId: string; visibility: WorkspaceVisibility }) =>
      WS.updateWorkspace(v.workspaceId, { visibility: v.visibility }),
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: qk.workspaces });
      qc.invalidateQueries({ queryKey: qk.invite(v.workspaceId) });
    },
  });
}
export function useLeaveWorkspace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (workspaceId: string) =>
      apiRequest(`/workspaces/${workspaceId}/members/leave`, { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.workspaces }),
  });
}

export function useDeleteWorkspace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (workspaceId: string) => WS.deleteWorkspace(workspaceId),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.workspaces }),
  });
}


export function useProjects(workspaceId: string) {
  const enabled = useAuthed() && !!workspaceId;
  return useQuery({
    queryKey: qk.projects(workspaceId),
    enabled,
    queryFn: async () => (await WS.listProjects(workspaceId)).map(A.toProject),
  });
}
export function useCreateProject(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { name: string; description?: string }) => WS.createProject(workspaceId, v.name, v.description),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.projects(workspaceId) });
      qc.invalidateQueries({ queryKey: qk.workspaces });
      qc.invalidateQueries({ queryKey: qk.dashboard(workspaceId) });
    },
  });
}
export function useDeleteProject(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (projectId: string) => WS.deleteProject(workspaceId, projectId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.projects(workspaceId) });
      qc.invalidateQueries({ queryKey: qk.workspaces });
      qc.invalidateQueries({ queryKey: qk.dashboard(workspaceId) });
    },
  });
}


export function useMembers(workspaceId: string, enabledFlag = true) {
  const enabled = useAuthed() && !!workspaceId && enabledFlag;
  return useQuery({
    queryKey: qk.members(workspaceId),
    enabled,
    retry: false,
    staleTime: 5 * 60 * 1000,   
    queryFn: async () => (await WS.listMembers(workspaceId)).map(A.toMember),
  });
}

export function useNameOf(workspaceId: string): A.NameOf {
  const { data } = useMembers(workspaceId);
  return useCallback(
    (id: string) => data?.find((m) => m.user_id === id)?.name ?? A.shortId(id),
    [data],
  );
}
export function useSetMemberRole(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { memberId: string; role: UserRole }) => WS.updateMemberRole(workspaceId, v.memberId, v.role),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.members(workspaceId) });
      qc.invalidateQueries({ queryKey: qk.activity(workspaceId) });
    },
  });
}
export function useRemoveMember(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (memberId: string) => WS.removeMember(workspaceId, memberId),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.members(workspaceId) }),
  });
}
export function useInvite(workspaceId: string, enabledFlag = true) {
  const enabled = useAuthed() && !!workspaceId && enabledFlag;
  return useQuery({
    queryKey: qk.invite(workspaceId),
    enabled,
    retry: false,
    queryFn: async () => {
      try {
        return A.toShareInvite(await WS.getInvite(workspaceId));
      } catch (e) {
        if (e instanceof ApiError && (e.status === 404 || e.status === 403)) return null; 
        throw e;
      }
    },
  });
}
export function useRegenerateInvite(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => WS.regenerateInvite(workspaceId),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.invite(workspaceId) }),
  });
}
export function useRevokeInvite(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => WS.revokeInvite(workspaceId),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.invite(workspaceId) }),
  });
}
export function useJoinRequests(workspaceId: string, enabledFlag = true) {
  const enabled = useAuthed() && !!workspaceId && enabledFlag;
  return useQuery({
    queryKey: qk.requests(workspaceId),
    enabled,
    retry: false,
    queryFn: async () => (await WS.listJoinRequests(workspaceId)).filter((r) => r.status === "pending").map(A.toAccessRequest),
  });
}
export function useResolveRequest(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { requestId: string; action: "approve" | "reject" }) =>
      v.action === "approve" ? WS.approveRequest(workspaceId, v.requestId) : WS.rejectRequest(workspaceId, v.requestId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.requests(workspaceId) });
      qc.invalidateQueries({ queryKey: qk.members(workspaceId) });
    },
  });
}
export function useActivity(workspaceId: string, enabledFlag = true) {
  const enabled = useAuthed() && !!workspaceId && enabledFlag;
  return useQuery({
    queryKey: qk.activity(workspaceId),
    enabled,
    retry: false,
    queryFn: async () => (await WS.getActivity(workspaceId)).map(A.toActivity),
  });
}
export function useJoinWorkspace() {
  return useMutation({ mutationFn: (token: string) => WS.joinByToken(token) });
}


const TERMINAL = new Set(["ready", "failed"]);

const pollWhileProcessing = (q: { state: { data: { latest_version: { status: string } }[] | undefined } }) =>
  q.state.data?.some((f) => !TERMINAL.has(f.latest_version.status)) ? 2500 : false;

/** Polls every 2.5s while any file is still being processed. */
export function useFiles(workspaceId: string, projectId: string) {
  const enabled = useAuthed() && !!projectId;
  const nameOf = useNameOf(workspaceId);
  return useQuery({
    queryKey: qk.files(projectId),
    enabled,
    queryFn: () => KB.fetchFiles(projectId),
    refetchInterval: pollWhileProcessing,
    select: (data) => data.map((f) => A.toFileView(f, projectId, nameOf)),
  });
}
export function useFileDetail(workspaceId: string, projectId: string, fileId: string | undefined) {
  const enabled = useAuthed() && !!projectId && !!fileId;
  const nameOf = useNameOf(workspaceId);
  return useQuery({
    queryKey: qk.file(projectId, fileId ?? ""),
    enabled,
    queryFn: () => KB.fetchFileDetail(projectId, fileId!),
    refetchInterval: (q) => (q.state.data && !TERMINAL.has(q.state.data.latest_version.status) ? 2500 : false),
    select: (d) => A.toFileDetail(d, projectId, nameOf),
  });
}
function invalidateFiles(qc: ReturnType<typeof useQueryClient>, projectId: string) {
  qc.invalidateQueries({ queryKey: qk.files(projectId) });
  qc.invalidateQueries({ queryKey: ["file", projectId] });
  qc.invalidateQueries({ queryKey: ["projects"] }); // file_count
  qc.invalidateQueries({ queryKey: ["dashboard"] });
}
export function useUploadFile(projectId: string) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (file: File) => KB.uploadFile(projectId, file), onSuccess: () => invalidateFiles(qc, projectId) });
}
export function useUploadNewVersion(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { fileId: string; file: File }) => KB.uploadNewVersion(projectId, v.fileId, v.file),
    onSuccess: () => invalidateFiles(qc, projectId),
  });
}
export function useReprocessFile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { projectId: string; fileId: string }) => KB.reprocessFile(v.projectId, v.fileId),
    onSuccess: (_d, v) => invalidateFiles(qc, v.projectId),
  });
}
export function useDeleteFile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { projectId: string; fileId: string }) => KB.deleteFile(v.projectId, v.fileId),
    onSuccess: (_d, v) => invalidateFiles(qc, v.projectId),
  });
}


export function useWorkspaceFiles(workspaceId: string) {
  const authed = useAuthed();
  const nameOf = useNameOf(workspaceId);
  const { data: projects = [] } = useProjects(workspaceId);
  const results = useQueries({
    queries: projects.map((p) => ({
      queryKey: qk.files(p.id),
      enabled: authed,
      queryFn: () => KB.fetchFiles(p.id),
      refetchInterval: pollWhileProcessing,
    })),
  });
  const files = results.flatMap((r, i) => (r.data ?? []).map((f) => A.toFileView(f, projects[i]!.id, nameOf)));
  return { files, isLoading: results.some((r) => r.isLoading) };
}


export function useConversations(workspaceId: string, projectId: string) {
  const enabled = useAuthed() && !!projectId;
  const nameOf = useNameOf(workspaceId);
  return useQuery({
    queryKey: qk.conversations(projectId),
    enabled,
    queryFn: () => CHAT.fetchConversations(projectId),
    select: (d) => d.map((c) => A.toConversation(c, projectId, nameOf)),
  });
}
export function useCreateConversation(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { title: string; fileIds?: string[] }) => {
      const files = v.fileIds ?? [];
      return CHAT.createConversation(projectId, v.title, files.length > 0 ? "file_subset" : "entire_project", files);
    },
    
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: qk.conversations(projectId) }),
        qc.invalidateQueries({ queryKey: ["dashboard"] }),
      ]),
  });
}

export function useUpdateConversation(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { conversationId: string; title?: string; fileIds?: string[] }) =>
      CHAT.updateConversation(projectId, v.conversationId, {
        ...(v.title !== undefined ? { title: v.title } : {}),
        ...(v.fileIds !== undefined
          ? { scope: v.fileIds.length > 0 ? ("file_subset" as const) : ("entire_project" as const), file_ids: v.fileIds }
          : {}),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.conversations(projectId) });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
export function useDeleteConversation(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (conversationId: string) => CHAT.deleteConversation(projectId, conversationId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.conversations(projectId) });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
export function useMessages(projectId: string, conversationId: string | undefined) {
  const enabled = useAuthed() && !!projectId && !!conversationId;
  return useQuery({
    queryKey: qk.messages(conversationId ?? ""),
    enabled,
    queryFn: async () => A.toMessages(await CHAT.fetchMessages(projectId, conversationId!), conversationId!),
  });
}

export function useSendMessage(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { conversationId: string; content: string; requestedType?: ArtifactType; signal?: AbortSignal }) =>
      CHAT.sendMessage(projectId, v.conversationId, v.content, v.requestedType, v.signal),
    onMutate: async (v) => {
      const key = qk.messages(v.conversationId);
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<ChatMessage[]>(key);
      const optimistic: ChatMessage = {
        id: `tmp_${Date.now()}`,
        conversation_id: v.conversationId,
        role: "user",
        content: v.content,
        created_at: new Date().toISOString(),
        blocks: [{ type: "text", text: v.content }],
        citations: [],
      };
      qc.setQueryData<ChatMessage[]>(key, (old) => [...(old ?? []), optimistic]);
      return { prev, key };
    },
    onError: (_e, _v, ctx) => {
      if (ctx) qc.setQueryData(ctx.key, ctx.prev);
    },
    onSettled: (_d, _e, v) => {
      qc.invalidateQueries({ queryKey: qk.messages(v.conversationId) });
      qc.invalidateQueries({ queryKey: qk.conversations(projectId) });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
export function useRegenerateMessage(projectId: string, conversationId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (messageId: string) => CHAT.regenerateMessage(projectId, conversationId, messageId),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.messages(conversationId) }),
  });
}

export function useGenerateForMessage(projectId: string, conversationId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { messageId: string; type: ArtifactType }) =>
      CHAT.generateArtifactForMessage(projectId, conversationId, v.messageId, v.type),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.messages(conversationId) }),
  });
}


export function useArtifacts(projectId: string, filters?: { type?: ArtifactType; scope_type?: ArtifactScope }) {
  const enabled = useAuthed() && !!projectId;
  return useQuery({
    queryKey: [...qk.artifacts(projectId), filters ?? {}],
    enabled,
    queryFn: async () => (await ART.fetchArtifacts(projectId, filters)).map((a) => A.toArtifact(a, projectId)),
  });
}
export function useGenerateArtifact(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (req: ArtifactGenerateRequest) => ART.generateArtifact(projectId, req),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.artifacts(projectId) }),
  });
}
export function useSaveArtifactFromMessage(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: {
      messageId: string;
      type: ArtifactType;
      title: string;
      selectedContent: string;
      scope: { project_id: string } | { file_id: string };
      content?: Record<string, unknown>;
    }) =>
      ART.saveArtifactFromMessage(projectId, v.messageId, {
        type: v.type,
        title: v.title,
        selected_content: v.selectedContent,
        scope_type: "file_id" in v.scope ? "file" : "project",
        scope_file_id: "file_id" in v.scope ? v.scope.file_id : null,
        content: v.content ?? null,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.artifacts(projectId) }),
  });
}


export function useSearchHistory(workspaceId: string) {
  const enabled = useAuthed() && !!workspaceId;
  return useQuery({
    queryKey: qk.searchHistory(workspaceId),
    enabled,
    queryFn: () => SEARCH.fetchSearchHistory(workspaceId),
    select: (d) => d.map((h) => A.toSearchSession(h, workspaceId)),
  });
}
export function useWorkspaceSearch(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { query: string; scope?: SearchScope; projectId?: string }) => {
      const r = await SEARCH.searchLive(workspaceId, v.query, v.scope ?? "workspace", v.projectId);
      return { queryId: r.query_id, hits: r.results.map(A.toSearchHit(workspaceId)) };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.searchHistory(workspaceId) }),
  });
}
