import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useUser } from "./auth-store";
import { useProjects, useWorkspaces } from "./queries";
import type { MemberRole, WorkspaceView } from "./adapters";

interface Ctx {
  workspaceId: string;
  projectId: string;
  setWorkspaceId: (id: string) => void;
  setProjectId: (id: string) => void;
  
  role: MemberRole | null;
  canEdit: boolean;
  
  myWorkspaces: WorkspaceView[];
  isLoading: boolean;
}

const WorkspaceContext = createContext<Ctx | null>(null);
const WS_KEY = "active-workspace";
const PRJ_KEY = (ws: string) => `active-project:${ws}`;

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const user = useUser();
  const { data: myWorkspaces = [], isLoading: wsLoading } = useWorkspaces();
  const [workspaceId, setWorkspaceIdState] = useState("");
  const [projectId, setProjectIdState] = useState("");
  const { data: projects = [] } = useProjects(workspaceId);

  const setWorkspaceId = (id: string) => {
    setWorkspaceIdState(id);
    setProjectIdState("");
    try { localStorage.setItem(WS_KEY, id); } catch { /* ignore */ }
  };
  const setProjectId = (id: string) => {
    setProjectIdState(id);
    try { if (workspaceId) localStorage.setItem(PRJ_KEY(workspaceId), id); } catch { /* ignore */ }
  };

  
  useEffect(() => {
    if (!user || myWorkspaces.length === 0) return;
    if (myWorkspaces.some((w) => w.id === workspaceId)) return;
    const stored = localStorage.getItem(WS_KEY);
    setWorkspaceId((myWorkspaces.find((w) => w.id === stored) ?? myWorkspaces[0]!).id);
    
  }, [user, myWorkspaces, workspaceId]);

 
  useEffect(() => {
    if (!workspaceId || projects.length === 0) return;
    if (projects.some((p) => p.id === projectId)) return;
    const stored = localStorage.getItem(PRJ_KEY(workspaceId));
    setProjectIdState((projects.find((p) => p.id === stored) ?? projects[0]!).id);
  }, [workspaceId, projects, projectId]);

  const role = myWorkspaces.find((w) => w.id === workspaceId)?.my_role ?? null;

  const value = useMemo<Ctx>(
    () => ({
      workspaceId,
      projectId,
      setWorkspaceId,
      setProjectId,
      role,
      canEdit: role === "owner" || role === "editor",
      myWorkspaces,
      isLoading: wsLoading,
    }),
    
    [workspaceId, projectId, role, myWorkspaces, wsLoading],
  );
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const c = useContext(WorkspaceContext);
  if (!c) throw new Error("useWorkspace outside provider");
  return c;
}
