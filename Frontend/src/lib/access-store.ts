import { useSyncExternalStore } from "react";
import { getUser } from "./auth-store";

const me = () => getUser() ?? { id: "u_alex", name: "Alex Rivera", email: "alex@lab.dev" };

export type MemberRole = "owner" | "editor" | "viewer";

export interface Member {
  id: string;
  name: string;
  email: string;
  role: MemberRole;
}
export interface AccessRequest {
  id: string;
  name: string;
  email: string;
  requested_at: string;
}
export interface AccessEvent {
  id: string;
  actor: string;
  action: string;
  at: string;
}
export interface WorkspaceAccess {
  share_link: string | null;
  members: Member[];
  requests: AccessRequest[];
  activity: AccessEvent[];
}

function link() {
  const origin = typeof window !== "undefined" ? window.location.origin : "https://verified-rag.app";
  return `${origin}/invite/${Math.random().toString(36).slice(2, 10)}`;
}

let store: Record<string, WorkspaceAccess> = {
  "ws_1": {
    share_link: "https://verified-rag.app/invite/k39fla2p",
    members: [
      { id: "m-1", name: "Alex Rivera", email: "alex@lab.dev", role: "owner" },
      { id: "m-2", name: "Priya Nandakumar", email: "priya@lab.dev", role: "editor" },
      { id: "m-3", name: "Tom Okafor", email: "tom@lab.dev", role: "viewer" },
    ],
    requests: [
      { id: "r-1", name: "Dana Whitfield", email: "dana@partner.org", requested_at: "2026-07-28T09:12:00Z" },
    ],
    activity: [
      { id: "a-1", actor: "Alex Rivera", action: "regenerated the share link", at: "2026-07-26T14:02:00Z" },
      { id: "a-2", actor: "Priya Nandakumar", action: "joined as editor", at: "2026-07-21T11:40:00Z" },
    ],
  },
  "ws_2": {
    share_link: null,
    members: [{ id: "m-4", name: "Alex Rivera", email: "alex@lab.dev", role: "owner" }],
    requests: [],
    activity: [{ id: "a-3", actor: "Alex Rivera", action: "created the workspace", at: "2026-06-02T08:00:00Z" }],
  },
};

const listeners = new Set<() => void>();
function emit() {
  store = { ...store };
  for (const l of listeners) l();
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

const EMPTY: WorkspaceAccess = { share_link: null, members: [], requests: [], activity: [] };

function ensure(id: string): WorkspaceAccess {
  let a = store[id];
  if (!a) {
    a = {
      share_link: null,
      members: [{ id: `m-${id}`, name: me().name, email: me().email, role: "owner" }],
      requests: [],
      activity: [
        { id: `a-${id}`, actor: me().name, action: "created the workspace", at: new Date().toISOString() },
      ],
    };
    store[id] = a;
  }
  return a;
}

/** Ensures a share link exists (used when a workspace flips to Shared). */
export function ensureShareLink(id: string) {
  const a = ensure(id);
  if (!a.share_link) {
    a.share_link = link();
    log(id, "generated a share link");
  }
  emit();
}

export function usePendingRequestCount(workspaceId: string): number {
  const snap = useSyncExternalStore(
    subscribe,
    () => store,
    () => store,
  );
  return snap[workspaceId]?.requests.length ?? 0;
}

function log(id: string, action: string) {
  const a = ensure(id);
  a.activity = [
    { id: `a-${Math.random().toString(36).slice(2, 8)}`, actor: me().name, action, at: new Date().toISOString() },
    ...a.activity,
  ];
}

export function regenerateShareLink(id: string) {
  const a = ensure(id);
  a.share_link = link();
  log(id, "regenerated the share link");
  emit();
}
export function revokeShareLink(id: string) {
  const a = ensure(id);
  a.share_link = null;
  log(id, "revoked the share link");
  emit();
}
export function setMemberRole(id: string, memberId: string, role: MemberRole) {
  const a = ensure(id);
  const m = a.members.find((x) => x.id === memberId);
  if (!m) return;
  m.role = role;
  log(id, `changed ${m.name}'s role to ${role}`);
  emit();
}
export function removeMember(id: string, memberId: string) {
  const a = ensure(id);
  const m = a.members.find((x) => x.id === memberId);
  if (!m) return;
  a.members = a.members.filter((x) => x.id !== memberId);
  log(id, `removed ${m.name}`);
  emit();
}
export function approveRequest(id: string, requestId: string) {
  const a = ensure(id);
  const r = a.requests.find((x) => x.id === requestId);
  if (!r) return;
  a.requests = a.requests.filter((x) => x.id !== requestId);
  a.members = [...a.members, { id: `m-${r.id}`, name: r.name, email: r.email, role: "viewer" }];
  log(id, `approved ${r.name} as viewer`);
  emit();
}
export function denyRequest(id: string, requestId: string) {
  const a = ensure(id);
  const r = a.requests.find((x) => x.id === requestId);
  if (!r) return;
  a.requests = a.requests.filter((x) => x.id !== requestId);
  log(id, `denied access for ${r.name}`);
  emit();
}

export function useWorkspaceAccess(workspaceId: string): WorkspaceAccess {
  const snap = useSyncExternalStore(
    subscribe,
    () => store,
    () => store,
  );
  return snap[workspaceId] ?? EMPTY;
}

/** Creates a default access record for a workspace that has none yet. */
export function ensureAccess(id: string) {
  if (!store[id]) {
    ensure(id);
    emit();
  }
}

/** Real role of a user in a workspace, from their member entry. */
export function roleIn(workspaceId: string, email: string): MemberRole | null {
  const m = store[workspaceId]?.members.find((x) => x.email.toLowerCase() === email.toLowerCase());
  return m?.role ?? null;
}

/** Re-renders on any access change; returns the store snapshot. */
export function useAccessSnapshot() {
  return useSyncExternalStore(subscribe, () => store, () => store);
}

export function workspaceIdForToken(token: string): string | null {
  for (const [id, a] of Object.entries(store)) {
    if (a.share_link && a.share_link.endsWith(`/invite/${token}`)) return id;
  }
  return null;
}

export function hasPendingRequest(workspaceId: string, email: string) {
  return !!store[workspaceId]?.requests.some((r) => r.email.toLowerCase() === email.toLowerCase());
}

export function requestAccess(workspaceId: string, name: string, email: string) {
  const a = ensure(workspaceId);
  if (a.requests.some((r) => r.email === email)) return;
  a.requests = [
    ...a.requests,
    { id: `r-${Math.random().toString(36).slice(2, 8)}`, name, email, requested_at: new Date().toISOString() },
  ];
  emit();
}
