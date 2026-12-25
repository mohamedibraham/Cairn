import { Children, isValidElement, useMemo, type ReactElement, type ReactNode } from "react";
import ReactMarkdown, { defaultUrlTransform, type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArtifactBlockCard } from "@/components/artifacts/ArtifactBlockCard";
import { mermaidToDiagram } from "@/lib/mermaid-diagram";
import { prepareMarkdown } from "@/lib/markdown-utils";
import { CodeFence } from "./CodeFence";


export function MarkdownText({
  text,
  renderCitation,
}: {
  text: string;
  renderCitation: (n: number) => ReactNode;
}) {
  const source = useMemo(() => prepareMarkdown(text), [text]);

  const components: Components = {
    p: ({ children }) => (
      <p dir="auto" className="my-2 leading-relaxed first:mt-0 last:mb-0">
        {children}
      </p>
    ),
    h1: ({ children }) => <h3 dir="auto" className="mb-1 mt-4 text-base font-semibold first:mt-0">{children}</h3>,
    h2: ({ children }) => <h3 dir="auto" className="mb-1 mt-4 text-base font-semibold first:mt-0">{children}</h3>,
    h3: ({ children }) => <h4 dir="auto" className="mb-1 mt-3 text-sm font-semibold first:mt-0">{children}</h4>,
    h4: ({ children }) => <h5 dir="auto" className="mb-1 mt-3 text-sm font-medium first:mt-0">{children}</h5>,
    ul: ({ children }) => <ul dir="auto" className="my-2 list-disc space-y-1 ps-5">{children}</ul>,
    ol: ({ children }) => <ol dir="auto" className="my-2 list-decimal space-y-1 ps-5">{children}</ol>,
    li: ({ children }) => <li dir="auto" className="leading-relaxed [&>p]:my-0">{children}</li>,
    strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
    blockquote: ({ children }) => (
      <blockquote dir="auto" className="my-2 border-s-2 border-border ps-3 text-muted-foreground">
        {children}
      </blockquote>
    ),
    hr: () => <hr className="my-3 border-border" />,
    table: ({ children }) => (
      <div className="my-2 overflow-x-auto rounded-md border border-border">
        <table className="w-full border-collapse text-xs">{children}</table>
      </div>
    ),
    th: ({ children }) => <th dir="auto" className="border-b border-border bg-surface px-2 py-1 text-start font-medium">{children}</th>,
    td: ({ children }) => <td dir="auto" className="border-b border-border px-2 py-1">{children}</td>,
    a: ({ href, children }) => {
      if (href?.startsWith("cite:")) {
        const n = Number.parseInt(href.slice(5), 10);
        return <>{renderCitation(n) ?? `[${n}]`}</>;
      }
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary underline-offset-2 hover:underline">
          {children}
        </a>
      );
    },
    code: ({ children }) => (
      <code className="rounded-sm bg-surface-raised px-1 py-0.5 font-mono text-[0.85em]">{children}</code>
    ),
    pre: ({ children }) => {
      const child = Children.toArray(children)[0];
      if (!isValidElement(child)) return <pre>{children}</pre>;
      const props = (child as ReactElement<{ className?: string; children?: ReactNode }>).props;
      const lang = /language-([\w-]+)/.exec(props.className ?? "")?.[1];
      const code = String(props.children ?? "").replace(/\n$/, "");
      if (lang === "mermaid") {
        const diagram = mermaidToDiagram(code);
        if (diagram) return <div className="my-2"><ArtifactBlockCard title="Diagram" content={diagram} /></div>;
      }
      return <CodeFence code={code} lang={lang} />;
    },
  };

  return (
    <div className="min-w-0 break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={components}
        urlTransform={(url) => (url.startsWith("cite:") ? url : defaultUrlTransform(url))}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}
