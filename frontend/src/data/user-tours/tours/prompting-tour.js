// Temporary prompting tour for the proof of concept: the texts are placeholders.
import { driver } from "driver.js";
import "driver.js/dist/driver.css";
import { getDefaultStore } from "jotai";
import { messagesAtom, textAtom, tourSubmitAtom } from "@/lib/atoms";
import { MESSAGE_TYPES } from "@/lib/utils";

const TOUR_QUESTION = "How can I write a good question?";
const CHAT_INPUT_ANCHOR = '[data-tour="chat-input"]';
const PRACTICE_REPLY_ANCHOR = '[data-tour="practice-reply"]';

// The question the user improves during the tour
const EXAMPLE_QUESTION = "Tell me about energy";
const EXAMPLE_REPLY =
  "This is a practice question, so it wasn't sent. Normally, ChatEP's answer appears here, based on the sources you selected.";
const MIN_SPECIFIC_WORDS = 6;
const MIN_CONTEXT_WORDS = 3;

// Keeps Enter and the send button from reaching the backend
const IGNORE_SUBMIT = { onSubmit: () => {} };

const store = getDefaultStore();

let activeTour = null;
let stopWatchingText = null;

function addUserMessage(value) {
  store.set(messagesAtom, (prev) => [
    // A question is only passed in when it was asked in support mode
    { key: (prev[0]?.key || 0) + 1, name: "user", value, supportMode: true },
    ...prev,
  ]);
}

/** Shows the question with a fixed reply; both are removed when the tour ends */
function addPracticeMessages(question) {
  store.set(messagesAtom, (prev) => {
    const key = (prev[0]?.key || 0) + 1;
    return [
      {
        key: key + 1,
        name: MESSAGE_TYPES.SUPPORT_REPLY,
        value: EXAMPLE_REPLY,
        practice: true,
      },
      { key, name: "user", value: question, supportMode: true, practice: true },
      ...prev,
    ];
  });
}

function removePracticeMessages() {
  store.set(messagesAtom, (prev) => prev.filter((m) => !m.practice));
}

const countWords = (text) => text.split(/\s+/).filter(Boolean).length;

function endTask() {
  stopWatchingText?.();
  stopWatchingText = null;
  if (store.get(tourSubmitAtom)) store.set(tourSubmitAtom, IGNORE_SUBMIT);
}

const inputStep = (title, description, popover) => ({
  element: CHAT_INPUT_ANCHOR,
  popover: {
    title,
    description,
    side: "top",
    align: "center",
    ...popover,
  },
});

/** A step on the input that the user can type in */
const typingStep = (step) => ({
  ...step,
  disableActiveInteraction: false,
  focus: "element",
  onDeselected: endTask,
});

/**
 * "Next" unlocks once the text is good enough. The tour doesn't advance by
 * itself, because the user may still be typing.
 * @param {(text: string, initialText: string) => boolean} isDone compares the
 *   input with what it contained when the step started
 */
function writingStep(title, description, isDone) {
  return typingStep({
    ...inputStep(title, description, { disableButtons: ["next"] }),
    onHighlighted: (_element, _step, { driver: tour }) => {
      endTask();
      const initialText = store.get(textAtom);
      let unlocked = false;
      const update = () => {
        const done = isDone(store.get(textAtom).trim(), initialText.trim());
        if (done === unlocked) return;
        unlocked = done;
        tour.updatePopover({ disableButtons: done ? [] : ["next"] });
      };
      stopWatchingText = store.sub(textAtom, update);
      // The user may have typed before the step was fully shown
      update();
    },
  });
}

function sendStep() {
  return typingStep({
    ...inputStep(
      "Send it",
      "This is practice, so your question won't reach ChatEP.",
      { instruction: "Press send or Enter" }
    ),
    onHighlighted: (_element, _step, { driver: tour }) => {
      endTask();
      store.set(tourSubmitAtom, {
        onSubmit: (text) => {
          if (!text.trim()) return;
          store.set(tourSubmitAtom, IGNORE_SUBMIT);
          addPracticeMessages(text);
          store.set(textAtom, "");
          tour.advance();
        },
      });
    },
  });
}

function buildSteps() {
  return [
    {
      ...inputStep(
        "Asking questions",
        "Type your question here. The way you phrase it affects how useful the answer is. We've filled in an example to work with."
      ),
      onHighlightStarted: () => store.set(textAtom, EXAMPLE_QUESTION),
    },
    writingStep(
      "Be specific",
      `Rewrite the question in at least ${MIN_SPECIFIC_WORDS} words, for example: <i>“Which measures help households reduce energy costs?”</i>`,
      (text) =>
        text !== EXAMPLE_QUESTION && countWords(text) >= MIN_SPECIFIC_WORDS
    ),
    writingStep(
      "Give context",
      "Add who you are asking for and what you need, for example: <i>“I advise a municipality.”</i>",
      (text, initialText) =>
        countWords(text) >= countWords(initialText) + MIN_CONTEXT_WORDS
    ),
    sendStep(),
    {
      // Highlights the reply, so the popover doesn't cover it
      element: PRACTICE_REPLY_ANCHOR,
      // The reply may not be on screen yet when the previous step completes
      waitForElement: 1000,
      popover: {
        title: "Ask follow-up questions",
        description:
          "Not quite what you needed? Ask for more detail, an example or a shorter summary.",
        side: "left",
        align: "center",
      },
    },
  ];
}

export function startTour(question = TOUR_QUESTION) {
  if (activeTour) return;

  // Put back when the tour ends
  const draft = store.get(textAtom);
  if (question) addUserMessage(question);
  store.set(tourSubmitAtom, IGNORE_SUBMIT);

  activeTour = driver({
    steps: buildSteps(),
    showProgress: true,
    progressText: "{{current}} of {{total}}",
    showButtons: ["next", "close"],
    nextBtnText: "Next",
    doneBtnText: "Close tutorial",
    allowClose: true,
    // A near miss next to the input shouldn't end the tour; the close button
    // and Escape still do
    overlayClickBehavior: "none",
    disableActiveInteraction: true,
    stagePadding: 6,
    onDestroyed: () => {
      endTask();
      store.set(tourSubmitAtom, null);
      removePracticeMessages();
      store.set(textAtom, draft);
      activeTour = null;
    },
  });

  activeTour.drive();
}
