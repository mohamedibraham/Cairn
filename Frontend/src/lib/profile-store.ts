import { useMemo, useSyncExternalStore } from "react";
import { useUser } from "./auth-store";

export interface Profile {
  name: string;
  email: string;
  avatar_url: string; 
}

const AVATAR_KEY = "rag-avatar";
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};
const getAvatar = () => {
  try {
    return localStorage.getItem(AVATAR_KEY) ?? "";
  } catch {
    return "";
  }
};

export function updateProfile(patch: Partial<Profile>) {
  if (patch.avatar_url !== undefined) {
    try { localStorage.setItem(AVATAR_KEY, patch.avatar_url); } catch { /* ignore */ }
    emit();
  }
  if (patch.name !== undefined || patch.email !== undefined) {
    console.warn("Backend has no PATCH /auth/me yet: name/email changes are not persisted.");
  }
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

export function useProfile(): Profile {
  const user = useUser();
  const avatar = useSyncExternalStore(subscribe, getAvatar, () => "");
  return useMemo(
    () => ({ name: user?.name ?? "", email: user?.email ?? "", avatar_url: avatar }),
    [user, avatar],
  );
}
