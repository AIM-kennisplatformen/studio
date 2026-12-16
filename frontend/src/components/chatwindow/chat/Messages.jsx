import { useRef, useEffect } from "react";

import {
  Conversation,
  ConversationContent,
} from "@/components/shadcn-io/ai/conversation";
import { useAtomValue, useSetAtom } from "jotai";
import {
  Reasoning,
  ReasoningTrigger,
} from "@/components/shadcn-io/ai/reasoning";

import { logEvent } from "../../../data/api";
import {
  supportModeAtom,
  lastDoneMessageKeyAtom,
  messagesAtom,
  revertTitleEmitAtom,
  selectedNodeAtom,
  textStatusAtom,
} from "@/lib/atoms";
import SystemMessage from "./message/SystemMessage";
import UserMessage from "./message/UserMessage";
import AiMessage from "./message/AiMessage";
import { MESSAGE_TYPES, RESPONSE_STATUS } from "@/lib/utils";

export default function Messages({
  feedbackText,
  // showFeedback,
  setFeedbackText,
  // setShowFeedback,
  shouldLog,
  showSystemMessages,
}) {
  const messages = useAtomValue(messagesAtom);
  const isSupportModeActive = useAtomValue(supportModeAtom);
  const setMessages = useSetAtom(messagesAtom);
  const status = useAtomValue(textStatusAtom);
  const lastDoneKey = useAtomValue(lastDoneMessageKeyAtom);
  const selectedNode = useAtomValue(selectedNodeAtom);
  const emitRevertTitle = useAtomValue(revertTitleEmitAtom);
  const prevStatusRef = useRef(null);

  const handleUndoTitle = async (key, sessionId, previousName) => {
    await emitRevertTitle?.(sessionId, previousName);
    setMessages((prev) =>
      prev.map((m) => (m.key === key ? { ...m, reverted: true } : m))
    );
  };

  // Log response_generated event
  useEffect(() => {
    const prevStatus = prevStatusRef.current;
    prevStatusRef.current = status;

    if (
      status !== RESPONSE_STATUS.READY ||
      ![RESPONSE_STATUS.THINKING, RESPONSE_STATUS.STREAMING].includes(
        prevStatus
      )
    )
      return;
    if (!lastDoneKey) return;
    if (!shouldLog.current) return;
    shouldLog.current = false;

    const chronological = [...messages].reverse();
    const botIndex = chronological.findIndex(({ key }) => key === lastDoneKey);
    const question = botIndex > 0 ? chronological[botIndex - 1]?.value : null;

    logEvent("response_generated", {
      messageKey: lastDoneKey,
      question,
      selectedNodeId: selectedNode?.id ?? null,
      selectedNodeLabel: selectedNode?.data?.label ?? null,
      timestamp: new Date().toISOString(),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, lastDoneKey, messages]);

  // messagesAtom is newest first, the chat shows oldest first
  const reversedMessages = [...messages].reverse();
  const lastDoneIndex = reversedMessages.findIndex(
    ({ key }) => key === lastDoneKey
  );
  const lastDoneMessage = reversedMessages.find(
    ({ key }) => key === lastDoneKey
  );
  const questionForFeedback =
    lastDoneIndex !== -1 && lastDoneIndex + 1 < reversedMessages.length
      ? reversedMessages[lastDoneIndex + 1]?.value
      : null;

  return (
    <Conversation className="h-full">
      <ConversationContent className="flex min-h-full flex-col gap-4 p-4">
        <div className="flex-1" />
        {reversedMessages
          .filter(({ name }) =>
            showSystemMessages ? true : name !== MESSAGE_TYPES.SYSTEM_PROMPT
          )
          .map(
            ({
              key,
              value,
              name,
              previousName,
              sessionId,
              reverted,
              action,
              options,
              supportMode,
              practice,
              supportModeOnly,
            }) => {
              switch (name) {
                case MESSAGE_TYPES.SYSTEM_PROMPT:
                  return <SystemMessage key={key} value={value} />;
                case MESSAGE_TYPES.AI:
                  return (
                    <AiMessage
                      key={key}
                      index={key}
                      value={value}
                      lastDoneKey={lastDoneKey}
                      status={status}
                      lastDoneMessage={lastDoneMessage}
                      questionForFeedback={questionForFeedback}
                      // setShowFeedback={setShowFeedback}
                      setFeedbackText={setFeedbackText}
                      feedbackText={feedbackText}
                      // showFeedback={showFeedback}
                    />
                  );
                case MESSAGE_TYPES.TOUR:
                  return (
                    <div
                      className="support-mode flex flex-row"
                      key={key}
                      // Not the support mode FAQ, which has the same type
                      data-tour={
                        supportModeOnly ? undefined : "selection-message"
                      }>
                      <SystemMessage value={value} options={options} />
                    </div>
                  );
                case MESSAGE_TYPES.REPLAY_TOUR:
                  return (
                    <div className="support-mode flex flex-row" key={key}>
                      <SystemMessage
                        type={"replayTourMessage"}
                        value={value}
                        onButtonClick={action}
                      />
                    </div>
                  );
                case MESSAGE_TYPES.SUPPORT_REPLY:
                  return (
                    <div
                      className="support-mode flex flex-row"
                      key={key}
                      // The prompting tour highlights its example reply
                      data-tour={practice ? "practice-reply" : undefined}>
                      <SystemMessage value={value} />
                    </div>
                  );
                case MESSAGE_TYPES.SESSION_TITLE:
                  return (
                    <SystemMessage
                      key={key}
                      value={value}
                      reverted={reverted}
                      previousName={previousName}
                      onButtonClick={
                        previousName && !reverted
                          ? () => handleUndoTitle(key, sessionId, previousName)
                          : undefined
                      }
                      type={"adaptiveTitleMessage"}
                    />
                  );
              }

              return (
                // Questions asked in support mode stay blue
                <div
                  key={key}
                  className={supportMode ? "support-mode" : undefined}>
                  <UserMessage value={value} />
                </div>
              );
            }
          )}
        {status === RESPONSE_STATUS.THINKING && (
          <div className={isSupportModeActive ? "support-mode" : ""}>
            <Reasoning isStreaming={status === RESPONSE_STATUS.THINKING}>
              <ReasoningTrigger className="text-primary! cursor-text! bg-transparent!">
                🧠 Thinking...
              </ReasoningTrigger>
            </Reasoning>
          </div>
        )}
      </ConversationContent>
    </Conversation>
  );
}
