import { apiRequest } from "./http-client";
import type * as T from "./api-types";


export const listWorkspaces = () => apiRequest<T.WorkspaceSummary[]>("/workspaces/");
export const createWorkspace = (name: string, visibility: T.WorkspaceVisibility = "private") =>
  apiRequest<T.WorkspaceRead>("/workspaces/", { method: "POST", json: { name, visibility } });
export const getWorkspace = (id: string) => apiRequest<T.WorkspaceRead>(`/workspaces/${id}`);
export const updateWorkspace = (id: string, body: { name?: string; visibility?: T.WorkspaceVisibility }) =>
  apiRequest<T.WorkspaceRead>(`/workspaces/${id}`, { method: "PATCH", json: body });
export const deleteWorkspace = (id: string) => apiRequest(`/workspaces/${id}`, { method: "DELETE" });
export const getDashboard = (id: string) => apiRequest<T.WorkspaceDashboardRead>(`/workspaces/${id}/dashboard`);

export const getActivity = (wid: string) => apiRequest<T.ActivityRead[]>(`/workspaces/${wid}/activity`);


export const listMembers = (wid: string) => apiRequest<T.WorkspaceMemberRead[]>(`/workspaces/${wid}/members/`);
export const updateMemberRole = (wid: string, memberId: string, role: T.UserRole) =>
  apiRequest<T.WorkspaceMemberRead>(`/workspaces/${wid}/members/${memberId}`, { method: "PATCH", json: { role } });
export const removeMember = (wid: string, memberId: string) =>
  apiRequest(`/workspaces/${wid}/members/${memberId}`, { method: "DELETE" });


export const getInvite = (wid: string) => apiRequest<T.WorkspaceInviteRead>(`/workspaces/${wid}/invite/`);
export const regenerateInvite = (wid: string) =>
  apiRequest<T.WorkspaceInviteRead>(`/workspaces/${wid}/invite/regenerate`, { method: "POST" });
export const revokeInvite = (wid: string) => apiRequest(`/workspaces/${wid}/invite/revoke`, { method: "POST" });
export const joinByToken = (token: string) => apiRequest<unknown>(`/invites/join`, { method: "POST", params: { token } });
export const listJoinRequests = (wid: string) =>
  apiRequest<T.WorkspaceJoinRequestRead[]>(`/workspaces/${wid}/requests/`);
export const approveRequest = (wid: string, rid: string) =>
  apiRequest(`/workspaces/${wid}/requests/${rid}/approve`, { method: "POST" });
export const rejectRequest = (wid: string, rid: string) =>
  apiRequest(`/workspaces/${wid}/requests/${rid}/reject`, { method: "POST" });


export const listProjects = (wid: string) => apiRequest<T.ProjectRead[]>(`/workspaces/${wid}/projects/`);
export const createProject = (wid: string, name: string, description?: string) =>
  apiRequest<T.ProjectRead>(`/workspaces/${wid}/projects/`, { method: "POST", json: { name, description } });
export const updateProject = (wid: string, pid: string, body: { name?: string; description?: string }) =>
  apiRequest<T.ProjectRead>(`/workspaces/${wid}/projects/${pid}`, { method: "PATCH", json: body });
export const deleteProject = (wid: string, pid: string) =>
  apiRequest(`/workspaces/${wid}/projects/${pid}`, { method: "DELETE" });
