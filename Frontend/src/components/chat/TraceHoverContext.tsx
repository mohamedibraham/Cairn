import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

interface Ctx {
  active: string | null;         
  sticky: string | null;        
  setHover: (id: string | null) => void;
  toggleSticky: (id: string) => void;
  
  select: (id: string) => void;
  clear: () => void;
}

const TraceCtx = createContext<Ctx | null>(null);

export function TraceProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<string | null>(null);
  const [sticky, setSticky] = useState<string | null>(null);
  const setHover = useCallback((id: string | null) => setActive(id), []);
  const toggleSticky = useCallback(
    (id: string) => setSticky((s) => (s === id ? null : id)),
    [],
  );
  const select = useCallback((id: string) => setSticky(id), []);
  const clear = useCallback(() => setSticky(null), []);
  const value = useMemo(
    () => ({ active, sticky, setHover, toggleSticky, select, clear }),
    [active, sticky],
  );
  return <TraceCtx.Provider value={value}>{children}</TraceCtx.Provider>;
}

export function useTrace() {
  const c = useContext(TraceCtx);
  if (!c) throw new Error("useTrace outside provider");
  return c;
}

export function isActive(ctx: Ctx, id: string) {
  return ctx.active === id || ctx.sticky === id;
}
