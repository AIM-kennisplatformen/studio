import { useState } from "react";
import { useAtomValue } from "jotai";
import { Plus, X } from "lucide-react";
import { nodesAtom } from "../../../../lib/atoms";

const INPUT_CLASS =
  "focus:border-primary h-8 min-w-0 rounded-md border border-gray-200 bg-white px-2 text-sm text-gray-900 outline-none";

const ADD_BUTTON_CLASS =
  "flex items-center gap-1.5 self-start !px-3 !py-1.5 !text-sm";

const SECONDARY_BUTTON_CLASS =
  "!border-gray-200 !bg-white !px-3 !py-1.5 !text-sm !text-gray-700 hover:!bg-gray-50";

const DEFAULT_GAP = 20;

let nextConstraintId = 0;
const createId = (prefix) => `${prefix}-${Date.now()}-${nextConstraintId++}`;

function Section({ title, technicalName, children }) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
        <span className="truncate font-mono text-[11px] text-gray-500">
          {technicalName}
        </span>
      </div>
      {children}
    </section>
  );
}

function NodeSelect({ value, onChange, nodes, label }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={INPUT_CLASS}>
      {nodes.map((node) => (
        <option key={node.id} value={node.id}>
          {node.label}
        </option>
      ))}
    </select>
  );
}

