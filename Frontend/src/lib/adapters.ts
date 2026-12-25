import type * as T from "./api-types";
import type { ChatMessage, MessageBlock, RichCitation } from "./chat-api";
import type { ArtifactContent as AC } from "./artifact-content-types";
import { deriveLegacyBlocks } from "./legacy-artifacts";
import type {
  ArtifactContent,
  Chunk,
  Conversation,
  EmbeddingStatus,
  FileItem,
  FileType,
  FileVersion,
  GeneratedArtifact,
  Project,
  ProcessingStatus,
  SearchSession,
  Workspace,
  WorkspaceSearchHit,
} from "./view-models";

export type MemberRole = T.UserRole;
export interface Member { id: string; user_id: string; name: string; email: string; role: MemberRole }
export interface AccessRequest { id: string; name: string; email: string; requested_at: string }
export interface ShareInvite { token: string; url: string }

export type NameOf = (userId: string) => string;
export const shortId: NameOf = (id) => `User ${id.slice(0, 4)}`;

// ---------- workspaces / projects ----------
export type WorkspaceView = Workspace & { my_role: T.UserRole; project_count?: number };
export const toWorkspaceView = (w: T.WorkspaceSummary | T.WorkspaceRead): WorkspaceView => ({
  id: w.id,
  name: w.name,
  visibility: w.visibility,
  my_role: w.my_role,
  project_count: "project_count" in w ? w.project_count : undefined,
});

export type ProjectView = Project & { file_count: number; created_at: string; updated_at: string };
export const toProject = (p: T.ProjectRead): ProjectView => ({
  id: p.id,
  workspace_id: p.workspace_id,
  name: p.name,
  description: p.description ?? "",
  file_count: p.file_count,
  created_at: p.created_at,
  updated_at: p.updated_at,
});


export function stageToStatuses(
  stage: T.ProcessingStage,
  pipeline?: T.ProcessingEventRead[],
): { processing_status: ProcessingStatus; embedding_status: EmbeddingStatus } {
  switch (stage) {
    case "uploaded":
      return { processing_status: "queued", embedding_status: "pending" };
    case "extracting":
    case "extracted":
    case "chunking":
      return { processing_status: "processing", embedding_status: "pending" };
    case "chunked":
      return { processing_status: "chunked", embedding_status: "pending" };
    case "embedding":
    case "embedded":
    case "indexing":
      return { processing_status: "chunked", embedding_status: "embedding" };
    case "ready":
      return { processing_status: "chunked", embedding_status: "completed" };
    case "failed": {
      const failedAt = pipeline?.find((e) => e.status === "failed")?.stage;
      if (failedAt === "embedding" || failedAt === "embedded" || failedAt === "indexing") {
        return { processing_status: "chunked", embedding_status: "failed" };
      }
      return { processing_status: "failed", embedding_status: "failed" };
    }
  }
}

export const toFileVersion = (v: T.FileVersionRead, fileId: string): FileVersion => ({
  id: v.id,
  file_id: fileId,
  version_number: v.version_number,
  uploaded_at: v.created_at,
  ...stageToStatuses(v.status, v.pipeline),
});

export type FileView = FileItem & {
  current_version: FileVersion;
  chunk_count: number;
  error_message: string | null;
};

export const toFileView = (f: T.FileRead, projectId: string, nameOf: NameOf = shortId): FileView => ({
  id: f.id,
  project_id: projectId,
  name: f.filename,
  type: f.file_type,
  current_version_id: f.latest_version.id,
  created_by: nameOf(f.uploaded_by_id),
  current_version: toFileVersion(f.latest_version, f.id),
  chunk_count: f.latest_version.chunk_count,
  error_message: f.latest_version.error_message,
});

export const refLabel = (page: number | null | undefined, line: number | null | undefined) =>
  page != null ? `p. ${page}` : line != null ? `L. ${line}` : "";

export const previewToChunk = (c: T.ChunkPreviewRead, versionId: string): Chunk => ({
  id: c.id,
  file_version_id: versionId,
  chunk_index: c.chunk_index,
  page_or_line_ref: refLabel(c.page_number, c.line_start),
  content_excerpt: c.content,
});

export function toFileDetail(d: T.FileDetailRead, projectId: string, nameOf: NameOf = shortId) {
  return {
    file: toFileView(d, projectId, nameOf),
    versions: d.version_history.map((v) => toFileVersion(v, d.id)),
    chunks: d.chunk_preview.map((c) => previewToChunk(c, d.latest_version.id)),
  };
}


export const toConversation = (
  c: T.ConversationRead,
  projectId: string,
  nameOf: NameOf = shortId,
): Conversation & { created_at: string; scope: T.ConversationScope } => ({
  id: c.id,
  project_id: projectId,
  title: c.title,
  scoped_file_ids: c.scope === "file_subset" ? (c.file_ids ?? []) : [],
  created_by: nameOf(c.created_by),
  created_at: c.created_at,
  scope: c.scope,
});

const toBlock = (b: T.BlockRead): MessageBlock => {
  switch (b.type) {
    case "text":
      return { type: "text", text: b.text };
    case "artifact":
      return {
        type: "artifact",
        title: b.title,
        content: b.content as unknown as AC,
        ...(b.caption ? { caption: b.caption } : {}),
      };
    case "mismatch":
      return { type: "mismatch", requested: b.requested, reason: b.reason, alternatives: b.alternatives };
    case "code":
      return { type: "code", language: b.language, code: b.code, ...(b.filename ? { filename: b.filename } : {}) };
  }
};

