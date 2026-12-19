import { driver } from "driver.js";
import "driver.js/dist/driver.css";
import { getDefaultStore } from "jotai";
import { messagesAtom, selectedNodeAtom } from "@/lib/atoms";
import {
  addShowMeButton,
  waitFor,
  waitForGraphToSettle,
} from "../interactiveSteps";

export const TOUR_QUESTION = "How can I navigate through the graph?";
export const TOUR_MESSAGE_NAME = "tour_message";
export const TOUR_MESSAGE_ANCHOR = '[data-tour="selection-message"]';

const store = getDefaultStore();

// Node labels used in the tour (matched case-insensitively against the graph)
const TARGET_GROUPS = "Target groups";
const GREY_LITERATURE = "Grey literature";
const DOCUMENT_TYPES = [
  "Scientific literature",
  GREY_LITERATURE,
  "Project reports",
];

const POPOVER_FADE_MS = 500;

let activeTour = null;
let anchorEl = null;
let cleanupTask = null;

const normalize = (text) => text.trim().toLowerCase();

function findNode(label) {
  return (
    [...document.querySelectorAll(".react-flow__node")].find(
      (node) => normalize(node.textContent) === normalize(label)
    ) ?? null
  );
}

/** The node that is currently selected in the graph */
function currentNode() {
  const label = store.get(selectedNodeAtom)?.data?.label;
  return label ? findNode(label) : null;
}

function removeAnchor() {
  anchorEl?.remove();
  anchorEl = null;
}

/** Invisible fixed box, so driver.js can highlight several nodes as one group */
function createAnchor(rect, padding = 0) {
  removeAnchor();
  anchorEl = document.createElement("div");
  Object.assign(anchorEl.style, {
    position: "fixed",
    left: `${rect.left - padding}px`,
    top: `${rect.top - padding}px`,
    width: `${rect.width + padding * 2}px`,
    height: `${rect.height + padding * 2}px`,
    pointerEvents: "none",
  });
  document.body.appendChild(anchorEl);
  return anchorEl;
}

function groupAnchor(labels) {
  const rects = labels
    .map((label) => findNode(label)?.getBoundingClientRect())
    .filter(Boolean);
  if (rects.length === 0) return null;

  const left = Math.min(...rects.map((r) => r.left));
  const top = Math.min(...rects.map((r) => r.top));
  const right = Math.max(...rects.map((r) => r.right));
  const bottom = Math.max(...rects.map((r) => r.bottom));
  return createAnchor(
    { left, top, width: right - left, height: bottom - top },
    12
  );
}

/** Tiny anchor in the graph pane, used for the un-highlighted final step */
function graphAnchor() {
  const rect = document.querySelector(".react-flow")?.getBoundingClientRect();
  if (!rect) return null;
  return createAnchor({
    left: rect.left + rect.width / 2,
    top: rect.top + rect.height * 0.35,
    width: 1,
    height: 1,
  });
}

function addTourMessage(name, value, supportMode = false) {
  store.set(messagesAtom, (prev) => [
    { key: (prev[0]?.key || 0) + 1, name, value, supportMode },
    ...prev,
  ]);
}

function removeTourMessages() {
  store.set(messagesAtom, (prev) =>
    // The support mode welcome message stays until support mode ends
    prev.filter((m) => m.name !== TOUR_MESSAGE_NAME || m.supportModeOnly)
  );
}

/** Lets each step's popover fade and slide in instead of popping up */
function fadeInPopover(popover) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  popover.wrapper.animate(
    [
      { opacity: 0, translate: "0 8px" },
      { opacity: 1, translate: "0 0" },
    ],
    { duration: POPOVER_FADE_MS, easing: "ease-out" }
  );
}

/** Reveals the highlight overlay + popover again; call once a step is active */
function showAfterTransition() {
  document.body.classList.remove("tour-transitioning");
}

/**
 * Stops the user from clicking graph nodes, which would move the graph away
 * from the highlight. Clicks from code (node.click()) still work.
 */
function lockGraph(locked) {
  document.body.classList.toggle("tour-graph-locked", locked);
}

/** Runs an async step action, then advances (or aborts if it failed) */
function advanceAfter(action) {
  let busy = false;
  return async (_element, _step, { driver: tour }) => {
    if (busy) return;
    busy = true;
    // Also while the graph is still moving; the next step unlocks it if needed
    lockGraph(true);
    try {
      const ok = await action();
      if (ok === false) {
        console.warn("Onboarding tour aborted: expected graph state missing");
        tour.destroy();
        return;
      }
      tour.moveNext();
    } finally {
      busy = false;
    }
  };
}

/** Stops the current task's "Show me" timer and listeners */
function endTask() {
  cleanupTask?.();
  cleanupTask = null;
}

/**
 * A step the user completes by clicking in the graph instead of pressing "Next"
 * @param {object} step driver.js step, with a popover.instruction
 * @param {object} task
 * @param {() => Element | null} task.showMeNode node the "Show me" button clicks
 * @param {(tour: object) => () => void} [task.listen] extra way to detect that
 *   the task is done; returns its unsubscribe function
 */
function interactiveStep(step, { showMeNode, listen }) {
  return {
    ...step,
    disableActiveInteraction: false,
    onHighlighted: (_element, _step, { driver: tour }) => {
      endTask();
      const stops = [addShowMeButton(tour, showMeNode), listen?.(tour)];
      cleanupTask = () => stops.forEach((stop) => stop?.());
    },
    onDeselected: endTask,
  };
}

