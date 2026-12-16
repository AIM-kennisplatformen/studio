import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { getDefaultStore } from "jotai";
import { messagesAtom } from "./atoms";

export const MESSAGE_TYPES = Object.freeze({
  AI: "ai",
  SYSTEM_PROMPT: "system_prompt",
  TOUR: "tour_message",
  SESSION_TITLE: "session_title_updated",
  REPLAY_TOUR: "replay_tour",
  // Support mode answer that is not part of a tour. Not TOUR, because the
  // navigation tour removes all TOUR messages when it ends.
  SUPPORT_REPLY: "support_reply",
});

export const TOUR_IDS = Object.freeze({
  NAVIGATION: "graph-navigation",
  PROMPTING: "prompting",
  NONE: "none",
});

export const RESPONSE_STATUS = Object.freeze({
  THINKING: "thinking",
  READY: "ready",
  SUBMITTED: "submitted",
  STREAMING: "streaming",
});

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * Only adds the message to the in-memory messages list.
 *
 * @param {object} params
 * @param {string} params.message - Text shown in the message.
 * @param {string} [params.type] - One of MESSAGE_TYPES.
 * @param {Function} [params.action] - Click handler of the message itself (e.g. replay tour).
 * @param {boolean} [params.supportModeOnly] - The message is removed when support mode ends.
 * @param {{label: string, action: Function}[]} [params.options] - Clickable options shown
 *   under the message, e.g.
 *   [{ label: "Start tour about x", action: () => startTourA() }]
 */
export function addMessage({
  message,
  type = MESSAGE_TYPES.TOUR,
  action,
  supportModeOnly = false,
  options,
}) {
  if (!Object.values(MESSAGE_TYPES).includes(type)) {
    console.warn(`addMessage: unknown message type "${type}"`);
    return;
  }

  getDefaultStore().set(messagesAtom, (prev) => [
    {
      key: (prev[0]?.key || 0) + 1,
      name: type,
      value: message,
      action,
      options,
      supportModeOnly,
    },
    ...prev,
  ]);
}
