export type ChartType = "bar" | "line" | "pie" | "scatter";

export interface ChartSeries {
  key: string;
  label: string;
  color: string;
}

export interface ChartContent {
  type: "chart";
  chart_type: ChartType;
  x_key: string;
  x_label?: string;
  y_label?: string;
  caption?: string;
  data: Record<string, string | number>[];
  series: ChartSeries[];
}

export interface DiagramNodeSpec {
  id: string;
  label: string;
  x: number;
  y: number;
}
export interface DiagramEdgeSpec {
  id: string;
  source: string;
  target: string;
  label?: string;
}
export interface DiagramContent {
  type: "diagram";
  nodes: DiagramNodeSpec[];
  edges: DiagramEdgeSpec[];
}

export interface SummaryContent {
  type: "summary";
  /** Markdown: headings, bullets, paragraphs. */
  body: string;
}

export interface KeywordsContent {
  type: "keywords";
  items: { term: string; weight?: number; definition?: string; source?: unknown; sources?: unknown }[];
}

export type QuizKind = "open" | "true_false" | "mcq" | "fill_blank";
export interface QuizQuestion {
  id: string;
  question: string;
  answer: string;
  kind?: QuizKind;
  options?: string[];
  correct_index?: number;
  accepted_answers?: string[];
  explanation?: string;
}

export interface QuizContent {
  type: "quiz";
  questions: QuizQuestion[];
}

export interface McqContent {
  type: "mcq";
  questions: { id: string; question: string; options: string[]; correct_index: number; explanation?: string }[];
}

export interface FlashcardsContent {
  type: "flashcards";
  cards: { id: string; front: string; back: string }[];
}

export type ArtifactContent =
  | ChartContent
  | DiagramContent
  | SummaryContent
  | KeywordsContent
  | QuizContent
  | McqContent
  | FlashcardsContent;
