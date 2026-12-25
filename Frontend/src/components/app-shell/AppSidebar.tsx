import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { logout } from "@/lib/auth-actions";
import {
  LayoutDashboard,
  MessagesSquare,
  Database,
  Sparkles,
  History,
  Settings as SettingsIcon,
  ChevronsUpDown,
  Check,
  User,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo, LogoMark } from "@/components/brand/Logo";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useWorkspace } from "@/lib/workspace-context";
import { initials, useProfile } from "@/lib/profile-store";
import { useCreateProject, useCreateWorkspace, useProjects } from "@/lib/queries";
import { errorMessage } from "@/lib/http-client";

const MENU_CONTENT =
  "z-50 w-[max-content] min-w-[var(--radix-dropdown-menu-trigger-width)] max-w-[20rem] overflow-visible rounded-[7px] border border-border bg-surface-raised p-1 shadow-lg";
const MENU_LABEL = "px-2 py-1.5 text-2xs uppercase tracking-wider text-muted-foreground";
const MENU_ITEM =
  "flex h-8 cursor-pointer items-center rounded-sm px-2 text-xs focus:bg-surface hover:bg-surface";


const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/chat", label: "Chat", icon: MessagesSquare },
  { to: "/knowledge-base", label: "Knowledge Base", icon: Database },
  { to: "/artifacts", label: "Artifacts", icon: Sparkles },
  { to: "/search-history", label: "Search History", icon: History },
] as const;

