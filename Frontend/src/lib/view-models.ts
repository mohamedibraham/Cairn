// src/lib/view-models.ts
// UI-facing view-model types, built from ./api-types via ./adapters.ts.
// Not mock data — the real app data gets converted into these shapes.
import type { ArtifactContent } from "./artifact-content-types";

export type { ArtifactContent } from "./artifact-content-types";

export type ProcessingStatus = "queued" | "processing" | "chunked" | "failed";
export type EmbeddingStatus = "pending" | "embedding" | "completed" | "failed";
export type FileType = "pdf" | "txt" | "python";
export type ArtifactType =
  | "chart"
  | "diagram"
  | "summary"
  | "quiz"
  | "flashcards"
  | "mcq"
  | "keywords";

export interface Workspace {
  id: string;
  name: string;
  visibility: "private" | "shared";
}
export interface Project {
  id: string;
  workspace_id: string;
  name: string;
  description: string;
}
export interface FileVersion {
  id: string;
  file_id: string;
  version_number: number;
  processing_status: ProcessingStatus;
  embedding_status: EmbeddingStatus;
  uploaded_at: string;
}
export interface FileItem {
  id: string;
  project_id: string;
  name: string;
  type: FileType;
  current_version_id: string;
  created_by: string;
}
export interface Chunk {
  id: string;
  file_version_id: string;
  chunk_index: number;
  page_or_line_ref: string;
  content_excerpt: string;
}
export interface Conversation {
  id: string;
  project_id: string;
  title: string;
  scoped_file_ids: string[]; // [] = whole project
  created_by: string;
}
export interface MessageCitation {
  id: string;
  message_id: string;
  chunk_id: string;
}
export interface Message {
  id: string;
  conversation_id: string;
  role: "user" | "assistant";
  content: string;
  sender_name?: string;
}
export interface SearchSession {
  id: string;
  workspace_id: string;
  /** Present only for legacy project-scoped sessions; workspace search leaves it undefined. */
  project_id?: string;
  query: string;
  result_count: number;
  created_at: string;
  conversation_id?: string;
}

export interface GeneratedArtifact {
  id: string;
  artifact_type: ArtifactType;
  scope: { project_id: string } | { file_id: string };
  title: string;
  created_at: string;
  content: ArtifactContent;
}

export interface WorkspaceSearchHit {
  chunk: Chunk;
  file: FileItem;
  project: Project;
}