import { useCallback, useEffect, useRef } from "react";
import { ReactFlow, useReactFlow } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { CustomNode } from "./nodes/CustomNode";
import { SolidEdge } from "./nodes/CustomEdge";
import { getEdgeHandles } from "./graphUtils";
import { applyDagreLayout } from "./layout/cytoscapeLayout";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import {
  nodesAtom,
  edgesAtom,
  selectedNodeAtom,
  centerNodeAtom,
  layoutNodesAtom,
  selectNodeEmitAtom,
  graphMoveEndTriggerAtom,
} from "../../lib/atoms";

function getSubgraph(data, nodeId) {
  const id = String(nodeId);
  const connectedEdges = data.edges.filter(
    (e) => String(e.source_id) === id || String(e.target_id) === id
  );
  const neighborIds = new Set(
    connectedEdges.flatMap((e) => [String(e.source_id), String(e.target_id)])
  );
  return {
    nodes: data.nodes.filter((n) => neighborIds.has(String(n.id))),
    edges: connectedEdges,
  };
}

// The backend decides the centre of the returned subgraph. When the MCP server
// takes over it sets focus_node_id instead of the frontend choosing a node.
function resolveInitialCenter(data) {
  return data.focus_node_id ?? data.selected_subnode?.id ?? 1;
}

