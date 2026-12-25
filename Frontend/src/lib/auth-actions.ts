
import { apiRequest, readSession, writeSession, removeSession } from "./http-client";
import { toUser, type User } from "./auth-store";
import type { TokenResponse, UserRead, UserUpdate } from "./api-types";

export async function login(email: string, password: string): Promise<User> {
  const tokens = await apiRequest<TokenResponse>("/auth/login", {
    method: "POST", auth: false, json: { email, password },
  });
  
  writeSession({ access_token: tokens.access_token, refresh_token: tokens.refresh_token });
  try {
    const me = await apiRequest<UserRead>("/auth/me");
    writeSession({ access_token: tokens.access_token, refresh_token: tokens.refresh_token, user: me });
    return toUser(me);
  } catch (e) {
    removeSession();
    throw e;
  }
}

export async function register(email: string, fullName: string, password: string): Promise<User> {
  await apiRequest<UserRead>("/auth/register", {
    method: "POST", auth: false, json: { email, full_name: fullName, password },
  });
  return login(email, password);
}

export async function logout() {
  const rt = readSession()?.refresh_token;
  try {
    if (rt) await apiRequest("/auth/logout", { method: "POST", json: { refresh_token: rt } });
  } catch {
    
  } finally {
    removeSession();
    window.location.href = "/login"; 
  }
}


export async function updateMe(patch: UserUpdate): Promise<User> {
  const me = await apiRequest<UserRead>("/auth/me", { method: "PATCH", json: patch });
  const s = readSession();
  if (s) writeSession({ ...s, user: me });
  return toUser(me);
}
