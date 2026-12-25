import { apiRequest } from "./http-client";
import type { FileRead, FileDetailRead } from "./api-types";

export const fetchFiles = (projectId: string) =>
  apiRequest<FileRead[]>(`/projects/${projectId}/files/`);

export const fetchFileDetail = (projectId: string, fileId: string) =>
  apiRequest<FileDetailRead>(`/projects/${projectId}/files/${fileId}`);

export function uploadFile(projectId: string, file: File) {
  const fd = new FormData();
  fd.append("upload", file);               
  return apiRequest<FileRead>(`/projects/${projectId}/files/upload`, { method: "POST", body: fd });
}

export function uploadNewVersion(projectId: string, fileId: string, file: File) {
  const fd = new FormData();
  fd.append("upload", file);
  return apiRequest<FileRead>(`/projects/${projectId}/files/${fileId}/versions`, { method: "POST", body: fd });
}

export const reprocessFile = (projectId: string, fileId: string) =>
  apiRequest<FileRead>(`/projects/${projectId}/files/${fileId}/reprocess`, { method: "POST" });

export const deleteFile = (projectId: string, fileId: string) =>
  apiRequest(`/projects/${projectId}/files/${fileId}`, { method: "DELETE" });