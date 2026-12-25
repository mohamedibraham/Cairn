import type { TokenResponse, UserRead } from "./api-types";

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "/api/v1";
export const SESSION_KEY = "trace_auth_session";

export interface Session {
  access_token: string;
  refresh_token: string;
  user?: UserRead;
}


const listeners = new Set<() => void>();
export function onSessionChange(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
function emitSession() {
  listeners.forEach((l) => l());
}

export function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}
export function writeSession(s: Session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(s));
  emitSession();
}
export function removeSession() {
  localStorage.removeItem(SESSION_KEY);
  emitSession();
}

export class ApiError extends Error {
  constructor(public status: number, message: string, public body?: unknown, public code?: string) {
    super(message);
    this.name = "ApiError";
  }
}

type Params = Record<string, string | number | boolean | null | undefined>;
interface Opts extends Omit<RequestInit, "body"> {
  params?: Params;
  json?: unknown; 
  body?: BodyInit | null; 
  auth?: boolean; 
}

function buildUrl(path: string, params?: Params) {
  const qs = new URLSearchParams();
  Object.entries(params ?? {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null) qs.append(k, String(v));
  });
  const q = qs.toString();
  return `${BASE_URL}${path}${q ? `?${q}` : ""}`;
}

let refreshing: Promise<boolean> | null = null;
async function refreshTokens(): Promise<boolean> {
  const s = readSession();
  if (!s?.refresh_token) return false;
  if (!refreshing) {
    refreshing = (async () => {
      try {
        const r = await fetch(buildUrl("/auth/refresh"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh_token: s.refresh_token }),
        });
        if (!r.ok) return false;
        const t = (await r.json()) as TokenResponse;
        
        writeSession({ ...(readSession() ?? s), access_token: t.access_token, refresh_token: t.refresh_token });
        return true;
      } catch {
        return false;
      } finally {
        refreshing = null;
      }
    })();
  }
  return refreshing;
}

async function parseError(res: Response): Promise<ApiError> {
  const body = await res.json().catch(() => null);
  let msg = `Request failed (${res.status})`;
  let code: string | undefined;
  const detail = (body as any)?.detail;
  if (typeof detail === "string") msg = detail;
  else if (Array.isArray(detail)) {
    // FastAPI 422 validation errors
    msg = detail.map((d: any) => `${(d.loc ?? []).slice(1).join(".")}: ${d.msg}`).join(" | ");
  } else {
    
    const err = detail?.error ?? (body as any)?.error;
    if (err?.message) msg = String(err.message);
    if (err?.code) code = String(err.code);
  }
  return new ApiError(res.status, msg, body, code);
}

export async function rawRequest(path: string, opts: Opts = {}, retry = true): Promise<Response> {
  const { params, json, auth = true, headers, body, ...rest } = opts;
  const h = new Headers(headers);
  if (json !== undefined) h.set("Content-Type", "application/json");
  if (auth) {
    const t = readSession()?.access_token;
    if (t) h.set("Authorization", `Bearer ${t}`);
  }
  const res = await fetch(buildUrl(path, params), {
    ...rest,
    headers: h,
    body: json !== undefined ? JSON.stringify(json) : body,
  });

  if (res.status === 401 && auth && retry && (await refreshTokens())) {
    return rawRequest(path, opts, false);
  }
  if (res.status === 401 && auth) {
    removeSession();
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
      window.location.href = "/login";
    }
  }
  if (!res.ok) throw await parseError(res);
  return res;
}

export async function apiRequest<T = void>(path: string, opts: Opts = {}): Promise<T> {
  const res = await rawRequest(path, opts);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}


export function errorMessage(e: unknown, fallback = "Something went wrong"): string {
  if (e instanceof ApiError) return e.message;
  if (e instanceof TypeError) return "Can't reach the server. Is the backend running?";
  return e instanceof Error ? e.message : fallback;
}