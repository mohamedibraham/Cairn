import { Plus } from "lucide-react";
import { InitialsAvatar } from "@/components/InitialsAvatar";
import type { Conversation } from "@/lib/view-models";

export function ConversationList({
  items,
  activeId,
  onSelect,
  onNew,
}: {
  items: Conversation[];
  activeId: string;
  onSelect: (id: string) => void;
  onNew?: () => void;
}) {
  return (
    <div className="flex h-full flex-col border-r border-border bg-surface">
      <div className="flex items-center border-b border-border px-3 py-2">
        <span className="text-2xs uppercase tracking-wider text-muted-foreground">
          Conversations
        </span>
        {onNew && (
          <button
            type="button"
            onClick={onNew}
            title="New conversation"
            aria-label="New conversation"
            className="ml-auto rounded-sm p-0.5 text-muted-foreground hover:bg-surface-raised hover:text-foreground"
          >
            <Plus className="size-3.5" />
          </button>
        )}
      </div>
      <ul className="flex-1 overflow-auto">
        {items.map((c) => {
          const active = c.id === activeId;
          return (
            <li key={c.id}>
              <button
                onClick={() => onSelect(c.id)}
                className={`relative flex w-full flex-col gap-1 border-b border-border px-3 py-2 text-left hover:bg-surface-raised ${
                  active ? "bg-surface-raised" : ""
                }`}
              >
                <span
                  aria-hidden
                  className={`absolute left-0 top-1 bottom-1 w-[2px] ${active ? "bg-primary" : "bg-transparent"}`}
                />
                <span className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate text-xs font-medium">{c.title}</span>
                  <InitialsAvatar name={c.created_by} verb="Started by" />
                </span>
                <span className="font-mono text-2xs text-muted-foreground">
                  {c.scoped_file_ids.length === 0
                    ? "Context: Entire project"
                    : `Context: ${c.scoped_file_ids.length} file${c.scoped_file_ids.length > 1 ? "s" : ""}`}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
