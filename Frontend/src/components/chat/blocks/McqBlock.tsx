import { useState } from "react";
import { Check, X } from "lucide-react";
import type { McqContent } from "@/lib/artifact-content-types";

export function McqBody({ content }: { content: McqContent }) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState(false);

  const score = content.questions.filter((q) => answers[q.id] === q.correct_index).length;

  return (
    <div className="space-y-3">
      <ol className="max-h-[52vh] space-y-3 overflow-auto pr-1">
        {content.questions.map((q, qi) => (
          <li key={q.id} className="rounded-md border border-border bg-surface p-3">
            <div className="flex gap-2 text-sm">
              <span className="font-mono text-2xs text-muted-foreground">{qi + 1}</span>
              <span>{q.question}</span>
            </div>
            <div className="mt-2 space-y-1 pl-6">
              {q.options.map((o, oi) => {
                const selected = answers[q.id] === oi;
                const correct = oi === q.correct_index;
                const state =
                  checked && correct
                    ? "border-primary text-primary"
                    : checked && selected && !correct
                      ? "border-danger text-danger"
                      : selected
                        ? "border-primary/60"
                        : "border-border text-muted-foreground hover:bg-surface-raised";
                return (
                  <button
                    key={oi}
                    disabled={checked}
                    onClick={() => setAnswers((a) => ({ ...a, [q.id]: oi }))}
                    className={`flex w-full items-center gap-2 rounded-sm border px-2 py-1 text-left text-xs ${state}`}
                  >
                    <span className="font-mono text-2xs">{String.fromCharCode(65 + oi)}</span>
                    <span className="flex-1">{o}</span>
                    {checked && correct && <Check className="size-3" />}
                    {checked && selected && !correct && <X className="size-3" />}
                  </button>
                );
              })}
            </div>
            {checked && q.explanation && (
              <p className="mt-2 border-t border-border pl-6 pt-2 text-xs leading-relaxed text-muted-foreground">
                {q.explanation}
              </p>
            )}
          </li>
        ))}
      </ol>
      <div className="flex items-center gap-3">
        <button
          onClick={() => setChecked((c) => !c)}
          className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
        >
          {checked ? "Try again" : "Check answers"}
        </button>
        {checked && (
          <span className="font-mono text-2xs text-muted-foreground">
            {score} / {content.questions.length} correct
          </span>
        )}
      </div>
    </div>
  );
}