export const toCitation = (c: T.CitationRead, messageId: string): RichCitation => ({
  id: `${messageId}:${c.citation_index}`,
  message_id: messageId,
  chunk_id: c.chunk_id,
  citation_index: c.citation_index,
  file_id: c.file_id,
  filename: c.filename,
  page_number: c.page_number,
  line_start: c.line_start,
  excerpt: c.excerpt,
  symbol: c.symbol ?? null,
});

export const toMessage = (m: T.MessageRead, conversationId: string): ChatMessage => ({
  id: m.id,
  conversation_id: conversationId,
  role: m.role,
  content: m.content,
  created_at: m.created_at,
  ...(m.author?.full_name ? { sender_name: m.author.full_name } : {}),
  // older backends return no blocks: fall back to the plain text
  blocks: m.blocks && m.blocks.length > 0 ? m.blocks.map(toBlock) : [{ type: "text", text: m.content }],
  citations: [...(m.citations ?? [])].sort((a, b) => a.citation_index - b.citation_index).map((c) => toCitation(c, m.id)),
});

/** Maps a whole conversation. Assistant replies that came back as plain text for an artifact request are upgraded when possible. */
export function toMessages(raw: T.MessageRead[], conversationId: string): ChatMessage[] {
  return raw.map((m, i) => {
    const msg = toMessage(m, conversationId);
    if (m.role === "assistant" && !(m.blocks && m.blocks.length > 0)) {
      const prevUser = raw
        .slice(0, i)
        .reverse()
        .find((x) => x.role === "user");
      const derived = prevUser ? deriveLegacyBlocks(prevUser.content, m.content) : null;
      if (derived) msg.blocks = derived;
    }
    return msg;
  });
}

export const fileTypeFromName = (name: string): FileType =>
  name.toLowerCase().endsWith(".pdf") ? "pdf" : name.toLowerCase().endsWith(".py") ? "python" : "txt";

/** Everything the Source Trace Rail needs, straight from a citation (no extra lookup). */
export function citationSource(c: RichCitation): { file: FileItem; chunk: Chunk } {
  return {
    file: {
      id: c.file_id,
      project_id: "",
      name: c.filename,
      type: fileTypeFromName(c.filename),
      current_version_id: "",
      created_by: "",
    },
    chunk: {
      id: c.chunk_id,
      file_version_id: "",
      chunk_index: c.citation_index,
      page_or_line_ref: refLabel(c.page_number, c.line_start),
      content_excerpt: c.excerpt,
    },
  };
}

// ---------- artifacts ----------
export const toArtifact = (a: T.ArtifactRead, projectId: string): GeneratedArtifact => ({
  id: a.id,
  artifact_type: a.type,
  scope: a.scope_type === "file" && a.scope_file_id ? { file_id: a.scope_file_id } : { project_id: projectId },
  title: a.title,
  created_at: a.created_at,
  // UI renders by content.type; make sure it is always present
  content: { ...(a.content as object), type: a.type } as ArtifactContent,
});

// ---------- search ----------
export const toSearchHit =
  (workspaceId: string) =>
  (r: T.SearchResultItem): WorkspaceSearchHit => ({
    chunk: {
      id: r.chunk_id,
      file_version_id: "",
      chunk_index: 0,
      page_or_line_ref: refLabel(r.page_number, r.line_start) || (r.symbol ?? ""),
      content_excerpt: r.excerpt,
    },
    file: {
      id: r.file_id,
      project_id: r.project_id,
      name: r.filename,
      type: fileTypeFromName(r.filename),
      current_version_id: "",
      created_by: "",
    },
    project: { id: r.project_id, workspace_id: workspaceId, name: r.project_name, description: "" },
  });

export const toSearchSession = (
  h: T.SearchHistoryItemRead,
  workspaceId: string,
): SearchSession & { project_name: string | null; conversation_project_id: string | null } => ({
  id: h.id,
  workspace_id: workspaceId,
  project_id: h.project_id ?? undefined,
  query: h.query_text,
  result_count: h.result_count,
  created_at: h.created_at,
  conversation_id: h.conversation_id ?? undefined,
  project_name: h.project_name,
  conversation_project_id: h.conversation_project_id ?? h.project_id ?? null,
});

// ---------- members / invites / requests ----------
export const toMember = (m: T.WorkspaceMemberRead): Member => ({
  id: m.id,
  user_id: m.user.id,
  name: m.user.full_name,
  email: m.user.email,
  role: m.role,
});
export const toAccessRequest = (r: T.WorkspaceJoinRequestRead): AccessRequest => ({
  id: r.id,
  name: r.user.full_name,
  email: r.user.email,
  requested_at: r.created_at,
});
/** Build the link from the FRONTEND origin (backend invite_url may point to another host). */
export const toShareInvite = (i: T.WorkspaceInviteRead): ShareInvite | null =>
  i.is_active ? { token: i.token, url: `${window.location.origin}/invite/${i.token}` } : null;

// ---------- activity ----------
export interface ActivityItem { id: string; actor: string; action: string; at: string }
export const toActivity = (a: T.ActivityRead): ActivityItem => ({ id: a.id, actor: a.actor_name, action: a.action, at: a.created_at });
