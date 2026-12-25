// src/lib/api-types.ts — mirrors the backend Pydantic schemas (from openapi.json)

export type UUID = string;

export type UserRole = "owner" | "editor" | "viewer";
export type WorkspaceVisibility = "private" | "shared";
export type FileType = "pdf" | "txt" | "python";
export type ProcessingStage =
  | "uploaded" | "extracting" | "extracted" | "chunking" | "chunked"
  | "embedding" | "embedded" | "indexing" | "ready" | "failed";
export type ConversationScope = "entire_project" | "file_subset";
export type ArtifactType = "summary" | "chart" | "diagram" | "quiz" | "mcq" | "flashcards" | "keywords";
export type ArtifactScope = "file" | "project";
export type SearchScope = "workspace" | "project";

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}
export interface UserRead { id: UUID; email: string; full_name: string; is_active: boolean }

export interface WorkspaceSummary { id: UUID; name: string; visibility: WorkspaceVisibility; my_role: UserRole; project_count: number }
export interface WorkspaceRead { id: UUID; name: string; visibility: WorkspaceVisibility; owner_id: UUID; my_role: UserRole; created_at: string }
export interface ProjectRead { id: UUID; workspace_id: UUID; name: string; description: string | null; file_count: number; created_at: string; updated_at: string }

export interface ProcessingEventRead { stage: ProcessingStage; status: "pending" | "in_progress" | "done" | "failed"; error_message: string | null; created_at: string }
export interface FileVersionRead {
  id: UUID; version_number: number; status: ProcessingStage; chunk_count: number;
  error_message: string | null; uploaded_by_id: UUID; created_at: string; pipeline?: ProcessingEventRead[];
}
export interface FileRead { id: UUID; filename: string; file_type: FileType; uploaded_by_id: UUID; latest_version: FileVersionRead }
export interface ChunkPreviewRead {
  id: UUID; chunk_index: number; content: string; page_number: number | null;
  line_start: number | null; line_end: number | null; symbol?: string | null; chunk_type?: string | null;
}
export interface FileDetailRead extends FileRead { version_history: FileVersionRead[]; chunk_preview: ChunkPreviewRead[] }

export interface ConversationRead {
  id: UUID; title: string; scope: ConversationScope;
  file_ids?: UUID[]; // [] / missing = whole project
  created_by: UUID; created_at: string;
}
export interface ConversationUpdate { title?: string; scope?: ConversationScope; file_ids?: UUID[] }
export interface CitationRead {
  citation_index: number; chunk_id: UUID; file_id: UUID; filename: string; page_number: number | null;
  line_start: number | null; excerpt: string; symbol?: string | null;
}
export interface AuthorRead { id: UUID; full_name: string }
export type BlockRead =
  | { type: "text"; text: string }
  | { type: "artifact"; title: string; caption?: string | null; content: Record<string, unknown> } // content = ArtifactContent (has its own `type`)
  | { type: "mismatch"; requested: ArtifactType; reason: string; alternatives: ArtifactType[] }
  | { type: "code"; language: string; code: string; filename?: string | null };
export interface MessageRead {
  id: UUID; role: "user" | "assistant"; content: string; created_at: string;
  citations?: CitationRead[];
  blocks?: BlockRead[];
  author?: AuthorRead | null; // who wrote a user message
}
export interface SendMessageRequest { content: string; requested_artifact_type?: ArtifactType | null }

export interface ArtifactRead {
  id: UUID; type: ArtifactType; title: string; scope_type: ArtifactScope; scope_file_id: UUID | null;
  content: Record<string, unknown>; source_message_id: UUID | null; created_at: string;
}
export interface ArtifactGenerateRequest {
  type: ArtifactType; scope_type?: ArtifactScope; scope_file_id?: UUID | null; topic?: string | null;
  count?: number | null; difficulty?: string | null; question_types?: string[] | null; chart_type?: string | null; force?: boolean;
}

export interface SearchResultItem {
  chunk_id: UUID; file_id: UUID; filename: string; project_id: UUID; project_name: string;
  excerpt: string; score: number; symbol?: string | null;
  page_number?: number | null; line_start?: number | null;
}
export interface SearchResponse { query_id: UUID; results: SearchResultItem[]; result_count: number }
export interface SearchHistoryItemRead {
  id: UUID; query_text: string; scope: SearchScope; project_id: UUID | null; project_name: string | null;
  result_count: number; conversation_id: UUID | null;
  conversation_project_id?: UUID | null; // project that owns conversation_id (for deep links)
  created_at: string;
}

// ---- workspace management / dashboard ----
export type JoinRequestStatus = "pending" | "approved" | "rejected";
export interface WorkspaceMemberRead { id: UUID; user: UserRead; role: UserRole; joined_at: string }
export interface WorkspaceJoinRequestRead { id: UUID; user: UserRead; status: JoinRequestStatus; created_at: string }
export interface WorkspaceInviteRead { token: string; invite_url: string; created_at: string; is_active: boolean }
export interface FileProcessingSummary { file_id: UUID; filename: string; status: string }
export interface FileSummary { id: UUID; filename: string; status: string; uploaded_by: UserRead }
export interface ConversationSummary { id: UUID; title: string; context_label: string; message_count: number }
export interface WorkspaceDashboardRead {
  workspace: WorkspaceRead;
  project_count: number;
  file_count: number;
  conversation_count: number;
  files_processing: FileProcessingSummary[];
  recent_files: FileSummary[];
  recent_conversations: ConversationSummary[];
}

// ---- activity / profile ----
export interface ActivityRead { id: UUID; actor_name: string; action: string; created_at: string }
export interface UserUpdate { full_name?: string; email?: string }
