import { useEffect, type ReactNode } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { TopBar } from "./TopBar";
import { WorkspaceProvider } from "@/lib/workspace-context";
import { useUser } from "@/lib/auth-store";

export function AppShell({
  title,
  actions,
  children,
}: {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const user = useUser();
  const navigate = useNavigate();
  const href = useRouterState({ select: (r) => r.location.href });

  useEffect(() => {
    if (user === null) navigate({ to: "/login", search: { redirect: href }, replace: true });
  }, [user]);

  if (!user) return <div className="min-h-screen bg-background" />;

  return (
    <WorkspaceProvider>
      <SidebarProvider>
        <div className="flex min-h-screen w-full bg-background text-foreground">
          <AppSidebar />
          <SidebarInset className="flex min-w-0 flex-1 flex-col bg-background">
            <TopBar title={title} actions={actions} />
            <main className="flex-1 overflow-auto">{children}</main>
          </SidebarInset>
        </div>
      </SidebarProvider>
    </WorkspaceProvider>
  );
}
