import type {
  ArtifactContent,
  ChartContent,
  DiagramContent,
} from "./artifact-content-types";
import type { GeneratedArtifact } from "./view-models";

export type { ArtifactContent } from "./artifact-content-types";

export interface ScopeNames {
  /** file id -> file name */
  file?: (id: string) => string | undefined;
  project?: string;
}

export function artifactScopeLabel(a: GeneratedArtifact, names: ScopeNames = {}): string {
  if ("file_id" in a.scope) {
    const n = names.file?.(a.scope.file_id);
    return n ? `file · ${n}` : "file";
  }
  return names.project ? `project · ${names.project}` : "project";
}

export function artifactScopeKind(a: GeneratedArtifact): "project" | "file" {
  return "file_id" in a.scope ? "file" : "project";
}

export function artifactScopeId(a: GeneratedArtifact): string {
  return "file_id" in a.scope ? a.scope.file_id : a.scope.project_id;
}

// ---------- mock download ----------

function slug(title: string) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function chartSvg(title: string, c: ChartContent): string {
  const rows = c.data.length;
  const w = 720;
  const h = 360;
  const bw = Math.floor((w - 80) / (rows * c.series.length + rows));
  let bars = "";
  c.data.forEach((d, i) => {
    c.series.forEach((s, j) => {
      const v = Number(d[s.key] ?? 0);
      const bh = Math.max(2, v * 4);
      const x = 60 + i * (bw * c.series.length + bw) + j * bw;
      bars += `<rect x="${x}" y="${h - 40 - bh}" width="${bw - 2}" height="${bh}" fill="#2E9C8C" opacity="${1 - j * 0.28}"/>`;
    });
    bars += `<text x="${60 + i * (bw * c.series.length + bw)}" y="${h - 22}" font-size="11" fill="#9AA1AF">${String(d[c.x_key])}</text>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#12151B"/><text x="24" y="32" font-size="14" fill="#E7E9EE">${title}</text>${bars}</svg>`;
}

function diagramSvg(title: string, d: DiagramContent): string {
  const pos = new Map(d.nodes.map((n) => [n.id, n]));
  const offX = 40 - Math.min(...d.nodes.map((n) => n.x));
  const offY = 80 - Math.min(...d.nodes.map((n) => n.y));
  const w = Math.max(...d.nodes.map((n) => n.x)) + offX + 220;
  const h = Math.max(...d.nodes.map((n) => n.y)) + offY + 100;
  const edges = d.edges
    .map((e) => {
      const s = pos.get(e.source);
      const t = pos.get(e.target);
      if (!s || !t) return "";
      return `<line x1="${s.x + offX + 150}" y1="${s.y + offY + 16}" x2="${t.x + offX}" y2="${t.y + offY + 16}" stroke="#E0A458" stroke-width="1.5"/>`;
    })
    .join("");
  const nodes = d.nodes
    .map(
      (n) =>
        `<g><rect x="${n.x + offX}" y="${n.y + offY}" width="150" height="34" rx="6" fill="#20242E" stroke="#2A2F3A"/><text x="${n.x + offX + 10}" y="${n.y + offY + 21}" font-size="11" fill="#E7E9EE">${n.label}</text></g>`,
    )
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#12151B"/><text x="24" y="40" font-size="14" fill="#E7E9EE">${title}</text>${edges}${nodes}</svg>`;
}

/** Mock export of any structured artifact payload — format chosen per type. */
export function buildContentDownload(
  title: string,
  content: ArtifactContent,
  meta?: string,
): { filename: string; mime: string; body: string } {
  const base = slug(title) || "artifact";
  const header = `# ${title}\n${meta ? `\n_${meta}_\n` : ""}`;

  switch (content.type) {
    case "chart":
      return { filename: `${base}.svg`, mime: "image/svg+xml", body: chartSvg(title, content) };
    case "diagram":
      return { filename: `${base}.svg`, mime: "image/svg+xml", body: diagramSvg(title, content) };
    case "summary":
      return { filename: `${base}.md`, mime: "text/markdown", body: `${header}\n${content.body}\n` };
    case "keywords":
      return {
        filename: `${base}.json`,
        mime: "application/json",
        body: JSON.stringify({ title, keywords: content.items }, null, 2),
      };
    case "flashcards":
      return {
        filename: `${base}.json`,
        mime: "application/json",
        body: JSON.stringify({ title, cards: content.cards }, null, 2),
      };
    case "quiz":
      return {
        filename: `${base}.md`,
        mime: "text/markdown",
        body:
          header +
          "\n" +
          content.questions
            .map((q, i) => `${i + 1}. ${q.question}\n\n   **Answer:** ${q.answer}\n`)
            .join("\n"),
      };
    case "mcq":
      return {
        filename: `${base}.md`,
        mime: "text/markdown",
        body:
          header +
          "\n" +
          content.questions
            .map(
              (q, i) =>
                `${i + 1}. ${q.question}\n${q.options
                  .map((o, n) => `   - ${o}${n === q.correct_index ? "  ✓" : ""}\n`)
                  .join("")}`,
            )
            .join("\n"),
      };
  }
}

export function buildArtifactDownload(a: GeneratedArtifact, scopeLabel?: string) {
  return buildContentDownload(a.title, a.content, `${scopeLabel ?? artifactScopeLabel(a)} · ${a.created_at}`);
}

function triggerDownload({
  filename,
  mime,
  body,
}: {
  filename: string;
  mime: string;
  body: string;
}) {
  const blob = new Blob([body], { type: mime });
  const url = URL.createObjectURL(blob);
  const el = document.createElement("a");
  el.href = url;
  el.download = filename;
  document.body.appendChild(el);
  el.click();
  el.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}

export function downloadArtifact(a: GeneratedArtifact, scopeLabel?: string) {
  return triggerDownload(buildArtifactDownload(a, scopeLabel));
}

/** Download an inline chat block's structured content. */
export function downloadContent(title: string, content: ArtifactContent) {
  return triggerDownload(buildContentDownload(title, content));
}
