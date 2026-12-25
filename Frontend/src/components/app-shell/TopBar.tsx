import type { ReactNode } from "react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useWorkspace } from "@/lib/workspace-context";

const LABEL = { owner: "Owner", editor: "Editor", viewer: "Viewer" } as const;

export function TopBar({ title, actions }: { title: string; actions?: ReactNode }) {
  const { role } = useWorkspace();
  return (
    <header className="flex h-12 shrink-0 items-center gap-3 border-b border-border bg-surface px-3">
      <SidebarTrigger className="text-muted-foreground hover:text-foreground" />
      <div className="h-4 w-px bg-border" />
      <h1 className="text-sm font-medium">{title}</h1>
      <div className="ml-auto flex items-center gap-2">
        {role && (
          <span className="flex items-center gap-1.5 text-xs">
            <span className="text-2xs uppercase tracking-wider text-muted-foreground">Your role</span>
            <span className="rounded-sm border border-border px-1.5 py-0.5 text-foreground">{LABEL[role]}</span>
          </span>
        )}
        {actions}
      </div>
    </header>
  );
}
