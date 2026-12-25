import { useSyncExternalStore } from "react";
import { SESSION_KEY, onSessionChange, readSession, writeSession, removeSession } from "./http-client";
import type { UserRead } from "./api-types";

export interface User {
  id: string;
  name: string; 
  email: string;
}

export const toUser = (u: UserRead): User => ({ id: u.id, name: u.full_name, email: u.email });


let cachedRaw: string | null = null;
let cachedUser: User | null = null;

export function getUser(): User | null {
  if (typeof window === "undefined") return null;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
  if (raw === cachedRaw) return cachedUser;
  cachedRaw = raw;
  const s = readSession();
  cachedUser = s?.access_token && s.user ? toUser(s.user) : null;
  return cachedUser;
}


export function setUser(u: User | null) {
  if (!u) return removeSession();
  const s = readSession();
  if (!s) return;
  writeSession({ ...s, user: { id: u.id, email: u.email, full_name: u.name, is_active: true } });
}

function subscribe(cb: () => void) {
  const off = onSessionChange(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === SESSION_KEY || e.key === null) cb(); 
  };
  window.addEventListener("storage", onStorage);
  return () => {
    off();
    window.removeEventListener("storage", onStorage);
  };
}


export function useUser(): User | null | undefined {
  return useSyncExternalStore(subscribe, getUser, () => undefined);
}

export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
