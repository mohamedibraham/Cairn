import { useState } from "react";
import { Check, Copy, Link2, RefreshCcw, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useActivity,
  useInvite,
  useJoinRequests,
  useMembers,
  useRegenerateInvite,
  useRemoveMember,
  useResolveRequest,
  useRevokeInvite,
  useSetMemberRole,
} from "@/lib/queries";
import { errorMessage } from "@/lib/http-client";
import type { MemberRole } from "@/lib/adapters";
import { initials } from "@/lib/profile-store";

function fmt(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function WorkspaceAccessDialog({
  workspaceId,
  workspaceName,
  open,
  onOpenChange,
  canManage,
}: {
  workspaceId: string;
  workspaceName: string;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  canManage: boolean;
}) {
  
  const { data: members = [] } = useMembers(workspaceId, open);
  const { data: invite } = useInvite(workspaceId, open);
  const { data: requests = [] } = useJoinRequests(workspaceId, open && canManage);
  const { data: activity = [] } = useActivity(workspaceId, open);
  const regenerate = useRegenerateInvite(workspaceId);
  const revoke = useRevokeInvite(workspaceId);
  const setRole = useSetMemberRole(workspaceId);
  const remove = useRemoveMember(workspaceId);
  const resolve = useResolveRequest(workspaceId);
  const shareLink = invite?.url ?? null;
  const [copied, setCopied] = useState(false);

  const run = async (action: Promise<unknown>, okMsg?: string) => {
    try {
      await action;
      if (okMsg) toast.success(okMsg);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const copy = async () => {
    if (!shareLink) return;
    try {
      await navigator.clipboard.writeText(shareLink);
    } catch {
      /* clipboard unavailable in preview */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto border-border bg-surface">
        <DialogHeader>
          <DialogTitle className="text-sm font-medium">Manage access — {workspaceName}</DialogTitle>
          <DialogDescription className="text-2xs text-muted-foreground">
            Share link, members and pending requests for this workspace.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="members">
          <TabsList className="h-8 bg-surface-raised">
            <TabsTrigger value="members" className="text-xs">
              Members
            </TabsTrigger>
            <TabsTrigger value="requests" className="text-xs">
              Requests
              {requests.length > 0 && (
                <span className="ml-1.5 font-mono text-2xs text-primary">{requests.length}</span>
              )}
            </TabsTrigger>
            <TabsTrigger value="activity" className="text-xs">
              Activity
            </TabsTrigger>
          </TabsList>

          {/* Share link lives above the tab panels — it applies to all of them */}
          <div className="mt-3 rounded-md border border-border bg-background p-3">
            <div className="flex items-center gap-2">
              <Link2 className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="truncate font-mono text-2xs text-muted-foreground">
                {shareLink ?? "No active share link"}
              </span>
              <div className="ml-auto flex items-center gap-1">
                {shareLink && (
                  <Button variant="ghost" size="sm" className="h-7 px-2 text-2xs" onClick={copy}>
                    {copied ? <Check className="mr-1 h-3 w-3" /> : <Copy className="mr-1 h-3 w-3" />}
                    Copy
                  </Button>
                )}
                {canManage && (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-2xs"
                      disabled={regenerate.isPending}
                      onClick={() => void run(regenerate.mutateAsync(), "Share link regenerated")}
                    >
                      <RefreshCcw className="mr-1 h-3 w-3" />
                      Regenerate
                    </Button>
                    {shareLink && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-2xs text-danger"
                        disabled={revoke.isPending}
                        onClick={() => void run(revoke.mutateAsync(), "Share link revoked")}
                      >
                        Revoke
                      </Button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          <TabsContent value="members" className="mt-3">
            <ul className="divide-y divide-border rounded-md border border-border">
              {members.map((m) => (
                <li key={m.id} className="flex items-center gap-3 px-3 py-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/15 font-mono text-2xs text-primary">
                    {initials(m.name)}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs">{m.name}</div>
                    <div className="truncate font-mono text-2xs text-muted-foreground">{m.email}</div>
                  </div>
                  <div className="ml-auto flex items-center gap-1.5">
                    {canManage && m.role !== "owner" ? (
                      <Select
                        value={m.role}
                        onValueChange={(v) => void run(setRole.mutateAsync({ memberId: m.id, role: v as MemberRole }))}
                      >
                        <SelectTrigger className="h-7 w-24 border-border bg-background text-2xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="editor" className="text-xs">
                            Editor
                          </SelectItem>
                          <SelectItem value="viewer" className="text-xs">
                            Viewer
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <Badge variant="outline" className="border-border text-2xs capitalize">
                        {m.role}
                      </Badge>
                    )}
                    {canManage && m.role !== "owner" && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-danger"
                        aria-label={`Remove ${m.name}`}
                        onClick={() => void run(remove.mutateAsync(m.id), `Removed ${m.name}`)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </TabsContent>

          <TabsContent value="requests" className="mt-3">
            {requests.length === 0 ? (
              <p className="rounded-md border border-border p-4 text-2xs text-muted-foreground">
                No pending requests.
              </p>
            ) : (
              <ul className="divide-y divide-border rounded-md border border-border">
                {requests.map((r) => (
                  <li key={r.id} className="flex items-center gap-3 px-3 py-2">
                    <div className="min-w-0">
                      <div className="truncate text-xs">{r.name}</div>
                      <div className="truncate font-mono text-2xs text-muted-foreground">
                        {r.email} · {fmt(r.requested_at)}
                      </div>
                    </div>
                    {canManage && (
                      <div className="ml-auto flex items-center gap-1">
                        <Button
                          size="sm"
                          className="h-7 px-2 text-2xs"
                          onClick={() => void run(resolve.mutateAsync({ requestId: r.id, action: "approve" }), `Approved ${r.name}`)}
                        >
                          <Check className="mr-1 h-3 w-3" /> Approve
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-2xs text-muted-foreground"
                          onClick={() => void run(resolve.mutateAsync({ requestId: r.id, action: "reject" }))}
                        >
                          <X className="mr-1 h-3 w-3" /> Deny
                        </Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>

          <TabsContent value="activity" className="mt-3">
            {activity.length === 0 && (
              <p className="rounded-md border border-border p-4 text-2xs text-muted-foreground">No activity yet.</p>
            )}
            <ul className="divide-y divide-border rounded-md border border-border">
              {activity.map((e) => (
                <li key={e.id} className="flex items-center gap-2 px-3 py-2 text-xs">
                  <span>
                    <span className="text-foreground">{e.actor}</span>{" "}
                    <span className="text-muted-foreground">{e.action}</span>
                  </span>
                  <span className="ml-auto font-mono text-2xs text-muted-foreground">{fmt(e.at)}</span>
                </li>
              ))}
            </ul>
          </TabsContent>
        </Tabs>

        {!canManage && (
          <p className="text-2xs text-muted-foreground">View-only access — you can't change members or links.</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
