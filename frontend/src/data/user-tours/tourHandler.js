import { startTour as startNavigationTour } from "./tours/navigation-tour";
import { startTour as startPromptingTour } from "./tours/prompting-tour";

// Maps the tour ids returned by POST /tours/select (backend/src/tours/selector.py)
// to the function that starts that tour on the frontend.
const TOURS = {
  "graph-navigation": startNavigationTour,
  prompting: startPromptingTour,
};

/**
 * Starts the tour picked by the backend.
 * @param {{ tour_id: string | null }} selection response of /tours/select
 * @param {string} [question] the user's help question, shown in the chat
 * @returns {boolean} whether a tour was started
 */
export function startTour(selection, question) {
  // tour_id === null is a valid answer: the backend found no matching tour
  if (selection?.tour_id === null) return false;

  const start = TOURS[selection?.tour_id];
  if (!start) {
    // Anything else is a bug (wrong argument shape or unregistered tour id)
    const message = `startTour: no frontend tour for selection ${JSON.stringify(selection)}. Expected { tour_id } with one of: ${Object.keys(TOURS).join(", ")}`;
    if (import.meta.env.DEV) throw new Error(message);
    console.error(message);
    return false;
  }
  start(question);
  return true;
}
