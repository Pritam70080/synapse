"use client"

import { MessageSquareText } from "lucide-react"
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
} from "@/components/ai-elements/conversation"
import { Shimmer } from "@/components/ai-elements/shimmer"
import { ChatMessage } from "./chat-message"
import type { ChatUIMessage } from "@/modules/chat/types"
import type { ChatDocument } from "@/modules/chat/hooks/use-chat-documents"

type ChatMessageListProps = {
  messages: ChatUIMessage[]
  onRetry: () => void
  canRetry: boolean
  isThinking?: boolean
  isStreaming?: boolean
  documents?: ChatDocument[]
  onRemoveAttachment?: (attachment: { id?: string; filename: string }) => Promise<void>
}

export function ChatMessageList({
  messages,
  onRetry,
  canRetry,
  isThinking = false,
  isStreaming = false,
  documents = [],
  onRemoveAttachment,
}: ChatMessageListProps) {
  const lastAssistantIndex = messages.findLastIndex(
    (message) => message.role === "assistant",
  )

  return (
    <Conversation
      className="absolute inset-0 min-h-0"
      targetScrollTop={
        isStreaming
          ? (_targetScrollTop, { scrollElement }) =>
              scrollElement.scrollTop
          : undefined
      }
    >
      <ConversationContent className="mx-auto w-full min-w-0 max-w-3xl gap-6 px-3 pb-44 pt-4 sm:px-6 sm:pb-52 sm:pt-8">
        {messages.length === 0 ? (
          <ConversationEmptyState
            icon={<MessageSquareText className="size-10" />}
            title="Start a conversation"
            description="Send a message to begin chatting."
          />
        ) : (
          <>
            {messages.map((message, index) => (
              <ChatMessage
                key={message.id}
                message={message}
                documents={documents}
                onRemoveAttachment={onRemoveAttachment}
                isLastAssistantMessage={
                  message.role === "assistant" && index === lastAssistantIndex
                }
                onRetry={onRetry}
                canRetry={canRetry}
              />
            ))}
            {isThinking ? (
              <div className="w-full" aria-live="polite">
                <Shimmer className="text-sm font-medium">
                  Synapse is thinking
                </Shimmer>
              </div>
            ) : null}
          </>
        )}
      </ConversationContent>
    </Conversation>
  )
}
