import { useEffect } from "react";
import {
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "@/components/shadcn-io/ai/prompt-input";
import { useAtom, useAtomValue, useSetAtom } from "jotai";

import { useChatWebSocket } from "../../../data/chatWebsocket";
import {
  BACKEND_BASE_URL,
  newSession,
  setActiveChatSession,
} from "../../../data/api";
import {
  supportModeAtom,
  messagesAtom,
  previousTourIdAtom,
  textAtom,
  textStatusAtom,
  tourSubmitAtom,
} from "../../../lib/atoms.js";
import { startTour } from "@/data/user-tours/tourHandler";
import {
  addMessage,
  MESSAGE_TYPES,
  RESPONSE_STATUS,
  TOUR_IDS,
} from "@/lib/utils";
import { BotMessageSquare, CircleQuestionMark } from "lucide-react";
import Toggle from "@/components/Toggle";

export default function ChatInput({
  // setShowFeedback,
  shouldLog,
  initialText,
  setPendingMessage,
  sessionReady,
  isNewSessionRef,
  setCurrentChat,
  currentChat,
  onTitleUpdate,
}) {
  const [text, setText] = useAtom(textAtom);
  const [status, setStatus] = useAtom(textStatusAtom);
  const setMessages = useSetAtom(messagesAtom);
  const setPreviousTourId = useSetAtom(previousTourIdAtom);
  const tourSubmit = useAtomValue(tourSubmitAtom);
  const [isSupportModeActive, setIsSupportModeActive] =
    useAtom(supportModeAtom);

  const { send } = useChatWebSocket(setStatus, onTitleUpdate);

  const sendMessage = async (message) => {
    if (!sessionReady || status !== "ready") return;

    shouldLog.current = true;

    setMessages((prev) => [
      { key: (prev[0]?.key || 0) + 1, value: message, name: "user" },
      ...prev,
    ]);

    setStatus(RESPONSE_STATUS.THINKING);

    let activeSession = currentChat;
    if (activeSession === null) {
      try {
        isNewSessionRef.current = true;
        activeSession = await newSession();
        await setActiveChatSession(activeSession.session_id);
        setCurrentChat(activeSession);
      } catch (err) {
        console.error("Error creating new chat session:", err);
        setMessages((prev) => [
          {
            key: (prev[0]?.key || 0) + 1,
            value: "Something went wrong. Please try again.",
            name: "ai",
          },
          ...prev,
        ]);
      }
    }

    send(message);
    setPendingMessage?.(null);
    setText("");
    // setShowFeedback(true);
  };

  useEffect(() => {
    if (!initialText) return;

    sendMessage(initialText);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialText, sessionReady, status]);

  // Returns null when the request fails
  async function chooseTour(question) {
    try {
      const response = await fetch(`${BACKEND_BASE_URL}/tours/select`, {
        method: "POST",
        credentials: "include", // send the session cookie
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      if (!response.ok) {
        console.error("Tour selection failed:", response.status);
        return null;
      }
      return await response.json(); // { tour_id, probability, distribution, coverage }
    } catch (err) {
      console.error("Tour selection failed:", err);
      return null;
    }
  }

  const toggleSupportMode = (active) => {
    // Support mode stays as it was while a tour uses the input
    if (tourSubmit) return;
    setIsSupportModeActive(active);
    if (!active) return;

    addMessage({
      message:
        "Support mode provides you with step-by-step guidance on how to make the most of ChatEP. Choose a tour based on common tasks and features, or ask a question below.",
      supportModeOnly: true,
      // TODO: replace with the real FAQ tours
      options: [
        {
          label: "Navigation",
          action: () => startTour({ tour_id: TOUR_IDS.NAVIGATION }, null),
        },
        {
          label: "Prompting",
          action: () => startTour({ tour_id: TOUR_IDS.PROMPTING }, null),
        },
        { label: "Sources", action: () => {} },
      ],
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // A tour is using the input: nothing goes to the backend
    if (tourSubmit) {
      tourSubmit.onSubmit(text);
      return;
    }
    if (!text || status !== RESPONSE_STATUS.READY) return;

    if (isSupportModeActive) {
      setStatus(RESPONSE_STATUS.THINKING);
      const selection = await chooseTour(text);
      setStatus(RESPONSE_STATUS.READY);

      // The request failed: keep the text so the user can try again
      if (!selection) {
        addMessage({
          message: "Something went wrong. Please try again.",
          type: MESSAGE_TYPES.SUPPORT_REPLY,
        });
        return;
      }

      // Clear the input first: the prompting tour saves what is in it as the
      // user's draft, and fills in its own example
      if (selection.tour_id !== null) setText("");

      if (startTour(selection, text)) {
        setPreviousTourId(selection.tour_id);
        addMessage({
          message: `You started the ${selection.tour_id} tour`,
          type: MESSAGE_TYPES.REPLAY_TOUR,
          action: () => startTour(selection, null),
        });
      } else if (selection.tour_id === null) {
        // No tour matches: still show the question, followed by a reply
        setMessages((prev) => [
          {
            key: (prev[0]?.key || 0) + 1,
            name: "user",
            value: text,
            supportMode: true,
          },
          ...prev,
        ]);
        addMessage({
          message: "I couldn't find a tour for that.",
          type: MESSAGE_TYPES.SUPPORT_REPLY,
        });
        setText("");
      }
      return;
    } else {
      sendMessage(text);
    }
  };

  return (
    <div className="w-full p-4" data-tour="chat-input">
      <PromptInput onSubmit={handleSubmit} className="flex flex-col divide-y-0">
        <PromptInputTextarea
          onChange={(e) => setText(e.target.value)}
          value={text}
          placeholder="Type your message..."
        />
        {/* .support-mode turns the switch and send button blue, see index.css */}
        <PromptInputToolbar
          className={`chat-theme px-2 pb-2 ${isSupportModeActive ? "support-mode" : ""}`}>
          <Toggle
            checked={isSupportModeActive}
            onChange={toggleSupportMode}
            onContent={<CircleQuestionMark className="size-4" />}
            offContent={<BotMessageSquare className="size-4" />}
          />
          <PromptInputSubmit
            disabled={!text || status !== RESPONSE_STATUS.READY}
            status={
              status === RESPONSE_STATUS.THINKING
                ? RESPONSE_STATUS.SUBMITTED
                : status
            }
            className="bg-primary! hover:bg-primary-dark! text-white!"
          />
        </PromptInputToolbar>
      </PromptInput>
    </div>
  );
}
