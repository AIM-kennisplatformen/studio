import Graph from "./Graph";
import { useState } from "react";
import LayoutMenu from "./layout/LayoutMenu";
import { DEFAULT_FCOSE_OPTIONS } from "./layout/cytoscapeLayout";
import { DEFAULT_GRAPH_STYLES, stylesToCss } from "./layout/graphStyles";

export default function GraphWindow({ data, width }) {
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
  const [styles, setStyles] = useState(DEFAULT_GRAPH_STYLES);
  const [options, setOptions] = useState(DEFAULT_FCOSE_OPTIONS);
  const [constraints, setConstraints] = useState(DEFAULT_CONSTRAINTS);
  const [layoutRun, setLayoutRun] = useState(0);

  const VERSION = 1;

  const applyLayout = () => setLayoutRun((run) => run + 1);

  return (
    <div className="graph-window relative h-full">
      <style>{stylesToCss(styles)}</style>
      <LayoutMenu
        prompt={prompt}
        setPrompt={setPrompt}
        options={options}
        setOptions={setOptions}
        styles={styles}
        setStyles={setStyles}
        constraints={constraints}
        setConstraints={setConstraints}
        onApply={applyLayout}
        version={VERSION}
      />
      <Graph
        data={data}
        width={width}
        options={options}
        constraints={constraints}
        layoutRun={layoutRun}
      />
    </div>
  );
}

const DEFAULT_CONSTRAINTS = {
  fixed: [],
  alignment: [],
  relative: [],
};
const DEFAULT_PROMPT = `You are an assistant that helps the user explore a knowledge graph.

The user is currently looking at the node {{active_node}}.
Its parent node is {{parent_node}}.
Its child nodes are: {{child_nodes}}.

Answer the question briefly and refer to nodes by their name, so the user can find them in the graph.

Question: {{question}}`;
