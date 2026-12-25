import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { initials } from "@/lib/profile-store";


export function shortName(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length < 2) return name;
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

export function InitialsAvatar({
  name,
  verb,
  className = "",
}: {
  name: string;
  verb: string;
  className?: string;
}) {
  if (!name) return null;
  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            aria-label={`${verb} ${name}`}
            className={`flex h-5 shrink-0 cursor-default items-center rounded-full border border-border px-1.5 font-mono text-2xs text-muted-foreground ${className}`}
          >
            {initials(name)}
          </span>
        </TooltipTrigger>
        <TooltipContent className="border border-border bg-surface-raised text-xs text-foreground">
          {verb} {shortName(name)}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
