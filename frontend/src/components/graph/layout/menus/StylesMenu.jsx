import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { DEFAULT_GRAPH_STYLES, NODE_STYLE_TYPES } from "../graphStyles";

const EDITOR_CLASS =
  "focus:border-primary w-full resize-y rounded-lg border border-gray-800 bg-gray-900 p-3 font-mono text-xs leading-relaxed text-gray-100 outline-none";

const RESET_BUTTON_CLASS =
  "flex items-center gap-1 !rounded-md !bg-transparent !px-2 !py-1 !text-xs !text-gray-500 hover:!bg-gray-100 hover:!text-gray-900";

export default function StylesMenu({ styles, setStyles }) {
  const [selectedType, setSelectedType] = useState(NODE_STYLE_TYPES[0].id);
  const current = NODE_STYLE_TYPES.find((type) => type.id === selectedType);

  const setNodeCss = (id, css) =>
    setStyles((prev) => ({ ...prev, nodes: { ...prev.nodes, [id]: css } }));

  const setEdgeCss = (css) => setStyles((prev) => ({ ...prev, edge: css }));

  return (
    <div className="flex flex-col gap-6 text-gray-900">
      <section className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold">Node type</h3>
        <div className="flex flex-wrap gap-1.5">
          {NODE_STYLE_TYPES.map((type) => {
            const isSelected = type.id === selectedType;
            return (
              <button
                key={type.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedType(type.id)}
                className={`!rounded-full !px-3 !py-1 !text-xs ${
                  isSelected
                    ? ""
                    : "!border-gray-200 !bg-white !text-gray-700 hover:!bg-gray-50"
                }`}>
                {type.label}
              </button>
            );
          })}
        </div>
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="node-css-editor"
            className="text-xs font-semibold text-gray-600">
            CSS for{" "}
            <span className="text-primary font-mono">{current.selector}</span>
          </label>
          <button
            type="button"
            onClick={() =>
              setNodeCss(current.id, DEFAULT_GRAPH_STYLES.nodes[current.id])
            }
            className={RESET_BUTTON_CLASS}>
            <RotateCcw className="size-3.5" />
            Reset
          </button>
        </div>
        <textarea
          id="node-css-editor"
          value={styles.nodes[current.id] ?? ""}
          onChange={(e) => setNodeCss(current.id, e.target.value)}
          spellCheck={false}
          rows={12}
          className={EDITOR_CLASS}
        />
      </section>

      <hr className="border-gray-200" />

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">
            <label htmlFor="edge-css-editor">Edge style</label>
          </h3>
          <button
            type="button"
            onClick={() => setEdgeCss(DEFAULT_GRAPH_STYLES.edge)}
            className={RESET_BUTTON_CLASS}>
            <RotateCcw className="size-3.5" />
            Reset
          </button>
        </div>
        <p className="text-xs text-gray-500">
          Edges use the <span className="font-mono">.custom-solid-edge</span>{" "}
          class inside <span className="font-mono">.react-flow__edge</span>.
        </p>
        <textarea
          id="edge-css-editor"
          value={styles.edge}
          onChange={(e) => setEdgeCss(e.target.value)}
          spellCheck={false}
          rows={16}
          className={EDITOR_CLASS}
        />
      </section>
    </div>
  );
}
