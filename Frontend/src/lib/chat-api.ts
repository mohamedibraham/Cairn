import { apiRequest } from "./http-client";
import type { ArtifactContent } from "./artifact-content-types";
import type { ArtifactType, Message, MessageCitation } from "./view-models";
import type * as T from "./api-types";


export interface RichCitation extends MessageCitation {
  citation_index: number;
  file_id: string;
  filename: string;
  page_number: number | null;
  line_start: number | null;
  excerpt: string;
  symbol?: string | null;
}

export type MessageBlock =
  | { type: "text"; text: string }
  | { type: "artifact"; title: string; caption?: string; content: ArtifactContent }
  | { type: "mismatch"; requested: ArtifactType; reason: string; alternatives: ArtifactType[] }
  | { type: "code"; language: string; code: string; filename?: string };

export interface ChatMessage extends Message {
  blocks: MessageBlock[];
  citations: RichCitation[];
  created_at: string;
}


const isZeroBased = (all: RichCitation[]) => all.length > 0 && Math.min(...all.map((c) => c.citation_index)) === 0;


export function findCitation(all: RichCitation[], n: number): RichCitation | undefined {
  const target = isZeroBased(all) ? n - 1 : n;
  return all.find((c) => c.citation_index === target);
}


export function citationNumber(c: RichCitation, all: RichCitation[]): number {
  return isZeroBased(all) ? c.citation_index + 1 : c.citation_index;
}

export { detectRequestedType } from "./artifact-intent";


const base = (projectId: string) => `/projects/${projectId}/conversations`;

export const fetchConversations = (projectId: string) =>
  apiRequest<T.ConversationRead[]>(`${base(projectId)}/`);

export const createConversation = (
  projectId: string,
  title: string,
  scope: T.ConversationScope = "entire_project",
  file_ids?: string[],
) =>
  apiRequest<T.ConversationRead>(`${base(projectId)}/`, {
    method: "POST",
    json: { title, scope, file_ids: scope === "file_subset" ? file_ids : null },
  });

export const updateConversation = (projectId: string, conversationId: string, patch: T.ConversationUpdate) =>
  apiRequest<T.ConversationRead>(`${base(projectId)}/${conversationId}`, { method: "PATCH", json: patch });

export const deleteConversation = (projectId: string, conversationId: string) =>
  apiRequest(`${base(projectId)}/${conversationId}`, { method: "DELETE" });

export const fetchMessages = (projectId: string, conversationId: string) =>
  apiRequest<T.MessageRead[]>(`${base(projectId)}/${conversationId}/messages`);


export const sendMessage = (
  projectId: string,
  conversationId: string,
  content: string,
  requestedType?: ArtifactType,
  signal?: AbortSignal,
) =>
  apiRequest<T.MessageRead>(`${base(projectId)}/${conversationId}/messages`, {
    method: "POST",
    json: { content, requested_artifact_type: requestedType ?? null } satisfies T.SendMessageRequest,
    ...(signal ? { signal } : {}),
  });

export const regenerateMessage = (projectId: string, conversationId: string, messageId: string) =>
  apiRequest<T.MessageRead>(`${base(projectId)}/${conversationId}/messages/${messageId}/regenerate`, {
    method: "POST",
  });


export const generateArtifactForMessage = (
  projectId: string,
  conversationId: string,
  messageId: string,
  type: ArtifactType,
) =>
  apiRequest<T.MessageRead>(`${base(projectId)}/${conversationId}/messages/${messageId}/generate-artifact`, {
    method: "POST",
    json: { type },
  });