export default function Graph({ data, width }) {
  const [nodes, setNodes] = useAtom(nodesAtom);
  const [edges, setEdges] = useAtom(edgesAtom);
  const [selectedNode, setSelectedNode] = useAtom(selectedNodeAtom);
  const [, setCenterNodeId] = useAtom(centerNodeAtom);
  const [layoutNodes, setLayoutNodes] = useAtom(layoutNodesAtom);
  const emitSelectNode = useAtomValue(selectNodeEmitAtom);
  const setGraphMoveEnd = useSetAtom(graphMoveEndTriggerAtom);
  const onMoveEnd = useCallback(
    () => setGraphMoveEnd((n) => n + 1),
    [setGraphMoveEnd]
  );

  const { getViewport, setViewport, fitView } = useReactFlow();
  const containerRef = useRef(null);
  const nodesRef = useRef([]);
  const edgesRef = useRef([]);
  const fullDataRef = useRef(null);
  const layoutNodesRef = useRef(layoutNodes);
  const selectedNodeRef = useRef(null);
  const allPositionsRef = useRef(new Map());

  useEffect(() => {
    layoutNodesRef.current = layoutNodes;
  }, [layoutNodes]);

  useEffect(() => {
    selectedNodeRef.current = selectedNode;
  }, [selectedNode]);

  /** Center a node in the viewport */
  const centerNodeInView = useCallback(
    (node) => {
      if (!containerRef.current) return;
      const { width: nodeWidth = 160, height: nodeHeight = 80 } =
        node.data || {};
      const nodeCenterX = node.position.x + nodeWidth / 2;
      const nodeCenterY = node.position.y + nodeHeight / 2;

      const viewport = getViewport();
      setViewport(
        {
          x: containerRef.current.clientWidth / 2 - nodeCenterX * viewport.zoom,
          y:
            containerRef.current.clientHeight / 2 - nodeCenterY * viewport.zoom,
          zoom: viewport.zoom,
        },
        { duration: 500, easing: (t) => t * (2 - t) }
      );
    },
    [getViewport, setViewport]
  );

  const prepareGraphData = useCallback(
    (graphData, centerId = 1, forceCenter = false) => {
      if (!graphData?.nodes || !graphData?.edges) return;

      const previousPositions = allPositionsRef.current;
      const nodeMap = new Map();

      // Create nodes
      const newNodes = graphData.nodes.map((node) => {
        const isCenter = node.id === centerId;
        const reactFlowNode = {
          id: String(node.id),
          type: "custom",
          position: previousPositions.get(String(node.id)) || { x: 0, y: 0 },
          data: {
            label: node.title,
            isFocused: isCenter,
          },
        };
        nodeMap.set(reactFlowNode.id, reactFlowNode);
        return reactFlowNode;
      });

      // Create edges
      const newEdges = graphData.edges
        .map((edge) => {
          const sourceNode = nodeMap.get(String(edge.source_id));
          const targetNode = nodeMap.get(String(edge.target_id));
          if (!sourceNode || !targetNode) return null;

          const { sourceHandle, targetHandle } = getEdgeHandles(
            sourceNode.position.x,
            sourceNode.position.y,
            targetNode.position.x,
            targetNode.position.y
          );

          return {
            id: String(edge.id),
            source: String(edge.source_id),
            target: String(edge.target_id),
            label: edge.labelToTarget,
            type: "solid",
            sourceHandle,
            targetHandle,
            labelStyle: { fill: "#666", fontSize: 10 },
            labelBgStyle: { fill: "white", fillOpacity: 0.8 },
          };
        })
        .filter(Boolean);

      const fixedNodes = newNodes.filter((n) => previousPositions.has(n.id));

      // Apply dagre layout to new nodes, keeping fixed nodes in place
      const layoutPositions = applyDagreLayout(newNodes, newEdges, {
        quality: "proof",
        nodeSeparation: 200,
        idealEdgeLength: 300,
        nodeRepulsion: 50000,
        maxIterations: 2000,
        animationDuration: 1000,
        gravity: 0.05,
        numIter: 5000,
        tile: true,
        tilingPaddingVertical: 20,
        tilingPaddingHorizontal: 20,
        incremental: true,
        nodeDimensionsIncludeLabels: true,
        fixedNodeConstraint: fixedNodes.map((n) => ({
          nodeId: n.id,
          position: n.position,
        })),
      });

      // Merge positions: keep old positions, use layout positions for new nodes
      const mergedNodes = newNodes.map((n) => ({
        ...n,
        position:
          previousPositions.get(n.id) || layoutPositions[n.id] || n.position,
      }));

      // Persist positions for all seen nodes across subgraph changes
      mergedNodes.forEach((n) => allPositionsRef.current.set(n.id, n.position));

      setLayoutNodes(mergedNodes);
      nodesRef.current = mergedNodes;
      edgesRef.current = newEdges;
      setNodes(mergedNodes);
      setEdges(newEdges);

      // Center the initial node on first load, or the server-selected focus
      if (forceCenter || !selectedNodeRef.current) {
        const nodeToCenter = mergedNodes.find((n) => n.id === String(centerId));
        if (nodeToCenter && containerRef.current) {
          centerNodeInView(nodeToCenter);
          setSelectedNode(nodeToCenter);
        }
      }
    },
    [centerNodeInView, setEdges, setLayoutNodes, setNodes, setSelectedNode]
  );

  // On first load show the seed neighbourhood; on refetch just update fullDataRef
  useEffect(() => {
    if (!data) return;

    fullDataRef.current = data;
    if (data.focus_node_id != null) {
      // The backend already chose this subgraph; render all of it and do not
      // filter again to one hop, or depth would have no visible effect.
      prepareGraphData(
        { nodes: data.nodes, edges: data.edges },
        Number(data.focus_node_id),
        true
      );
      return;
    }
    const currentCenterId = selectedNodeRef.current
      ? selectedNodeRef.current.id
      : resolveInitialCenter(data);
    prepareGraphData(
      getSubgraph(data, currentCenterId),
      Number(currentCenterId)
    );
  }, [data, prepareGraphData]);

  const onNodeClick = useCallback(
    (_, node) => {
      setCenterNodeId(Number(node.id));
      setSelectedNode(node);
      centerNodeInView(node);
      emitSelectNode?.(Number(node.id));
      if (fullDataRef.current) {
        prepareGraphData(
          getSubgraph(fullDataRef.current, node.id),
          Number(node.id)
        );
      }
    },
    [
      setCenterNodeId,
      setSelectedNode,
      centerNodeInView,
      emitSelectNode,
      prepareGraphData,
    ]
  );

  /** Fit view on container resize */
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const ro = new ResizeObserver(() =>
      fitView({ padding: 0.1, duration: 150 })
    );
    ro.observe(container);
    return () => ro.disconnect();
  }, [fitView]);

  return (
    <div ref={containerRef} style={{ height: "100vh", width: `${width}vw` }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={{ custom: CustomNode }}
        edgeTypes={{ solid: SolidEdge }}
        onNodeClick={onNodeClick}
        onMoveEnd={onMoveEnd}
        selectNodesOnDrag={false}
        fitView
        attributionPosition="bottom-left"
        proOptions={{ hideAttribution: true }}
      />
    </div>
  );
}
