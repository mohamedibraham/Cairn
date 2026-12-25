import { useState } from "react";
import { Check, ChevronLeft, ChevronRight, Eye, EyeOff, X } from "lucide-react";
import type { QuizContent, QuizQuestion } from "@/lib/artifact-content-types";

const navBtn =
  "inline-flex items-center gap-1 rounded-sm border border-border px-2 py-1 text-xs hover:bg-surface-raised disabled:opacity-40";

const norm = (s: string) => s.trim().toLowerCase();

function isGraded(q: QuizQuestion) {
  return q.kind === "true_false" || q.kind === "mcq" || q.kind === "fill_blank";
}

function isCorrect(q: QuizQuestion, value: string | number): boolean {
  if (q.kind === "true_false") return norm(String(value)) === norm(q.answer);
  if (q.kind === "mcq") return value === q.correct_index;
  if (q.kind === "fill_blank") {
    const accepted = q.accepted_answers?.length ? q.accepted_answers : [q.answer];
    return accepted.some((a) => norm(a) === norm(String(value)));
  }
  return false;
}

type Response = { value: string | number; correct: boolean };

function optionCls(answered: boolean, selected: boolean, correct: boolean) {
  if (answered && correct) return "border-primary text-primary";
  if (answered && selected) return "border-danger text-danger";
  return "border-border text-muted-foreground hover:bg-surface-raised";
}

function GradedQuestion({
  q,
  response,
  onAnswer,
}: {
  q: QuizQuestion;
  response: Response | undefined;
  onAnswer: (value: string | number) => void;
}) {
  const answered = !!response;

  if (q.kind === "true_false") {
    return (
      <div className="mt-3 flex gap-2">
        {["True", "False"].map((v) => {
          const selected = response?.value === v;
          const correct = norm(v) === norm(q.answer);
          return (
            <button
              key={v}
              disabled={answered}
              onClick={() => onAnswer(v)}
              className={`flex-1 rounded-sm border px-3 py-1.5 text-xs ${optionCls(answered, selected, correct)}`}
            >
              {v}
            </button>
          );
        })}
      </div>
    );
  }

  if (q.kind === "mcq") {
    return (
      <div className="mt-3 space-y-1">
        {(q.options ?? []).map((o, oi) => {
          const selected = response?.value === oi;
          const correct = oi === q.correct_index;
          return (
            <button
              key={oi}
              disabled={answered}
              onClick={() => onAnswer(oi)}
              className={`flex w-full items-center gap-2 rounded-sm border px-2 py-1 text-left text-xs ${optionCls(answered, selected, correct)}`}
            >
              <span className="font-mono text-2xs">{String.fromCharCode(65 + oi)}</span>
              <span className="flex-1">{o}</span>
              {answered && correct && <Check className="size-3" />}
              {answered && selected && !correct && <X className="size-3" />}
            </button>
          );
        })}
      </div>
    );
  }

  return null;
}

function QuestionText({
  q,
  response,
  fill,
  setFill,
  onSubmitFill,
}: {
  q: QuizQuestion;
  response: Response | undefined;
  fill: string;
  setFill: (v: string) => void;
  onSubmitFill: () => void;
}) {
  if (q.kind !== "fill_blank" || !q.question.includes("____")) {
    return <p className="text-sm leading-relaxed">{q.question}</p>;
  }
  const [before, after] = q.question.split("____");
  const state = response ? (response.correct ? "border-primary text-primary" : "border-danger text-danger") : "border-border";
  return (
    <p className="text-sm leading-relaxed">
      {before}
      <input
        aria-label="Fill in the blank"
        value={fill}
        disabled={!!response}
        onChange={(e) => setFill(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onSubmitFill();
          }
        }}
        className={`mx-1 inline-block w-32 rounded-sm border bg-background px-1.5 py-0.5 text-sm outline-none focus:border-primary ${state}`}
      />
      {after}
    </p>
  );
}

export function QuizBody({ content }: { content: QuizContent }) {
  const [i, setI] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [responses, setResponses] = useState<Record<string, Response>>({});
  const [fills, setFills] = useState<Record<string, string>>({});
  const q = content.questions[i];
  if (!q) return null;

  const graded = content.questions.filter(isGraded);
  const score = graded.filter((g) => responses[g.id]?.correct).length;
  const allDone = graded.length > 0 && graded.every((g) => responses[g.id]);
  const response = responses[q.id];

  const answer = (value: string | number) =>
    setResponses((r) => (r[q.id] ? r : { ...r, [q.id]: { value, correct: isCorrect(q, value) } }));
  const fill = fills[q.id] ?? "";
  const submitFill = () => {
    if (!response && fill.trim()) answer(fill);
  };

  const go = (d: number) => {
    setI((n) => n + d);
    setRevealed(false);
  };

  return (
    <div className="space-y-3">
      <div className="rounded-md border border-border bg-surface p-4">
        <QuestionText
          q={q}
          response={response}
          fill={fill}
          setFill={(v) => setFills((f) => ({ ...f, [q.id]: v }))}
          onSubmitFill={submitFill}
        />
        {isGraded(q) ? (
          <>
            {q.kind === "fill_blank" ? (
              <div className="mt-3 flex items-center gap-2">
                <button
                  onClick={submitFill}
                  disabled={!!response || !fill.trim()}
                  className="rounded-sm border border-border px-2 py-1 text-xs hover:bg-surface-raised disabled:opacity-40"
                >
                  Check
                </button>
                {response && !response.correct && (
                  <span className="text-xs text-muted-foreground">
                    Answer: <span className="text-primary">{q.accepted_answers?.[0] ?? q.answer}</span>
                  </span>
                )}
              </div>
            ) : (
              <GradedQuestion q={q} response={response} onAnswer={answer} />
            )}
            {response && (
              <p className={`mt-2 font-mono text-2xs uppercase tracking-wider ${response.correct ? "text-primary" : "text-danger"}`}>
                {response.correct ? "Correct" : "Incorrect"}
              </p>
            )}
            {response && q.explanation && (
              <p className="mt-2 border-t border-border pt-2 text-xs leading-relaxed text-muted-foreground">
                {q.explanation}
              </p>
            )}
          </>
        ) : (
          <>
            <button
              onClick={() => setRevealed((r) => !r)}
              className="mt-3 inline-flex items-center gap-1.5 rounded-sm border border-border px-2 py-1 text-2xs text-muted-foreground hover:bg-surface-raised hover:text-foreground"
            >
              {revealed ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
              {revealed ? "Hide answer" : "Reveal answer"}
            </button>
            {revealed && (
              <div className="mt-3 border-t border-border pt-3">
                <p className="text-sm leading-relaxed text-primary">{q.answer}</p>
                {q.explanation && (
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{q.explanation}</p>
                )}
              </div>
            )}
          </>
        )}
      </div>
      <div className="flex items-center justify-between">
        <button className={navBtn} disabled={i === 0} onClick={() => go(-1)}>
          <ChevronLeft className="size-3" /> Prev
        </button>
        <span className="font-mono text-2xs text-muted-foreground">
          {i + 1} / {content.questions.length}
          {graded.length > 0 && (
            <span className={allDone ? "ml-2 text-primary" : "ml-2"}>
              · score {score} / {graded.length}
            </span>
          )}
        </span>
        <button className={navBtn} disabled={i === content.questions.length - 1} onClick={() => go(1)}>
          Next <ChevronRight className="size-3" />
        </button>
      </div>
    </div>
  );
}
