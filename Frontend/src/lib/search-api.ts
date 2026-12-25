import { apiRequest } from "./http-client";
import type { SearchResponse, SearchHistoryItemRead, SearchScope } from "./api-types";

export const searchLive = (
  workspaceId: string, query: string, scope: SearchScope = "workspace", projectId?: string,
) =>
  apiRequest<SearchResponse>(`/workspaces/${workspaceId}/search/`, {
    method: "POST",
    json: { query, scope, project_id: scope === "project" ? projectId : null },
  });

export const fetchSearchHistory = (workspaceId: string) =>
  apiRequest<SearchHistoryItemRead[]>(`/workspaces/${workspaceId}/search/history`);