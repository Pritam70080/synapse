"use client"

import { useMemo, useState } from "react"
import { useChatMessages } from "@/modules/chat/hooks/use-chat-messages"
import { ChatMessageList } from "@/modules/chat/components/message/chat-message-list"
import { ChatMessageForm } from "@/modules/chat/components/chat-message-form"
import { useChatDocuments } from "@/modules/chat/hooks/use-chat-documents"
import type {
  ChatAttachment,
  ChatCitationSource,
  ChatMessageMetadata,
  ChatUIMessage,
} from "@/modules/chat/types"

export type StoredChatMessage = {
  id: string
  messageRole: "USER" | "ASSISTANT" | "SYSTEM"
  content: string
  createdAt: string
}

type ChatConversationViewProps = {
  chatId: string
  model: string
  messages: StoredChatMessage[]
  autoTrigger: boolean
}

function parseCitationSources(value: unknown): ChatCitationSource[] | undefined {
  if (!Array.isArray(value)) return undefined

  const sources = value.filter(
    (source): source is ChatCitationSource =>
      typeof source === "object" &&
      source !== null &&
      "id" in source &&
      typeof source.id === "number" &&
      Number.isInteger(source.id) &&
      "filename" in source &&
      typeof source.filename === "string" &&
      "pageNumber" in source &&
      typeof source.pageNumber === "number" &&
      Number.isInteger(source.pageNumber) &&
      "excerpt" in source &&
      typeof source.excerpt === "string",
  )

  return sources.length === value.length ? sources : undefined
}

function parseAttachments(value: unknown): ChatAttachment[] | undefined {
  if (!Array.isArray(value)) return undefined

  const attachments = value.filter(
    (attachment): attachment is ChatAttachment =>
      typeof attachment === "object" &&
      attachment !== null &&
      "filename" in attachment &&
      typeof attachment.filename === "string" &&
      (!("id" in attachment) || typeof attachment.id === "string") &&
      (!("size" in attachment) || typeof attachment.size === "number"),
  )

  return attachments.length === value.length ? attachments : undefined
}

function storedMessageToUIMessage(message: StoredChatMessage): ChatUIMessage {
  try {
    const parsed: unknown = JSON.parse(message.content)
    const parts =
      Array.isArray(parsed)
        ? parsed
        : typeof parsed === "object" &&
            parsed !== null &&
            "parts" in parsed &&
            Array.isArray(parsed.parts)
          ? parsed.parts
          : undefined
    if (parts) {
      const textParts = parts.filter(
        (part): part is { type: "text"; text: string } =>
          typeof part === "object" &&
          part !== null &&
          "type" in part &&
          part.type === "text" &&
          "text" in part &&
          typeof part.text === "string",
      )
      if (textParts.length > 0) {
        const metadataValue =
          typeof parsed === "object" &&
          parsed !== null &&
          "metadata" in parsed
            ? parsed.metadata
            : undefined
        const sources =
          typeof metadataValue === "object" &&
          metadataValue !== null &&
          "sources" in metadataValue
            ? parseCitationSources(metadataValue.sources)
            : undefined
        const attachments =
          typeof metadataValue === "object" &&
          metadataValue !== null &&
          "attachments" in metadataValue
            ? parseAttachments(metadataValue.attachments)
            : undefined
        const metadata: ChatMessageMetadata | undefined =
          sources || attachments
            ? {
                ...(sources ? { sources } : {}),
                ...(attachments ? { attachments } : {}),
              }
            : undefined

        return {
          id: message.id,
          role: message.messageRole.toLowerCase() as ChatUIMessage["role"],
          parts: textParts,
          ...(metadata ? { metadata } : {}),
        }
      }
    }
  } catch {
  }

  return {
    id: message.id,
    role: message.messageRole.toLowerCase() as ChatUIMessage["role"],
    parts: [{ type: "text", text: message.content }],
  }
}

export function ChatConversationView({
  chatId,
  model: initialModel,
  messages,
  autoTrigger,
}: ChatConversationViewProps) {
  const [message, setMessage] = useState("")
  const [selectedModel, setSelectedModel] = useState(initialModel)
  const initialMessages = useMemo(
    () => messages.map(storedMessageToUIMessage),
    [messages],
  )

  const chat = useChatMessages({
    chatId,
    model: selectedModel,
    initialMessages,
    autoTrigger,
  })
  const documents = useChatDocuments(chatId)

  const sendMessage = async (
    text: string,
    _model: string,
    attachments?: { id?: string; filename: string; size?: number }[],
  ) => {
    await chat.sendMessage({
      text,
      ...(attachments?.length
        ? { metadata: { attachments } }
        : {}),
    })
  }

  const removeAttachment = async (attachment: { id?: string; filename: string }) => {
    const documentId =
      attachment.id ??
      documents.documents.find(
        (document) => document.filename === attachment.filename,
      )?.id
    if (!documentId) return

    await documents.removeDocument(documentId)
    chat.setMessages((current) =>
      current.map((currentMessage) => {
        if (currentMessage.role !== "user" || !currentMessage.metadata?.attachments) {
          return currentMessage
        }
        const attachments = currentMessage.metadata.attachments.filter(
          (currentAttachment) => currentAttachment.filename !== attachment.filename,
        )
        return {
          ...currentMessage,
          metadata: {
            ...currentMessage.metadata,
            attachments: attachments.length > 0 ? attachments : undefined,
          },
        }
      }),
    )
  }

  return (
    <div className="relative h-full max-h-full min-h-0 w-full min-w-0 flex-1 overflow-hidden">
      <ChatMessageList
        messages={chat.messages}
        documents={documents.documents}
        onRemoveAttachment={removeAttachment}
        onRetry={() => void chat.regenerate()}
        canRetry={chat.status === "ready" || chat.status === "error"}
        isStreaming={
          chat.status === "submitted" || chat.status === "streaming"
        }
        isThinking={
          chat.status === "submitted" ||
          (chat.status === "streaming" &&
            !chat.messages.some(
              (message) =>
                message.role === "assistant" &&
                message.parts.some(
                  (part) => part.type === "text" && part.text.length > 0,
                ),
            ))
        }
      />
      <ChatMessageForm
        chatId={chatId}
        initialModel={selectedModel}
        message={message}
        onMessageChange={setMessage}
        onModelChange={setSelectedModel}
        onSendMessage={sendMessage}
        onStopMessage={chat.stop}
        status={chat.status}
        onUploadDocuments={documents.uploadDocuments}
      />
    </div>
  )
}
