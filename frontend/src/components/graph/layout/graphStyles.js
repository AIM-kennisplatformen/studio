export const NODE_STYLE_TYPES = [
  { id: "base", label: "Base", selector: ".custom-node" },
  {
    id: "current",
    label: "Current",
    selector: ".custom-node.focussed-node",
  },
  { id: "parent", label: "Parent", selector: ".custom-node.parent-node" },
  { id: "child", label: "Child", selector: ".custom-node.child-node" },
  {
    id: "breadcrumb",
    label: "Breadcrumb",
    selector: ".custom-node.breadcrumb-node",
  },
  { id: "helper", label: "Helper", selector: ".custom-node.helper-node" },
  {
    id: "sub-helper",
    label: "Sub-helper",
    selector: ".custom-node.sub-helper-node",
  },
];

export const DEFAULT_GRAPH_STYLES = {
  nodes: {
    base: `.custom-node {
  background: #ffffff;
  color: var(--primary);
  border: 2px solid var(--primary);
  border-radius: 8px;
  padding: 8px;
  font-size: 12px;
  font-weight: normal;
  white-space: pre-wrap;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
}`,
    current: `.custom-node.focussed-node {
  background: var(--primary);
  color: var(--primary-foreground);
}`,
    parent: `.custom-node.parent-node {
  background: var(--secondary);
  color: var(--secondary-foreground);
}`,
    child: `.custom-node.child-node {
  background: var(--accent);
  color: var(--accent-foreground);
}`,
    breadcrumb: `.custom-node.breadcrumb-node {
  background: var(--destructive);
  color: var(--destructive-foreground);
}`,
    helper: `.custom-node.helper-node {
  background: var(--muted);
  color: var(--muted-foreground);
}`,
    "sub-helper": `.custom-node.sub-helper-node {
  background: var(--muted);
  color: var(--muted-foreground);
  font-size: 10px;
  padding: 4px;
}`,
  },
  edge: `@keyframes edgeFlow {
  from {
    stroke-dashoffset: 20;
  }
  to {
    stroke-dashoffset: 0;
  }
}

.react-flow__edge .custom-solid-edge {
  stroke: var(--primary);
  stroke-width: 2px;
  stroke-dasharray: none;
  pointer-events: all;
  transition:
    stroke 0.2s ease,
    stroke-width 0.2s ease;
}

.react-flow__edge:hover .custom-solid-edge {
  stroke: var(--primary-dark);
  stroke-width: 3px;
  stroke-dasharray: 5 5;
  animation: edgeFlow 1s linear infinite;
}`,
};

export function stylesToCss(styles) {
  return [
    ...NODE_STYLE_TYPES.map(({ id }) => styles.nodes[id] ?? ""),
    styles.edge,
  ].join("\n\n");
}