export default function ConstraintsMenu({ constraints, setConstraints }) {
  const graphNodes = useAtomValue(nodesAtom);
  const nodes = graphNodes.map((node) => ({
    id: node.id,
    label: node.data?.label ?? node.id,
  }));
  const nodeLabel = (id) =>
    nodes.find((node) => node.id === String(id))?.label ?? id;

  const [errorMessage, setErrorMessage] = useState("");

  const [fixedNode, setFixedNode] = useState("");
  const [fixedX, setFixedX] = useState("0");
  const [fixedY, setFixedY] = useState("0");

  const [alignmentType, setAlignmentType] = useState(null);
  const [alignmentNodes, setAlignmentNodes] = useState([]);

  const [relNode1, setRelNode1] = useState("");
  const [relNode2, setRelNode2] = useState("");
  const [relDir, setRelDir] = useState("left-right");
  const [relGap, setRelGap] = useState("");

  const unfixedNodes = nodes.filter(
    (node) => !constraints.fixed.some((c) => c.nodeId === node.id)
  );
  const selectedFixedNode = unfixedNodes.some((n) => n.id === fixedNode)
    ? fixedNode
    : (unfixedNodes[0]?.id ?? "");
  const selectedRelNode1 = nodes.some((n) => n.id === relNode1)
    ? relNode1
    : (nodes[0]?.id ?? "");
  const selectedRelNode2 = nodes.some((n) => n.id === relNode2)
    ? relNode2
    : (nodes[1]?.id ?? nodes[0]?.id ?? "");

  const addConstraint = (kind, constraint) =>
    setConstraints((prev) => ({
      ...prev,
      [kind]: [...prev[kind], constraint],
    }));

  const deleteConstraint = (kind, id) =>
    setConstraints((prev) => ({
      ...prev,
      [kind]: prev[kind].filter((c) => c.id !== id),
    }));

  const handleAddFixed = () => {
    if (!selectedFixedNode) return;
    addConstraint("fixed", {
      id: createId("fixed"),
      nodeId: selectedFixedNode,
      position: { x: Number(fixedX) || 0, y: Number(fixedY) || 0 },
    });
  };

  const openAlignment = (type) => {
    setAlignmentType(type);
    setAlignmentNodes([]);
    setErrorMessage("");
  };

  const toggleAlignmentNode = (id) =>
    setAlignmentNodes((prev) =>
      prev.includes(id) ? prev.filter((n) => n !== id) : [...prev, id]
    );

  const handleAddAlignment = () => {
    if (alignmentNodes.length < 2) {
      setErrorMessage("Select at least two nodes for an alignment.");
      return;
    }
    setErrorMessage("");
    addConstraint("alignment", {
      id: createId("align"),
      type: alignmentType,
      nodeIds: alignmentNodes,
    });
    setAlignmentType(null);
    setAlignmentNodes([]);
  };

  const handleAddRelative = () => {
    if (
      !selectedRelNode1 ||
      !selectedRelNode2 ||
      selectedRelNode1 === selectedRelNode2
    ) {
      setErrorMessage("Select two different nodes.");
      return;
    }
    setErrorMessage("");
    const gap = relGap === "" ? DEFAULT_GAP : Number(relGap) || DEFAULT_GAP;
    addConstraint(
      "relative",
      relDir === "left-right"
        ? {
            id: createId("rel"),
            left: selectedRelNode1,
            right: selectedRelNode2,
            gap,
          }
        : {
            id: createId("rel"),
            top: selectedRelNode1,
            bottom: selectedRelNode2,
            gap,
          }
    );
  };

  const rows = [
    ...constraints.fixed.map((c) => ({
      kind: "fixed",
      id: c.id,
      type: "Fixed",
      nodes: nodeLabel(c.nodeId),
      info: `x: ${c.position.x}, y: ${c.position.y}`,
    })),
    ...constraints.alignment.map((c) => ({
      kind: "alignment",
      id: c.id,
      type: "Alignment",
      nodes: c.nodeIds.map(nodeLabel).join(", "),
      info: c.type === "horizontal" ? "Horizontal" : "Vertical",
    })),
    ...constraints.relative.map((c) => ({
      kind: "relative",
      id: c.id,
      type: "Relative",
      nodes: c.left
        ? `${nodeLabel(c.left)} → ${nodeLabel(c.right)}`
        : `${nodeLabel(c.top)} ↓ ${nodeLabel(c.bottom)}`,
      info: `${c.left ? "Left-right" : "Top-bottom"}, gap: ${c.gap}`,
    })),
  ];

  if (nodes.length === 0) {
    return (
      <p className="text-sm text-gray-500">
        No nodes in the graph yet. Constraints become available once the graph
        has loaded.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-6 text-gray-900">
      <Section title="Fixed position" technicalName="fixedNodeConstraint">
        <NodeSelect
          label="Node to pin"
          value={selectedFixedNode}
          onChange={setFixedNode}
          nodes={unfixedNodes}
        />
        <div className="flex items-center gap-2 text-sm text-gray-700">
          <label htmlFor="fixed-x">x</label>
          <input
            id="fixed-x"
            type="number"
            value={fixedX}
            onChange={(e) => setFixedX(e.target.value)}
            className={`${INPUT_CLASS} w-20`}
          />
          <label htmlFor="fixed-y">y</label>
          <input
            id="fixed-y"
            type="number"
            value={fixedY}
            onChange={(e) => setFixedY(e.target.value)}
            className={`${INPUT_CLASS} w-20`}
          />
        </div>
        <button
          type="button"
          onClick={handleAddFixed}
          disabled={!selectedFixedNode}
          className={ADD_BUTTON_CLASS}>
          <Plus className="size-4" />
          Pin node
        </button>
      </Section>

      <hr className="border-gray-200" />

      <Section title="Alignment" technicalName="alignmentConstraint">
        {alignmentType === null ? (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => openAlignment("vertical")}
              className={SECONDARY_BUTTON_CLASS}>
              Vertical
            </button>
            <button
              type="button"
              onClick={() => openAlignment("horizontal")}
              className={SECONDARY_BUTTON_CLASS}>
              Horizontal
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2 rounded-lg border border-gray-200 p-3">
            <span className="text-xs font-semibold text-gray-600">
              Select nodes for{" "}
              {alignmentType === "vertical"
                ? "vertical (same x)"
                : "horizontal (same y)"}{" "}
              alignment
            </span>
            <div className="flex max-h-40 flex-col gap-1 overflow-y-auto">
              {nodes.map((node) => (
                <label
                  key={node.id}
                  className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={alignmentNodes.includes(node.id)}
                    onChange={() => toggleAlignmentNode(node.id)}
                    className="accent-primary size-4"
                  />
                  {node.label}
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAlignmentType(null)}
                className={SECONDARY_BUTTON_CLASS}>
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddAlignment}
                className="!px-3 !py-1.5 !text-sm">
                Add alignment
              </button>
            </div>
          </div>
        )}
      </Section>

      <hr className="border-gray-200" />

      <Section
        title="Relative placement"
        technicalName="relativePlacementConstraint">
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
          <NodeSelect
            label="First node"
            value={selectedRelNode1}
            onChange={setRelNode1}
            nodes={nodes}
          />
          <select
            aria-label="Direction"
            value={relDir}
            onChange={(e) => setRelDir(e.target.value)}
            className={INPUT_CLASS}>
            <option value="left-right">left of</option>
            <option value="top-bottom">above</option>
          </select>
          <NodeSelect
            label="Second node"
            value={selectedRelNode2}
            onChange={setRelNode2}
            nodes={nodes}
          />
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-700">
          <label htmlFor="rel-gap">Gap</label>
          <input
            id="rel-gap"
            type="number"
            placeholder={String(DEFAULT_GAP)}
            value={relGap}
            onChange={(e) => setRelGap(e.target.value)}
            className={`${INPUT_CLASS} w-20`}
          />
          <span>px</span>
        </div>
        <button
          type="button"
          onClick={handleAddRelative}
          className={ADD_BUTTON_CLASS}>
          <Plus className="size-4" />
          Add rule
        </button>
      </Section>

      {errorMessage && (
        <p role="alert" className="text-sm text-red-600">
          {errorMessage}
        </p>
      )}

      <hr className="border-gray-200" />

      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-gray-900">
          Active constraints
        </h3>
        {rows.length === 0 ? (
          <p className="text-xs text-gray-500">No constraints added yet.</p>
        ) : (
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-gray-200 text-gray-500">
                <th className="py-1.5 pr-2 font-medium">Type</th>
                <th className="py-1.5 pr-2 font-medium">Nodes</th>
                <th className="py-1.5 pr-2 font-medium">Info</th>
                <th className="w-8 py-1.5" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-gray-100">
                  <td className="py-1.5 pr-2">{row.type}</td>
                  <td className="py-1.5 pr-2">{row.nodes}</td>
                  <td className="py-1.5 pr-2 text-gray-600">{row.info}</td>
                  <td className="py-1.5 text-right">
                    <button
                      type="button"
                      onClick={() => deleteConstraint(row.kind, row.id)}
                      aria-label={`Delete ${row.type.toLowerCase()} constraint`}
                      title="Delete"
                      className="!rounded-md !bg-transparent !p-1 !text-gray-500 hover:!bg-gray-100 hover:!text-red-600">
                      <X className="size-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
