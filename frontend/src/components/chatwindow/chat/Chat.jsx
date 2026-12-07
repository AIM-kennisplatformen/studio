"use client";

import { useState, useRef, useEffect } from "react";
import { useAtom, useSetAtom } from "jotai";
import {
  initialMessages,
  messagesAtom,
  textAtom,
  textStatusAtom,
  lastDoneMessageKeyAtom,
  selectedNodeAtom,
  helpModeAtom,
  helpModeMessagesAtom,
} from "../../../lib/atoms";
import { getChatSessionDetails, setActiveChatSession } from "../../../data/api";
import Messages from "./Messages";
import InputArea from "./ChatInput";
import { CircleQuestionMark, RotateCw } from "lucide-react";
import { addMessage, TOUR_IDS } from "@/lib/utils";
import { startTour } from "@/data/user-tours/tourHandler";

function mapRestoredMessages(sessionMessages) {
  const restoredMessages = sessionMessages.map((message, index) => ({
    key: index + 1,
    value: message.content,
    name: message.role,
  }));

  return restoredMessages.length > 0
    ? restoredMessages.reverse()
    : [...initialMessages];
}

export default function Chat({
  currentChat,
  setCurrentChat,
  pendingMessage,
  setPendingMessage,
  onTitleUpdate,
}) {
  const [feedbackText, setFeedbackText] = useState("");
  // const [showFeedback, setShowFeedback] = useState(true);
  const [sessionReady, setSessionReady] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const shouldLog = useRef(false);
  const isNewSessionRef = useRef(false);
  const setMessages = useSetAtom(messagesAtom);
  const setText = useSetAtom(textAtom);
  const setStatus = useSetAtom(textStatusAtom);
  const setLastDoneMessageKey = useSetAtom(lastDoneMessageKeyAtom);
  const [selectedNode] = useAtom(selectedNodeAtom);
  const focusNodeLabel = selectedNode?.data
    ? selectedNode?.data.label
    : "No nodes available";
  const [isHelpModeActive, setIsHelpModeActive] = useAtom(helpModeAtom);

  useEffect(() => {
    let isCurrent = true;

    async function restoreChat() {
      if (isNewSessionRef.current) {
        isNewSessionRef.current = false;
        return;
      }
      setIsLoading(true);

      setText("");
      setStatus("ready");
      setLastDoneMessageKey(null);
      setFeedbackText("");
      // setShowFeedback(true);
      setSessionReady(false);
      shouldLog.current = false;

      const sessionId = currentChat?.session_id;
      if (!sessionId) {
        setMessages([...initialMessages]);
        setIsLoading(false);
        if (isCurrent) setSessionReady(true);
        return;
      }

      setMessages([]);

      try {
        await setActiveChatSession(sessionId);
        const details = await getChatSessionDetails(sessionId);
        if (!isCurrent) return;

        setMessages(
          details?.messages ? mapRestoredMessages(details.messages) : []
        );
        setSessionReady(true);
      } catch (err) {
        console.error("Error restoring chat session:", err);
      } finally {
        setIsLoading(false);
      }
    }

    restoreChat();

    return () => {
      isCurrent = false;
    };
  }, [
    currentChat?.session_id,
    setLastDoneMessageKey,
    setMessages,
    setStatus,
    setText,
  ]);

  return (
    <div className="relative z-10 flex h-full flex-col bg-white">
      <div className="min-h-0 flex-1 overflow-hidden">
        {isLoading ? (
          <div className="flex h-full flex-col items-center justify-center text-gray-500">
            <RotateCw className="size-6 animate-spin" />
            <p className="mt-2 text-sm">Loading chat session...</p>
          </div>
        ) : (
          <Messages
            feedbackText={feedbackText}
            // showFeedback={showFeedback}
            setFeedbackText={setFeedbackText}
            // setShowFeedback={setShowFeedback}
            shouldLog={shouldLog}
            showSystemMessages={false} //TODO: controlled by settings menu
          />
        )}
      </div>
      <div className="shrink-0 border-t border-gray-200 bg-white">
        <div className="text-primary flex items-center justify-between truncate px-5 pt-2 text-xs hover:cursor-default">
          <p className="italic">Focus: {focusNodeLabel}</p>
          <button
            className={`border-primary! flex flex-row gap-2 p-3! transition-colors duration-300 ${
              isHelpModeActive
                ? "bg-primary! hover:bg-primary-dark! text-white!"
                : "text-primary! hover:text-primary-dark! bg-white! hover:bg-gray-200!"
            }`}
            aria-pressed={isHelpModeActive}
            onClick={() => {
              setIsHelpModeActive(!isHelpModeActive);
              if (!isHelpModeActive) {
                addMessage({
                  message:
                    "Welcome to the help mode, ask your questions in the chat to learn about our platform or start a tour from our frequently asked questions:",
                  targetAtom: helpModeMessagesAtom,
                  // TODO: replace with the real FAQ tours
                  options: [
                    {
                      label: "Start tour about naviagtion",
                      action: () => {
                        startTour({ tour_id: TOUR_IDS.NAVIGATION }, null);
                      },
                    },
                    {
                      label: "Start tour about prompting",
                      action: () => {
                        startTour({ tour_id: TOUR_IDS.PROMPTING }, null);
                      },
                    },
                    { label: "Start tour about y", action: () => {} },
                  ],
                });
              }
            }}>
            <CircleQuestionMark className="size-4" />
            <p>{isHelpModeActive ? "Exit help mode" : "How it works"}</p>
          </button>
        </div>
        <InputArea
          // setShowFeedback={setShowFeedback}
          shouldLog={shouldLog}
          initialText={pendingMessage}
          setPendingMessage={setPendingMessage}
          sessionReady={sessionReady}
          isNewSessionRef={isNewSessionRef}
          setCurrentChat={setCurrentChat}
          currentChat={currentChat}
          onTitleUpdate={onTitleUpdate}
        />
      </div>
    </div>
  );
}
