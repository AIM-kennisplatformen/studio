import { useState } from "react";
import { Check, Copy, RotateCcw } from "lucide-react";
import { DEFAULT_FCOSE_OPTIONS } from "../cytoscapeLayout";

const FIELDS = [
  {
    key: "quality",
    label: "Quality",
    type: "select",
    choices: [
      { value: "draft", label: "Draft" },
      { value: "default", label: "Default" },
      { value: "proof", label: "Proof" },
    ],
  },
  { key: "deterministic", label: "Deterministic layout", type: "checkbox" },
  { key: "nodeSeparation", label: "Node separation", type: "number" },
  { key: "idealEdgeLength", label: "Ideal edge length", type: "number" },
  { key: "nodeRepulsion", label: "Node repulsion", type: "number" },
  { key: "gravity", label: "Gravity", type: "number", step: "any" },
  { key: "gravityRange", label: "Gravity range", type: "number", step: "any" },
  { key: "numIter", label: "Number of iterations", type: "number" },
  {
    key: "nodeDimensionsIncludeLabels",
    label: "Include labels in dimensions",
    type: "checkbox",
  },
  { key: "tile", label: "Tile disconnected", type: "checkbox" },
  {
    key: "initialEnergyOnIncremental",
    label: "Initial energy on incremental",
    type: "number",
    step: "any",
  },
  {
    key: "edgeElasticity",
    label: "Edge elasticity",
    type: "number",
    step: "any",
  },
  {
    key: "edgeStyle",
    label: "Edge style",
    type: "select",
    choices: [
      { value: "straight", label: "Straight" },
      { value: "step", label: "Step" },
      { value: "smoothstep", label: "Smooth step" },
      { value: "bezier", label: "Bezier" },
    ],
  },
];

const INPUT_CLASS =
  "focus:border-primary h-8 w-full rounded-md border border-gray-200 bg-white px-2 text-sm text-gray-900 outline-none";

const SECONDARY_BUTTON_CLASS =
  "flex items-center gap-1.5 !border-gray-200 !bg-white !px-3 !py-1.5 !text-sm !text-gray-700 hover:!bg-gray-50";

function toOptions(draft) {
  return Object.fromEntries(
    FIELDS.map(({ key, type }) => {
      if (type !== "number") return [key, draft[key]];
      const value = Number(draft[key]);
      return [
        key,
        draft[key] === "" || Number.isNaN(value)
          ? DEFAULT_FCOSE_OPTIONS[key]
          : value,
      ];
    })
  );
}

export default function OptionsMenu({ options, setOptions }) {
  const [draft, setDraft] = useState(options);
  const [copied, setCopied] = useState(false);

  const updateDraft = (key, value) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextOptions = toOptions(draft);
    setDraft(nextOptions);
    setOptions(nextOptions);
  };

  const handleReset = () => {
    setDraft(DEFAULT_FCOSE_OPTIONS);
    setOptions(DEFAULT_FCOSE_OPTIONS);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(options, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (err) {
      console.error("Failed to copy options", err);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-gray-900">
      <div className="grid grid-cols-[1fr_7rem] items-center gap-x-4 gap-y-2 text-sm">
        {FIELDS.map((field) => {
          const id = `fcose-${field.key}`;
          return (
            <div key={field.key} className="contents">
              <label htmlFor={id} className="text-gray-700">
                {field.label}
              </label>
              {field.type === "checkbox" && (
                <input
                  id={id}
                  type="checkbox"
                  checked={Boolean(draft[field.key])}
                  onChange={(e) => updateDraft(field.key, e.target.checked)}
                  className="accent-primary size-4 justify-self-start"
                />
              )}
              {field.type === "select" && (
                <select
                  id={id}
                  value={draft[field.key]}
                  onChange={(e) => updateDraft(field.key, e.target.value)}
                  className={INPUT_CLASS}>
                  {field.choices.map((choice) => (
                    <option key={choice.value} value={choice.value}>
                      {choice.label}
                    </option>
                  ))}
                </select>
              )}
              {field.type === "number" && (
                <input
                  id={id}
                  type="number"
                  step={field.step}
                  value={draft[field.key] ?? ""}
                  onChange={(e) => updateDraft(field.key, e.target.value)}
                  className={INPUT_CLASS}
                />
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={handleCopy}
          className={SECONDARY_BUTTON_CLASS}>
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          {copied ? "Copied" : "Copy"}
        </button>
        <button
          type="button"
          onClick={handleReset}
          className={SECONDARY_BUTTON_CLASS}>
          <RotateCcw className="size-4" />
          Reset to default
        </button>
        <button type="submit" className="!px-4 !py-1.5 !text-sm">
          Apply
        </button>
      </div>
    </form>
  );
}
