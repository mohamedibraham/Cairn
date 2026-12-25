import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import { AlertCircle, Eye, EyeOff, Lock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type FieldProps = { id: string; label: string } & Omit<InputHTMLAttributes<HTMLInputElement>, "id">;

function Shell({ id, label, icon, right, children }: { id: string; label: string; icon: ReactNode; right?: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs font-medium">
        {label}
      </Label>
      <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted-foreground">{icon}</span>
        {children}
        {right}
      </div>
    </div>
  );
}

/** Text input with a leading icon. */
export function AuthField({ id, label, icon, className = "", ...props }: FieldProps & { icon: ReactNode }) {
  return (
    <Shell id={id} label={label} icon={icon}>
      <Input id={id} className={`h-10 bg-background pl-9 text-sm ${className}`} {...props} />
    </Shell>
  );
}

/** Password input with a show/hide toggle. */
export function PasswordField({ id, label, className = "", ...props }: FieldProps) {
  const [visible, setVisible] = useState(false);
  return (
    <Shell
      id={id}
      label={label}
      icon={<Lock className="size-4" />}
      right={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-2 my-auto flex size-7 items-center justify-center rounded-sm text-muted-foreground hover:bg-surface-raised hover:text-foreground"
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      }
    >
      <Input id={id} type={visible ? "text" : "password"} className={`h-10 bg-background pl-9 pr-10 text-sm ${className}`} {...props} />
    </Shell>
  );
}

export function AuthError({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
    >
      <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