export function AppSidebar() {
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { workspaceId, projectId, setWorkspaceId, setProjectId, canEdit, myWorkspaces, isLoading: wsLoading } = useWorkspace();
  const profile = useProfile();
  const [newWs, setNewWs] = useState(false);
  const [newPrj, setNewPrj] = useState(false);
  const [name, setName] = useState("");

  const { data: projectsInWs = [] } = useProjects(workspaceId);
  const createWs = useCreateWorkspace();
  const createPrj = useCreateProject(workspaceId);
  const ws = myWorkspaces.find((w) => w.id === workspaceId) ?? myWorkspaces[0];
  const prj = projectsInWs.find((p) => p.id === projectId);
  const wsName = ws?.name ?? (wsLoading ? "Loading…" : "No workspace");

  const submitWorkspace = async () => {
    if (!name.trim()) return;
    try {
      const w = await createWs.mutateAsync({ name: name.trim() });
      setWorkspaceId(w.id);
      setName("");
      setNewWs(false);
      toast.success(`Created ${w.name}`);
    } catch (e) {
      toast.error(errorMessage(e, "Could not create the workspace"));
    }
  };

  const submitProject = async () => {
    if (!name.trim()) return;
    try {
      const p = await createPrj.mutateAsync({ name: name.trim() });
      setProjectId(p.id);
      setName("");
      setNewPrj(false);
      toast.success(`Created ${p.name}`);
    } catch (e) {
      toast.error(errorMessage(e, "Could not create the project"));
    }
  };

  return (
    <Sidebar collapsible="icon" className="border-r border-border bg-surface">
      <SidebarHeader className="gap-0 p-2">
        <div className="mb-2 flex h-9 items-center px-1.5">
          {collapsed ? <LogoMark size={28} /> : <Logo size={28} />}
        </div>
        {/* Shared switcher card: Workspace on top, Project nested below */}
        <div className="overflow-hidden rounded-[7px] border border-border bg-surface">
        {/* Workspace switcher */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="rounded-none border-0 shadow-none ring-sidebar-ring/60 data-[state=open]:bg-surface-raised hover:bg-surface-raised"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-sm bg-primary/15 text-primary">
                <span className="font-mono text-2xs">{wsName.slice(0, 2).toUpperCase()}</span>
              </div>
              {!collapsed && (
                <>
                  <div className="flex flex-1 flex-col items-start leading-tight">
                    <TooltipProvider delayDuration={300}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="text-2xs uppercase tracking-wider text-muted-foreground">Workspace</span>
                        </TooltipTrigger>
                        <TooltipContent side="right" className="border border-border bg-surface-raised text-foreground">
                          A shared environment containing multiple projects.
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <span className="text-xs font-medium">{wsName}</span>
                  </div>
                  <ChevronsUpDown className="h-3.5 w-3.5 text-muted-foreground" />
                </>
              )}
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="bottom" align="start" sideOffset={6} className={MENU_CONTENT}>
            <DropdownMenuLabel className={MENU_LABEL}>Workspaces</DropdownMenuLabel>
            {myWorkspaces.map((w) => (
              <DropdownMenuItem key={w.id} className={MENU_ITEM} onClick={() => setWorkspaceId(w.id)}>
                {w.id === workspaceId ? (
                  <Check className="mr-2 h-3.5 w-3.5 shrink-0 text-primary" />
                ) : (
                  <span className="mr-2 h-3.5 w-3.5 shrink-0" />
                )}
                <span className="whitespace-nowrap">{w.name}</span>
              </DropdownMenuItem>
            ))}
            {(
              <>
                <DropdownMenuSeparator className="my-1 bg-border" />
                <DropdownMenuItem
                  className={MENU_ITEM}
                  onSelect={() => {
                    setName("");
                    setNewWs(true);
                  }}
                >
                  <Plus className="mr-2 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="whitespace-nowrap">New workspace</span>
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        <div aria-hidden className="h-px w-full bg-border" />
        {/* Project switcher */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton
                size="lg"
                className="rounded-none border-0 shadow-none ring-sidebar-ring/60 data-[state=open]:bg-surface-raised hover:bg-surface-raised"
              >
              <div className="flex h-7 w-7 items-center justify-center rounded-sm border border-border bg-background text-muted-foreground">
                <span className="font-mono text-2xs">#</span>
              </div>
              {!collapsed && (
                <>
                  <div className="flex flex-1 flex-col items-start leading-tight">
                    <TooltipProvider delayDuration={300}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="text-2xs uppercase tracking-wider text-muted-foreground">Project</span>
                        </TooltipTrigger>
                        <TooltipContent side="right" className="border border-border bg-surface-raised text-foreground">
                          A focused workspace containing files, conversations, and artifacts.
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <span className="truncate text-xs font-medium">{prj?.name ?? "No projects yet"}</span>
                  </div>
                  <ChevronsUpDown className="h-3.5 w-3.5 text-muted-foreground" />
                </>
              )}
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="bottom" align="start" sideOffset={6} className={MENU_CONTENT}>
            <DropdownMenuLabel className={MENU_LABEL}>Projects in {wsName}</DropdownMenuLabel>
            {projectsInWs.map((p) => (
              <DropdownMenuItem key={p.id} className={MENU_ITEM} onClick={() => setProjectId(p.id)}>
                {p.id === projectId ? (
                  <Check className="mr-2 h-3.5 w-3.5 shrink-0 text-primary" />
                ) : (
                  <span className="mr-2 h-3.5 w-3.5 shrink-0" />
                )}
                <span className="whitespace-nowrap">{p.name}</span>
              </DropdownMenuItem>
            ))}
            {canEdit && (
              <>
                <DropdownMenuSeparator className="my-1 bg-border" />
                <DropdownMenuItem
                  className={MENU_ITEM}
                  onSelect={() => {
                    setName("");
                    setNewPrj(true);
                  }}
                >
                  <Plus className="mr-2 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="whitespace-nowrap">New project</span>
                </DropdownMenuItem>
              </>
            )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </SidebarHeader>

      <Dialog open={newWs || newPrj} onOpenChange={(o) => { if (!o) { setNewWs(false); setNewPrj(false); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm">{newWs ? "New workspace" : "New project"}</DialogTitle>
            <DialogDescription className="text-2xs">
              {newWs
                ? "Workspaces group projects, files and conversations."
                : `Create a project inside ${wsName}.`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="switcher-name" className="text-2xs uppercase tracking-wider text-muted-foreground">
              Name
            </Label>
            <Input
              id="switcher-name"
              value={name}
              autoFocus
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (newWs ? submitWorkspace() : submitProject())}
              placeholder={newWs ? "Research Lab" : "Ingestion Pipeline"}
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" size="sm" onClick={() => { setNewWs(false); setNewPrj(false); }}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={newWs ? submitWorkspace : submitProject}
              disabled={!name.trim() || createWs.isPending || createPrj.isPending}
            >
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>


      <SidebarSeparator />

      <SidebarContent className="p-2">
        <SidebarMenu>
          {NAV.map((item) => {
            const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
            return (
              <SidebarMenuItem key={item.to}>
                <SidebarMenuButton asChild isActive={active} className="relative hover:bg-surface-raised data-[active=true]:bg-transparent">
                  <Link to={item.to}>
                    <span
                      aria-hidden
                      className={`absolute left-0 top-1 bottom-1 w-[2px] rounded-r ${active ? "bg-primary" : "bg-transparent"}`}
                    />
                    <item.icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarContent>

      <SidebarSeparator />

      <SidebarFooter className="p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={pathname === "/settings"} className="relative hover:bg-surface-raised data-[active=true]:bg-transparent">
              <Link to="/settings">
                <span
                  aria-hidden
                  className={`absolute left-0 top-1 bottom-1 w-[2px] rounded-r ${pathname === "/settings" ? "bg-primary" : "bg-transparent"}`}
                />
                <SettingsIcon className="h-4 w-4" />
                <span>Settings</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton className="hover:bg-surface-raised">
                <div className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-full bg-primary/20 text-primary">
                  {profile.avatar_url ? (
                    <img src={profile.avatar_url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="font-mono text-2xs">{initials(profile.name) || <User className="h-3.5 w-3.5" />}</span>
                  )}
                </div>
                {!collapsed && (
                  <div className="flex flex-1 flex-col items-start leading-tight">
                    <span className="truncate text-xs font-medium">{profile.name}</span>
                    <span className="truncate text-2xs text-muted-foreground">{profile.email}</span>
                  </div>
                )}
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="right" align="end" className="w-48">
              <DropdownMenuLabel>{profile.name}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild><Link to="/settings">Account settings</Link></DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => void logout()}
              >
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
