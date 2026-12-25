import type { FileVersion } from "./view-models";

export type UserFileStatus = "uploaded" | "processing" | "ready" | "failed";

export const USER_STATUS_LABEL: Record<UserFileStatus, string> = {
  uploaded: "Uploaded",
  processing: "Processing",
  ready: "Ready",
  failed: "Failed",
};

export function userFileStatus(v: Pick<FileVersion, "processing_status" | "embedding_status">): UserFileStatus {
  if (v.processing_status === "failed" || v.embedding_status === "failed") return "failed";
  if (v.processing_status === "queued") return "uploaded";
  if (v.processing_status === "chunked" && v.embedding_status === "completed") return "ready";
  return "processing";
}

export type StepState = "done" | "active" | "pending" | "failed";
export interface PipelineStep {
  key: "upload" | "extract" | "chunk" | "embed" | "index";
  label: string;
  short: string;
  state: StepState;
}


export function pipelineSteps(v: Pick<FileVersion, "processing_status" | "embedding_status">): PipelineStep[] {
  const p = v.processing_status;
  const e = v.embedding_status;
  const extract: StepState =
    p === "chunked" ? "done" : p === "processing" ? "active" : p === "failed" ? "failed" : "pending";
  const chunk: StepState =
    p === "chunked" ? "done" : p === "failed" ? "failed" : "pending";
  let embed: StepState = "pending";
  let index: StepState = "pending";
  if (p === "chunked") {
    if (e === "completed") { embed = "done"; index = "done"; }
    else if (e === "embedding") embed = "active";
    else if (e === "failed") embed = "failed";
  }
  return [
    { key: "upload", label: "File uploaded", short: "Upload", state: "done" },
    { key: "extract", label: "Text extracted", short: "Text extraction", state: extract },
    { key: "chunk", label: "Chunks created", short: "Chunking", state: chunk },
    { key: "embed", label: "Embeddings generated", short: "Embedding", state: embed },
    { key: "index", label: "Search index", short: "Indexing", state: index },
  ];
}

export function relativeTime(iso: string, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d}d ago`;
  const mo = Math.round(d / 30);
  if (mo < 12) return `${mo}mo ago`;
  return `${Math.round(mo / 12)}y ago`;
}