/** Completes the current step once one of these nodes gets selected */
function advanceOnSelection(labels) {
  const wanted = labels.map(normalize);
  return (tour) =>
    store.sub(selectedNodeAtom, () => {
      const label = store.get(selectedNodeAtom)?.data?.label;
      if (label && wanted.includes(normalize(label))) tour.advance();
    });
}

/** A step the user completes by clicking the highlighted node */
function clickNodeStep(label, popover) {
  return interactiveStep(
    {
      element: () => findNode(label),
      advanceOn: "click",
      popover: {
        instruction: `Click on ${label}`,
        ...popover,
        side: "bottom",
        align: "center",
        // The user already clicked, so only wait for the graph
        onNextClick: advanceAfter(waitForGraphToSettle),
      },
    },
    { showMeNode: () => findNode(label) }
  );
}

function buildSteps() {
  return [
    clickNodeStep(TARGET_GROUPS, {
      title: "Nodes",
      description:
        "Each node in the graph represents a topic, document or category of documents.",
      instruction: `Clicking on a node expands it to show its connections. Try clicking on ${TARGET_GROUPS}!`,
    }),
    {
      element: () => groupAnchor(DOCUMENT_TYPES),
      popover: {
        title: "Connected documents",
        description:
          "There are three types of documents available that contain information about target groups.",
        side: "bottom",
        align: "center",
        onNextClick: advanceAfter(async () => {
          addTourMessage(
            TOUR_MESSAGE_NAME,
            `You've selected **${TARGET_GROUPS}**. ChatEP's answers will now be based solely on documents relevant to this topic.`
          );
          return Boolean(
            await waitFor(() => document.querySelector(TOUR_MESSAGE_ANCHOR))
          );
        }),
      },
    },
    {
      element: TOUR_MESSAGE_ANCHOR,
      popover: {
        title: "Your selection",
        description:
          "By navigating to Target groups, ChatEP's answers will be based solely on documents relevant to this topic.",
        side: "top",
        align: "center",
      },
    },
    // Any of the three nodes completes this step. advanceOn only listens to the
    // highlighted element (the invisible anchor), so watch the selection instead
    interactiveStep(
      {
        element: () => groupAnchor(DOCUMENT_TYPES),
        allowedElements: () => DOCUMENT_TYPES.map(findNode).filter(Boolean),
        popover: {
          title: "Specify the source",
          description:
            "You can further specify the source by selecting one of these nodes.",
          instruction: "Try selecting one of these three nodes",
          side: "bottom",
          align: "center",
          onNextClick: advanceAfter(waitForGraphToSettle),
        },
      },
      {
        showMeNode: () => findNode(GREY_LITERATURE),
        listen: advanceOnSelection(DOCUMENT_TYPES),
      }
    ),
    // Highlights the node the user just chose, which is the new parent node.
    // Next navigates back to Target groups, as if the user had clicked it.
    {
      element: () => currentNode(),
      popover: {
        title: "Moving between levels",
        description:
          "You can navigate to different levels of the graph by clicking on nodes, or by asking a question that expands your search.",
        side: "bottom",
        align: "center",
        onNextClick: advanceAfter(async () => {
          const parent = findNode(TARGET_GROUPS);
          if (!parent) return false;
          parent.click();
          await waitForGraphToSettle();
        }),
      },
    },
    {
      element: () => graphAnchor(),
      popover: {
        title: "Explore your sources",
        description:
          "Navigating through the graph this way allows you to explore available sources, making sure the answer you get is relevant to your specific question.",
        side: "over",
        align: "center",
        popoverClass: "tour-floating",
        doneBtnText: "Close tutorial",
      },
    },
  ];
}

/** Puts the graph back on the node the user was on before the tour */
async function restoreSelection(initialNodeId) {
  const current = store.get(selectedNodeAtom)?.id;
  if (!initialNodeId || current === initialNodeId) return;
  document
    .querySelector(`.react-flow__node[data-id="${initialNodeId}"]`)
    ?.click();
}

export function startTour(question = TOUR_QUESTION) {
  if (activeTour) return;

  const initialNodeId = store.get(selectedNodeAtom)?.id;
  // A question is only passed in when it was asked in support mode
  if (question) addTourMessage("user", question, true);

  activeTour = driver({
    steps: buildSteps(),
    // driver.js's own built-in ~400ms highlight-glide/popover-fade would run
    // *after* our hide/show handling below, adding a second, uncoordinated
    // animation on top of the real "graph settled" signal. We already
    // control exactly when a step's highlight appears, so switch it off.
    animate: false,
    showProgress: true,
    progressText: "{{current}} of {{total}}",
    showButtons: ["next", "close"],
    nextBtnText: "Next",
    doneBtnText: "Done",
    allowClose: true,
    // A near miss next to a node shouldn't end the tour; the close button and
    // Escape still do
    overlayClickBehavior: "none",
    disableActiveInteraction: true,
    stagePadding: 6,
    onPopoverRender: fadeInPopover,
    onHighlightStarted: (_element, step) => {
      showAfterTransition();
      // Only steps with a task let the user click in the graph
      lockGraph(!step.popover?.instruction);
      document.body.classList.toggle(
        "tour-no-overlay",
        step.popover?.popoverClass === "tour-floating"
      );
    },
    onDestroyed: () => {
      endTask();
      lockGraph(false);
      showAfterTransition();
      document.body.classList.remove("tour-no-overlay");
      removeAnchor();
      removeTourMessages();
      restoreSelection(initialNodeId);
      activeTour = null;
    },
  });

  activeTour.drive();
}
