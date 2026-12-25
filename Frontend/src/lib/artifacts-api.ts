import { apiRequest, rawRequest } from "./http-client";
import type { ArtifactRead, ArtifactGenerateRequest, ArtifactType, ArtifactScope } from "./api-types";

export const fetchArtifacts = (projectId: string, filters?: { type?: ArtifactType; scope_type?: ArtifactScope }) =>
  apiRequest<ArtifactRead[]>(`/projects/${projectId}/artifacts/`, { params: filters });

export const generateArtifact = (projectId: string, req: ArtifactGenerateRequest) =>
  apiRequest<ArtifactRead>(`/projects/${projectId}/artifacts/generate`, { method: "POST", json: req });

export interface SaveFromMessageBody {
  type: ArtifactType;
  title: string;
  selected_content: string;
  scope_type?: ArtifactScope;
  scope_file_id?: string | null;
  
  content?: Record<string, unknown> | null;
}
export const saveArtifactFromMessage = (projectId: string, messageId: string, body: SaveFromMessageBody) =>
  apiRequest<ArtifactRead>(`/projects/${projectId}/artifacts/from-message/${messageId}`, { method: "POST", json: body });

export async function downloadArtifactFromServer(projectId: string, artifactId: string, fallbackName = "artifact") {
  const res = await rawRequest(`/projects/${projectId}/artifacts/${artifactId}/download`);
  const blob = await res.blob();
  const cd = res.headers.get("Content-Disposition") ?? "";
  const name = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(cd)?.[1] ?? fallbackName;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = decodeURIComponent(name);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
