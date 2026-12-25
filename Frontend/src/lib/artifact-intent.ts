import type { ArtifactType } from "./view-models";

const TYPE_PATTERNS: [ArtifactType, RegExp][] = [
  ["flashcards", /\bflash ?cards?\b/i],
  ["mcq", /\b(mcqs?|multiple[- ]choice)\b/i],
  ["quiz", /\bquiz(zes)?\b/i],
  ["diagram", /\b(diagram|flow ?chart|mind ?map)\b/i],
  ["chart", /\b(chart|graph|plot)\b/i],
  ["keywords", /\b(keywords?|key terms?)\b/i],
  ["summary", /\bsummari[sz]e\b|\bsummary\b/i],
];
const GENERATE_VERB = /\b(generate|create|make|build|draw|plot|give me|show me|write|produce)\b/i;


export function detectRequestedType(text: string): ArtifactType | null {
  const t = text.trim();
  if (!t) return null;
  for (const [type, re] of TYPE_PATTERNS) {
    if (!re.test(t)) continue;
    if (type === "summary" && /\bsummari[sz]e\b/i.test(t)) return type;
    if (GENERATE_VERB.test(t)) return type;
  }
  return null;
}

