import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AuthCard } from "@/components/auth/AuthCard";
import { Button } from "@/components/ui/button";
import { useUser } from "@/lib/auth-store";
import { ApiError, errorMessage } from "@/lib/http-client";
import { useJoinWorkspace } from "@/lib/queries";

export const Route = createFileRoute("/invite/$token")({
  head: () => ({
    meta: [
      { title: "Request access — Cairn" },
      { name: "description", content: "Request access to a shared Cairn workspace." },
      { property: "og:title", content: "Request access — Cairn" },
      { property: "og:description", content: "Request access to a shared Cairn workspace." },
    ],
  }),
  component: InvitePage,
});

const sentKey = (token: string) => `invite-sent:${token}`;

function InvitePage() {
  const { token } = Route.useParams();
  const user = useUser();
  const navigate = useNavigate();
  const join = useJoinWorkspace();
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    if (user === null) navigate({ to: "/login", search: { redirect: `/invite/${token}` }, replace: true });
  }, [user]);

  useEffect(() => {
    try {
      setSent(localStorage.getItem(sentKey(token)) === "1");
    } catch {
      /* ignore */
    }
  }, [token]);

  if (!user) return <div className="min-h-screen bg-background" />;

  const request = async () => {
    setError("");
    try {
      await join.mutateAsync(token);
      try { localStorage.setItem(sentKey(token), "1"); } catch { /* ignore */ }
      setSent(true);
    } catch (e) {
      // 404/410: the link was regenerated, revoked or never existed
      if (e instanceof ApiError && (e.status === 404 || e.status === 410)) setInvalid(true);
      else setError(errorMessage(e, "Could not send the request."));
    }
  };

  if (invalid) {
    return (
      <AuthCard title="Link not valid">
        <p className="text-sm text-muted-foreground">This share link has expired or was revoked. Ask the workspace owner for a new one.</p>
        <Button asChild variant="outline" className="mt-4 h-9 w-full"><Link to="/">Go to dashboard</Link></Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Join workspace">
      {sent ? (
        <>
          <p className="text-sm text-muted-foreground">Request sent. You'll get access once an owner approves it.</p>
          <Button asChild variant="outline" className="mt-4 h-9 w-full"><Link to="/">Go to dashboard</Link></Button>
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            You're signed in as <span className="font-mono text-foreground">{user.email}</span>. An owner needs to approve your request.
          </p>
          {error && <p className="mt-3 text-xs text-destructive">{error}</p>}
          <Button className="mt-4 h-9 w-full" disabled={join.isPending} onClick={request}>
            {join.isPending ? "Sending…" : "Request access"}
          </Button>
        </>
      )}
    </AuthCard>
  );
}
