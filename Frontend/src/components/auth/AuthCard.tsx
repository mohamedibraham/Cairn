import type { ReactNode } from "react";
import { BarChart3, FileCheck2, Users } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { BRAND } from "@/lib/brand";

/** Only same-site paths are accepted as a post-login destination. */
export function safeRedirect(target: string | undefined): string {
  if (!target || !target.startsWith("/") || target.startsWith("//") || target.includes("\\")) return "/";
  return target;
}

const FEATURES = [
  { icon: FileCheck2, text: "Every answer cites the exact passage it came from" },
  { icon: BarChart3, text: "Charts, diagrams and quizzes generated from your files" },
  { icon: Users, text: "Shared workspaces with roles for your team" },
];

function BrandPanel() {
  return (
    <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-surface p-12 lg:flex">
      {/* soft colour glows */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(60% 50% at 15% 8%, color-mix(in srgb, var(--primary) 26%, transparent), transparent 70%), radial-gradient(50% 40% at 95% 95%, color-mix(in srgb, var(--trace) 16%, transparent), transparent 70%)",
        }}
      />
      {/* faint grid, fading out towards the edges */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
          maskImage: "radial-gradient(ellipse at 30% 40%, black 20%, transparent 70%)",
          WebkitMaskImage: "radial-gradient(ellipse at 30% 40%, black 20%, transparent 70%)",
        }}
      />

      <div className="relative">
        <Logo size={36} />
      </div>

      <div className="relative max-w-lg">
        <h2 className="text-4xl font-semibold leading-[1.15] tracking-tight">
          Answers you can <span className="text-primary">trace</span> to the source.
        </h2>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">{BRAND.description}</p>

        {/* a tiny preview of the product: a cited answer */}
        <div className="mt-9 max-w-md rounded-xl border border-border bg-background/70 p-4 shadow-xl backdrop-blur">
          <div className="mb-2 font-mono text-2xs uppercase tracking-wider text-muted-foreground">Assistant</div>
          <p className="text-sm leading-relaxed">
            Revenue grew steadily through 2025 and peaked in December at 840 USD k{" "}
            <span className="mx-0.5 inline-flex items-center rounded-sm border border-trace/50 px-1 font-mono text-2xs text-trace">
              [1]
            </span>
            .
          </p>
          <div className="mt-3 flex items-center gap-2 rounded-md border border-border bg-surface px-2.5 py-1.5">
            <FileCheck2 className="size-3.5 shrink-0 text-trace" />
            <span className="truncate font-mono text-2xs">monthly_sales_report.txt</span>
            <span className="ml-auto shrink-0 font-mono text-2xs text-muted-foreground">Line 24</span>
          </div>
        </div>

        <ul className="mt-9 space-y-3">
          {FEATURES.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3 text-sm text-muted-foreground">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-background/60 text-primary">
                <Icon className="size-3.5" />
              </span>
              {text}
            </li>
          ))}
        </ul>
      </div>

      <div className="relative text-xs text-muted-foreground">
        © {new Date().getFullYear()} {BRAND.name}
      </div>
    </aside>
  );
}

/** Shared layout of the login / register / invite pages: brand panel on the left (desktop), form on the right. */
export function AuthCard({
  title,
  subtitle,
  footer,
  children,
}: {
  title: string;
  subtitle?: string;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-screen bg-background text-foreground lg:grid-cols-[1.05fr_1fr]">
      <BrandPanel />
      <main className="flex flex-col items-center justify-center px-6 py-10 sm:px-10">
        <div className="w-full max-w-sm">
          <div className="mb-9 lg:hidden">
            <Logo />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>}
          <div className="mt-7">{children}</div>
          {footer && <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
