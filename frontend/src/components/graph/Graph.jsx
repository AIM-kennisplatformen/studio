import { useCallback, useEffect, useRef } from "react";
import { ReactFlow, useReactFlow } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { CustomNode } from "./nodes/CustomNode";
import { SolidEdge } from "./nodes/CustomEdge";
import { getEdgeHandles } from "./graphUtils";
import { applyFcoseLayout } from "./layout/cytoscapeLayout";
import { useAtom, useAtomValue } from "jotai";
import {
  nodesAtom,
  edgesAtom,
  selectedNodeAtom,
  centerNodeAtom,
  layoutNodesAtom,
  selectNodeEmitAtom,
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

function getNodeType(nodeId, centerId, edges) {
  const connects = (sourceId, targetId) =>
    edges.some(
      (e) =>
        String(e.source_id) === sourceId && String(e.target_id) === targetId
    );
  if (connects(nodeId, centerId)) return "parent";
  if (connects(centerId, nodeId)) return "child";
  return undefined;
}

function buildConstraintOptions(constraints, activeNodeIds) {
  const isActive = (id) => activeNodeIds.has(String(id));

  const fixed = constraints.fixed
    .filter((c) => isActive(c.nodeId))
    .map((c) => ({ nodeId: String(c.nodeId), position: c.position }));

  const alignment = constraints.alignment.reduce(
    (acc, c) => {
      const ids = c.nodeIds.map(String).filter(isActive);
      if (ids.length >= 2) acc[c.type].push(ids);
      return acc;
    },
    { horizontal: [], vertical: [] }
  );

  const relative = constraints.relative
    .filter((c) =>
      c.left
        ? isActive(c.left) && isActive(c.right)
        : isActive(c.top) && isActive(c.bottom)
    )
    .map((c) =>
      c.left
        ? { left: String(c.left), right: String(c.right), gap: c.gap }
        : { top: String(c.top), bottom: String(c.bottom), gap: c.gap }
    );

  const alignmentConstraint = Object.fromEntries(
    Object.entries(alignment).filter(([, groups]) => groups.length > 0)
  );

  return {
    fixed,
    alignmentConstraint:
      Object.keys(alignmentConstraint).length > 0
        ? alignmentConstraint
        : undefined,
    relativePlacementConstraint: relative.length > 0 ? relative : undefined,
  };
}

export default function Graph({
  data,
  width,
  options,
  constraints,
  layoutRun,
}) {
  const [nodes, setNodes] = useAtom(nodesAtom);
  const [edges, setEdges] = useAtom(edgesAtom);
  const [selectedNode, setSelectedNode] = useAtom(selectedNodeAtom);
  const [, setCenterNodeId] = useAtom(centerNodeAtom);
  const [layoutNodes, setLayoutNodes] = useAtom(layoutNodesAtom);
  const emitSelectNode = useAtomValue(selectNodeEmitAtom);

  const { getViewport, setViewport, fitView } = useReactFlow();
  const containerRef = useRef(null);
  const nodesRef = useRef([]);
  const edgesRef = useRef([]);
  const fullDataRef = useRef(null);
  const layoutNodesRef = useRef(layoutNodes);
  const selectedNodeRef = useRef(null);
  const allPositionsRef = useRef(new Map());
  const appliedLayoutRef = useRef(null);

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
    (graphData, centerId = 1) => {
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
            nodeType: isCenter
              ? undefined
              : getNodeType(String(node.id), String(centerId), graphData.edges),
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
            data: { pathType: options.edgeStyle },
            sourceHandle,
            targetHandle,
            labelStyle: { fill: "#666", fontSize: 10 },
            labelBgStyle: { fill: "white", fillOpacity: 0.8 },
          };
        })
        .filter(Boolean);

      const { fixed, alignmentConstraint, relativePlacementConstraint } =
        buildConstraintOptions(constraints, new Set(newNodes.map((n) => n.id)));
      const userFixedIds = new Set(fixed.map((c) => c.nodeId));
      const previouslyPlaced = newNodes
        .filter((n) => previousPositions.has(n.id) && !userFixedIds.has(n.id))
        .map((n) => ({ nodeId: n.id, position: n.position }));

      // Apply fcose layout to new nodes, keeping fixed nodes in place
      const layoutPositions = applyFcoseLayout(newNodes, newEdges, {
        ...options,
        fixedNodeConstraint: [...fixed, ...previouslyPlaced],
        alignmentConstraint,
        relativePlacementConstraint,
      });

      const mergedNodes = newNodes.map((n) => ({
        ...n,
        position:
          layoutPositions[n.id] || previousPositions.get(n.id) || n.position,
      }));

      // Persist positions for all seen nodes across subgraph changes
      mergedNodes.forEach((n) => allPositionsRef.current.set(n.id, n.position));

      setLayoutNodes(mergedNodes);
      nodesRef.current = mergedNodes;
      edgesRef.current = newEdges;
      setNodes(mergedNodes);
      setEdges(newEdges);

      // Center node 1 on first load only
      if (!selectedNodeRef.current) {
        const nodeToCenter = mergedNodes.find((n) => n.id === "1");
        if (nodeToCenter && containerRef.current) {
          centerNodeInView(nodeToCenter);
          setSelectedNode(nodeToCenter);
        }
      }
    },
    [
      centerNodeInView,
      setEdges,
      setLayoutNodes,
      setNodes,
      setSelectedNode,
      options,
      constraints,
    ]
  );

  // On first load show node 1's neighbourhood; on refetch just update fullDataRef
  useEffect(() => {
    if (!data) return;
    const isFirstLoad = fullDataRef.current === null;
    fullDataRef.current = data;
    if (isFirstLoad) prepareGraphData(getSubgraph(data, 1));
  }, [data, prepareGraphData]);

  useEffect(() => {
    const applied = appliedLayoutRef.current;
    appliedLayoutRef.current = { prepareGraphData, layoutRun };
    if (
      applied === null ||
      (applied.prepareGraphData === prepareGraphData &&
        applied.layoutRun === layoutRun)
    )
      return;
    if (!fullDataRef.current) return;
    const centerId = Number(selectedNodeRef.current?.id ?? 1);
    allPositionsRef.current = new Map();
    prepareGraphData(getSubgraph(fullDataRef.current, centerId), centerId);
    const centerNode = nodesRef.current.find((n) => n.id === String(centerId));
    if (centerNode) centerNodeInView(centerNode);
  }, [prepareGraphData, layoutRun, centerNodeInView]);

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
        selectNodesOnDrag={false}
        fitView
        attributionPosition="bottom-left"
        proOptions={{ hideAttribution: true }}
      />
    </div>
  );
}
