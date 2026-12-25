import { Background, BackgroundVariant, MarkerType, ReactFlow, type Edge, type Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useMemo } from "react";
import type { DiagramContent } from "@/lib/artifact-content-types";

export function DiagramBody({ content }: { content: DiagramContent }) {
  const nodes: Node[] = useMemo(
    () =>
      content.nodes.map((n) => ({
        id: n.id,
        position: { x: n.x, y: n.y },
        data: { label: n.label },
        style: {
          background: "var(--surface-raised, var(--card))",
          color: "var(--foreground)",
          border: "1px solid var(--border)",
          borderRadius: 6,
          fontSize: 11,
          padding: "6px 10px",
          width: 150,
          whiteSpace: "normal" as const,
          overflowWrap: "anywhere" as const,
          lineHeight: 1.35,
        },
      })),
    [content.nodes],
  );

  const edges: Edge[] = useMemo(
    () =>
      content.edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.label,
        animated: true,
        style: { stroke: "var(--trace)" },
        markerEnd: { type: MarkerType.ArrowClosed, color: "var(--trace)", width: 16, height: 16 },
        labelStyle: { fill: "var(--muted-foreground)", fontSize: 10 },
      })),
    [content.edges],
  );

  return (
    <div className="h-full w-full overflow-hidden rounded-sm border border-border">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        fitView
        proOptions={{ hideAttribution: true }}
        nodesDraggable
        zoomOnScroll={false}
        panOnScroll={false}
      >
        <Background variant={BackgroundVariant.Dots} gap={16} size={1} color="var(--border)" />
      </ReactFlow>
    </div>
  );
}
