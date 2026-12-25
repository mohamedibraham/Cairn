import { useState } from "react";
import { Check, Copy, RefreshCw, Save } from "lucide-react";

export function MessageActions({
  content,
  onRegenerate,
  onSaveArtifact,
  regenerating,
}: {
  content: string;
  onRegenerate: () => void;
  onSaveArtifact: () => void;
  regenerating: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  const cls =
    "inline-flex items-center gap-1 rounded-sm border border-border bg-background px-1.5 py-0.5 text-2xs text-muted-foreground hover:bg-surface-raised hover:text-foreground disabled:opacity-50";

  return (
    <div className="mt-2 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
      <button className={cls} onClick={copy}>
        {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
        {copied ? "Copied" : "Copy"}
      </button>
      <button className={cls} onClick={onRegenerate} disabled={regenerating}>
        <RefreshCw className={`size-3 ${regenerating ? "animate-spin" : ""}`} />
        Regenerate
      </button>
      <button className={cls} onClick={onSaveArtifact}>
        <Save className="size-3" />
        Save as artifact
      </button>
    </div>
  );
}
