import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Moon, Sun, User, Building2, Palette, Upload } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useTheme } from "@/hooks/use-theme";
import { initials, updateProfile, useProfile } from "@/lib/profile-store";
import { updateMe } from "@/lib/auth-actions";
import { errorMessage } from "@/lib/http-client";
import { useWorkspace } from "@/lib/workspace-context";
import { WorkspaceAccessDialog } from "@/components/workspace/WorkspaceAccessDialog";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Cairn" },
      { name: "description", content: "Profile, workspace access, and appearance for Cairn." },
      { property: "og:title", content: "Settings — Cairn" },
      { property: "og:description", content: "Profile, workspace access, and appearance for Cairn." },
    ],
  }),
  component: SettingsPage,
});

const SECTIONS = [
  { id: "profile", label: "Profile", icon: User },
  { id: "workspace", label: "Workspace", icon: Building2 },
  { id: "appearance", label: "Appearance", icon: Palette },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

function SettingsPage() {
  return (
    <AppShell title="Settings">
      <SettingsBody />
    </AppShell>
  );
}

function SettingsBody() {
  const [section, setSection] = useState<SectionId>("profile");

  return (
    <div className="mx-auto flex max-w-4xl gap-6 p-6">
      <nav className="w-44 shrink-0">
        <ul className="space-y-0.5">
          {SECTIONS.map((s) => {
            const active = s.id === section;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => setSection(s.id)}
                  className={`relative flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                    active ? "text-foreground" : "text-muted-foreground hover:bg-surface-raised hover:text-foreground"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`absolute left-0 top-1 bottom-1 w-[2px] rounded-r ${active ? "bg-primary" : "bg-transparent"}`}
                  />
                  <s.icon className="h-3.5 w-3.5" />
                  {s.label}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="min-w-0 flex-1 space-y-4">
        {section === "profile" && <ProfileSection />}
        {section === "workspace" && <WorkspaceSection />}
        {section === "appearance" && <AppearanceSection />}
      </div>
    </div>
  );
}

function ProfileSection() {
  const profile = useProfile();
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // the signed-in user may load after the first render
  useEffect(() => {
    setName(profile.name);
    setEmail(profile.email);
  }, [profile.name, profile.email]);

  const dirty = name.trim() !== profile.name || email.trim() !== profile.email;

  const onAvatar = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      updateProfile({ avatar_url: String(reader.result) });
      toast.success("Avatar updated");
    };
    reader.readAsDataURL(file);
  };

  return (
    <Card className="border-border bg-surface">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Profile</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-primary/15 text-primary">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt="Your avatar" className="h-full w-full object-cover" />
            ) : (
              <span className="font-mono text-sm">{initials(profile.name)}</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="h-7 text-2xs" onClick={() => fileRef.current?.click()}>
              <Upload className="mr-1.5 h-3 w-3" /> Change avatar
            </Button>
            {profile.avatar_url && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-2xs text-muted-foreground"
                onClick={() => updateProfile({ avatar_url: "" })}
              >
                Remove
              </Button>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => onAvatar(e.target.files?.[0])}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="name" className="text-2xs uppercase tracking-wider text-muted-foreground">Name</Label>
          <Input id="name" value={name} onChange={(e) => setName(e.target.value)} className="h-8 bg-background text-xs" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-2xs uppercase tracking-wider text-muted-foreground">Email</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-8 bg-background font-mono text-xs"
          />
        </div>

        <div className="flex justify-end">
          <Button
            size="sm"
            className="h-7 text-2xs"
            disabled={!dirty || saving || !name.trim() || !email.trim()}
            onClick={async () => {
              setSaving(true);
              try {
                await updateMe({ full_name: name.trim(), email: email.trim() });
                toast.success("Profile saved");
              } catch (e) {
                toast.error(errorMessage(e, "Could not save the profile"));
              } finally {
                setSaving(false);
              }
            }}
          >
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function WorkspaceSection() {
  const { workspaceId, role, myWorkspaces } = useWorkspace();
  const ws = myWorkspaces.find((w) => w.id === workspaceId);
  const [open, setOpen] = useState(false);
  if (!ws) {
    return (
      <Card className="border-border bg-surface">
        <CardContent className="p-4 text-xs text-muted-foreground">Loading workspace…</CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border bg-surface">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Workspace</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Name</span>
          <span>{ws.name}</span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Visibility</span>
          <Badge variant="outline" className="border-border text-2xs capitalize">
            {ws.visibility === "shared" ? "Shared" : "Private"}
          </Badge>
        </div>
        <div className="flex justify-end">
          <Button variant="outline" size="sm" className="h-7 text-2xs" onClick={() => setOpen(true)}>
            Manage access
          </Button>
        </div>
        <WorkspaceAccessDialog
          workspaceId={ws.id}
          workspaceName={ws.name}
          open={open}
          onOpenChange={setOpen}
          canManage={role === "owner"}
        />
      </CardContent>
    </Card>
  );
}

function AppearanceSection() {
  const { theme, setTheme } = useTheme();
  return (
    <Card className="border-border bg-surface">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Appearance</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">Theme</span>
          <div className="ml-auto inline-flex overflow-hidden rounded-md border border-border">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setTheme("dark")}
              className={`rounded-none px-3 ${theme === "dark" ? "bg-surface-raised text-foreground" : "text-muted-foreground"}`}
            >
              <Moon className="mr-1.5 h-3.5 w-3.5" /> Dark
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setTheme("light")}
              className={`rounded-none px-3 ${theme === "light" ? "bg-surface-raised text-foreground" : "text-muted-foreground"}`}
            >
              <Sun className="mr-1.5 h-3.5 w-3.5" /> Light
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
