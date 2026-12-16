import { getDefaultStore } from "jotai";
import { graphMoveEndTriggerAtom } from "@/lib/atoms";

// Safety cap while waiting for the graph's real "settled" signal (moveend),
// in case it never fires for some reason
const GRAPH_SETTLE_TIMEOUT_MS = 1500;

// How long a user gets to try a task before the "Show me" button appears
const SHOW_ME_DELAY_MS = 10000;

const store = getDefaultStore();

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function waitFor(getter, timeout = 3000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const value = getter();
    if (value) return value;
    await sleep(50);
  }
  return null;
}

/**
 * Waits for the graph's real moveend signal (not a guessed delay), hiding the
 * highlight overlay + popover so they don't render mid-animation. The caller
 * reveals them again once the next step is active.
 * Call it right after the click that moves the graph.
 */
export async function waitForGraphToSettle() {
  const before = store.get(graphMoveEndTriggerAtom);
  document.body.classList.add("tour-transitioning");
  await waitFor(
    () => store.get(graphMoveEndTriggerAtom) !== before,
    GRAPH_SETTLE_TIMEOUT_MS
  );
}

/**
 * Adds a "Show me" button to the popover after a while, for users who get
 * stuck. It clicks the node, so it follows the same route as a real click. It
 * is also the keyboard route, because graph nodes only respond to clicks.
 *
 * @param {import("driver.js").Driver} tour
 * @param {() => Element | null} getNode the node to click
 * @returns {() => void} cancels the button if it hasn't appeared yet
 */
export function addShowMeButton(tour, getNode) {
  const timer = setTimeout(() => {
    const popover = tour.getState("popover");
    if (!popover) return;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "driver-popover-footer-btn";
    button.textContent = "Show me";
    button.addEventListener("click", () => getNode()?.click());
    popover.footerButtons.prepend(button);
  }, SHOW_ME_DELAY_MS);

  return () => clearTimeout(timer);
}
