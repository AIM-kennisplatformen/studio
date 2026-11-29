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

// Only adds the message to the in-memory messages list
export function addMessage(value, name = MESSAGE_TYPES.TOUR, action) {
  if (!Object.values(MESSAGE_TYPES).includes(name)) {
    console.warn(`addMessage: unknown message type "${name}"`);
    return;
  }

  getDefaultStore().set(messagesAtom, (prev) => [
    { key: (prev[0]?.key || 0) + 1, name, value, action },
    ...prev,
  ]);
}
