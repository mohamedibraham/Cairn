import type {
  FlashcardsContent,
  KeywordsContent,
  McqContent,
  QuizContent,
} from "./artifact-content-types";
import type { ArtifactType } from "./view-models";
import type { MessageBlock } from "./chat-api";
import { detectRequestedType } from "./artifact-intent";
import { stripInlineMath } from "./markdown-utils";

const stripCites = (t: string) => t.replace(/\s*\[\d{1,3}\](?!\()/g, "");
const clean = (t: string) =>
  stripInlineMath(stripCites(t))
    .replace(/\*\*|__/g, "")
    .replace(/^[\s*\-•\d.)]+(?=\S)/, (m) => (/\d/.test(m) && /^\s*\d+[.)]\s/.test(m) ? "" : m.replace(/[*\-•]/g, "")))
    .replace(/\s+/g, " ")
    .trim();
const trimTail = (t: string) => t.replace(/[\s*\-•]+$/g, "").replace(/\n\s*(?:#{1,6}\s.*|-{3,})\s*$/s, "");

export function parseFlashcards(text: string): FlashcardsContent | null {
  const marker = /\*{0,2}Front\s*:?\s*\*{0,2}:?/gi;
  const hits = [...text.matchAll(marker)];
  if (hits.length === 0) return null;
  const cards: FlashcardsContent["cards"] = [];
  hits.forEach((h, i) => {
    const start = h.index! + h[0].length;
    const end = i + 1 < hits.length ? hits[i + 1]!.index! : text.length;
    const seg = text.slice(start, end);
    const bm = /\*{0,2}Back\s*:?\s*\*{0,2}:?/i.exec(seg);
    if (!bm) return;
    const front = clean(trimTail(seg.slice(0, bm.index)));
    const backRaw = seg.slice(bm.index + bm[0].length).split(/\n\s*#{1,6}\s|\n\s*-{3,}\s*(?:\n|$)/)[0] ?? "";
    const back = clean(trimTail(backRaw));
    if (front && back) cards.push({ id: `c${cards.length + 1}`, front, back });
  });
  return cards.length > 0 ? { type: "flashcards", cards } : null;
}

const QUESTION_LINE = /^\s*(?:#{1,6}\s*)?(?:\d+[.)]\s*)?[*-]?\s*\*{0,2}\s*(?:Question|Q)\s*\d*\s*[:.)]?\s*\*{0,2}/i;
function splitQuestions(text: string): string[] {
  const lines = text.split("\n");
  const starts = lines.map((l, i) => (QUESTION_LINE.test(l) ? i : -1)).filter((i) => i >= 0);
  if (starts.length === 0) return [text];
  return starts.map((s, k) => lines.slice(s, k + 1 < starts.length ? starts[k + 1] : lines.length).join("\n"));
}
const OPTION_RE = /^\s*(?:[-*]\s*)?\*{0,2}\(?([A-Ha-h])[).:]\*{0,2}\s+(.+?)\s*$/;

export function parseMcq(text: string): McqContent | null {
  const questions: McqContent["questions"] = [];
  for (const block of splitQuestions(text)) {
    const lines = block.split("\n");
    const options: { letter: string; text: string }[] = [];
    let firstOpt = -1;
    lines.forEach((l, i) => {
      const m = OPTION_RE.exec(l);
      if (m && !/^\s*\*{0,2}(Correct|Answer|Explanation)/i.test(l)) {
        if (firstOpt < 0) firstOpt = i;
        options.push({ letter: m[1]!.toUpperCase(), text: clean(m[2]!) });
      }
    });
    if (options.length < 2) continue;
    const question = clean(lines.slice(0, firstOpt).join(" ").replace(QUESTION_LINE, ""));
    const cm = /(?:Correct\s*Answer|Answer)\s*:?\s*\*{0,2}\s*:?\s*\*{0,2}\s*\(?([A-Ha-h])\b/i.exec(block);
    if (!question || !cm) continue;
    const idx = options.findIndex((o) => o.letter === cm[1]!.toUpperCase());
    if (idx < 0) continue;
    const em = /\*{0,2}Explanation\*{0,2}\s*:?\s*\*{0,2}\s*([\s\S]*)$/i.exec(block);
    const explanation = em ? clean(em[1]!) : "";
    questions.push({
      id: `q${questions.length + 1}`,
      question,
      options: options.map((o) => o.text),
      correct_index: idx,
      ...(explanation ? { explanation } : {}),
    });
  }
  return questions.length > 0 ? { type: "mcq", questions } : null;
}

export function parseQuiz(text: string): QuizContent | null {
  const questions: QuizContent["questions"] = [];
  for (const block of splitQuestions(text)) {
    const am = /\*{0,2}Answer\s*:?\s*\*{0,2}:?\s*([\s\S]*?)(?=\*{0,2}Explanation|$)/i.exec(block);
    if (!am) continue;
    const question = clean(block.slice(0, am.index).replace(QUESTION_LINE, ""));
    const answer = clean(am[1]!);
    const em = /\*{0,2}Explanation\*{0,2}\s*:?\s*\*{0,2}\s*([\s\S]*)$/i.exec(block);
    const explanation = em ? clean(em[1]!) : "";
    if (question && answer) {
      questions.push({ id: `q${questions.length + 1}`, question, answer, ...(explanation ? { explanation } : {}) });
    }
  }
  return questions.length > 0 ? { type: "quiz", questions } : null;
}

export function parseKeywords(text: string): KeywordsContent | null {
  const items: KeywordsContent["items"] = [];
  for (const line of text.split("\n")) {
    const m = /^\s*(?:[-*•]|\d+[.)])\s*\*{0,2}([^*:\n—–]{1,60}?)\*{0,2}\s*(?:[:—–]|\s-\s)\s*(.+)$/.exec(line);
    if (!m) continue;
    const term = clean(m[1]!);
    const definition = clean(m[2]!);
    if (term) items.push({ term, ...(definition ? { definition } : {}) });
  }
  return items.length >= 3 ? { type: "keywords", items } : null;
}

const TITLES: Partial<Record<ArtifactType, string>> = {
  flashcards: "Flashcards",
  mcq: "Multiple choice",
  quiz: "Quiz",
  keywords: "Keywords",
};


export function requestedTypeOf(userText: string): ArtifactType | null {
  const m = /^\s*Generate an? (summary|chart|diagram|quiz|mcq|flashcards|keywords)\b/i.exec(userText);
  return (m?.[1]?.toLowerCase() as ArtifactType | undefined) ?? detectRequestedType(userText);
}

export function deriveLegacyBlocks(userText: string, assistantText: string): MessageBlock[] | null {
  const type = requestedTypeOf(userText);
  if (!type) return null;
  const content =
    type === "flashcards" ? parseFlashcards(assistantText)
    : type === "mcq" ? parseMcq(assistantText)
    : type === "quiz" ? parseQuiz(assistantText)
    : type === "keywords" ? parseKeywords(assistantText)
    : null;
  if (!content) return null;
  return [{ type: "artifact", title: TITLES[type] ?? type, content }];
}
