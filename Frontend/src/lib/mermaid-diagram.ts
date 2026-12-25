import type { DiagramContent, DiagramEdgeSpec, DiagramNodeSpec } from "./artifact-content-types";

type Dir = "TD" | "LR";

const OPENERS: [string, string][] = [
  ["((", "))"],
  ["[(", ")]"],
  ["[[", "]]"],
  ["{{", "}}"],
  ["[", "]"],
  ["(", ")"],
  ["{", "}"],
];
const SKIP_LINE = /^(subgraph|end\b|style\b|classDef\b|class\b|linkStyle\b|click\b|direction\b|%%)/i;
const EDGE_RE = /^\s*(?:<?(?:-{2,}|={2,})>?|-\.+-?>?|--[ox])\s*(?:\|([^|]*)\|\s*)?/;
const EDGE_TEXT_RE = /^\s*--\s+([^->|=]+?)\s+-->\s*/;
const ID_RE = /^\s*([A-Za-z_]\w*)/;

const cleanLabel = (s: string) =>
  s
    .trim()
    .replace(/^["'`]|["'`]$/g, "")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

function readNode(src: string): { id: string; label?: string; rest: string } | null {
  const m = ID_RE.exec(src);
  if (!m) return null;
  const id = m[1]!;
  let rest = src.slice(m[0].length);
  for (const [open, close] of OPENERS) {
    if (rest.startsWith(open)) {
      const end = rest.indexOf(close, open.length);
      if (end < 0) return null;
      return { id, label: cleanLabel(rest.slice(open.length, end)), rest: rest.slice(end + close.length) };
    }
  }
  return { id, rest };
}

export function mermaidToDiagram(source: string): DiagramContent | null {
  const lines = source
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.replace(/%%.*$/, "").trim())
    .filter(Boolean);
  const head = /^(?:flowchart|graph)\s*(TD|TB|BT|LR|RL)?\s*;?$/i.exec(lines[0] ?? "");
  if (!head) return null;
  const dir: Dir = /LR|RL/i.test(head[1] ?? "") ? "LR" : "TD";

  const labels = new Map<string, string>();
  const order: string[] = [];
  const edges: { s: string; t: string; label?: string }[] = [];
  const touch = (id: string, label?: string) => {
    if (!order.includes(id)) order.push(id);
    if (label) labels.set(id, label);
  };

  for (const raw of lines.slice(1)) {
    const line = raw.replace(/;$/, "");
    if (SKIP_LINE.test(line)) continue;
    // "A & B --> C" groups
    let rest = line;
    let prev: string[] | null = null;
    let guard = 0;
    while (rest.trim() && guard++ < 40) {
      const group: string[] = [];
      let node = readNode(rest);
      if (!node) break;
      touch(node.id, node.label);
      group.push(node.id);
      rest = node.rest;
      while (/^\s*&\s*/.test(rest)) {
        rest = rest.replace(/^\s*&\s*/, "");
        node = readNode(rest);
        if (!node) break;
        touch(node.id, node.label);
        group.push(node.id);
        rest = node.rest;
      }
      if (prev) {
        for (const s of prev) for (const t of group) edges.push({ s, t, ...(pendingLabel ? { label: pendingLabel } : {}) });
      }
      prev = group;
      pendingLabel = undefined;
      const et = EDGE_TEXT_RE.exec(rest);
      const e = et ?? EDGE_RE.exec(rest);
      if (!e) break;
      pendingLabel = e[1]?.trim() || undefined;
      rest = rest.slice(e[0].length);
    }
    pendingLabel = undefined;
  }
  if (edges.length === 0 || order.length < 2) return null;

  
  const level = new Map(order.map((id) => [id, 0]));
  for (let i = 0; i < order.length; i++) {
    let changed = false;
    for (const { s, t } of edges) {
      const next = Math.min((level.get(s) ?? 0) + 1, order.length - 1);
      if (next > (level.get(t) ?? 0)) {
        level.set(t, next);
        changed = true;
      }
    }
    if (!changed) break;
  }
  const byLevel = new Map<number, string[]>();
  for (const id of order) {
    const l = level.get(id) ?? 0;
    byLevel.set(l, [...(byLevel.get(l) ?? []), id]);
  }
  const nodes: DiagramNodeSpec[] = [];
  for (const [l, ids] of byLevel) {
    ids.forEach((id, i) => {
      const off = i - (ids.length - 1) / 2;
      nodes.push(
        dir === "TD"
          ? { id, label: labels.get(id) ?? id, x: Math.round(300 + off * 230), y: l * 110 }
          : { id, label: labels.get(id) ?? id, x: l * 250, y: Math.round(200 + off * 90) },
      );
    });
  }
  const specs: DiagramEdgeSpec[] = edges.map((e, i) => ({
    id: `e${i + 1}`,
    source: e.s,
    target: e.t,
    ...(e.label ? { label: e.label } : {}),
  }));
  return { type: "diagram", nodes, edges: specs };
}

let pendingLabel: string | undefined;
