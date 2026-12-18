"use client"

import { CopyIcon, FileText, RefreshCcwIcon, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Message,
  MessageAction,
  MessageActions,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message"
import {
  Sources,
  SourcesContent,
  SourcesTrigger,
} from "@/components/ai-elements/sources"
import {
  getCitedSources,
  replaceSourceCitations,
} from "@/modules/chat/citations"
import type { ChatCitationSource, ChatUIMessage } from "@/modules/chat/types"
import type { ChatDocument } from "@/modules/chat/hooks/use-chat-documents"

type ChatMessageProps = {
  message: ChatUIMessage
  isLastAssistantMessage: boolean
  onRetry: () => void
  canRetry: boolean
  documents?: ChatDocument[]
  onRemoveAttachment?: (attachment: { id?: string; filename: string }) => Promise<void>
}

export function ChatMessage({
  message,
  isLastAssistantMessage,
  onRetry,
  canRetry,
  documents = [],
  onRemoveAttachment,
}: ChatMessageProps) {
  const text = message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("")
  const citedSources = getCitedSources(text, message.metadata?.sources ?? [])
  const displayText = message.metadata?.sources?.length
    ? replaceSourceCitations(text, message.metadata.sources)
    : text
  const copyText = message.metadata?.sources?.length
    ? replaceSourceCitations(text, message.metadata.sources).replace(/`([^`]+)`/g, "$1")
    : text
  const attachments = message.metadata?.attachments ?? []

  return (
    <div className="w-full">
      <Message
        from={message.role}
        className={
          message.role === "assistant"
            ? "max-w-full"
            : "max-w-[92%] sm:max-w-[85%]"
        }
      >
        <MessageContent className="max-w-full min-w-0 break-words">
          {message.role === "user" && attachments.length > 0 ? (
            <div className="mb-2 flex flex-wrap gap-2">
              {attachments.map((attachment) => {
                const document = documents.find(
                  (item) =>
                    (attachment.id ? item.id === attachment.id : false) ||
                    item.filename === attachment.filename,
                )
                return (
                  <div
                    key={attachment.filename}
                    className="flex max-w-full items-center gap-2 rounded-lg border border-border/70 bg-background/60 px-2.5 py-1.5"
                    title={attachment.filename}
                  >
                    <FileText
                      aria-hidden="true"
                      className="size-3.5 shrink-0 text-primary"
                    />
                    <span className="max-w-52 truncate text-xs font-medium">
                      {attachment.filename}
                    </span>
                    {onRemoveAttachment && (document || attachment.id) ? (
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="ghost"
                        className="-mr-1 text-muted-foreground hover:text-destructive"
                        aria-label={`Delete ${attachment.filename}`}
                        onClick={() =>
                          void onRemoveAttachment({
                            id: attachment.id ?? document?.id,
                            filename: attachment.filename,
                          })
                        }
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    ) : null}
                  </div>
                )
              })}
            </div>
          ) : null}
          {displayText ? (
            <MessageResponse
              isAnimating={false}
              components={
                message.role === "assistant"
                  ? {
                      inlineCode: ({ children }) => (
                        <code className="mx-0.5 inline-flex items-center rounded-md border border-primary/20 bg-primary/10 px-1.5 py-0.5 align-baseline text-[0.78em] font-semibold text-primary whitespace-nowrap">
                          {children}
                        </code>
                      ),
                    }
                  : undefined
              }
            >
              {displayText}
            </MessageResponse>
          ) : null}
        </MessageContent>
      </Message>

      {citedSources.length > 0 ? (
        <Sources className="mt-3 ml-3">
          <SourcesTrigger
            count={citedSources.length}
            className="rounded-full border border-border/70 bg-muted/40 px-3 py-1.5 text-muted-foreground transition-colors hover:border-border hover:bg-muted/70 hover:text-foreground"
          />
          <SourcesContent className="w-full max-w-xl">
            {citedSources.map((source: ChatCitationSource) => (
              <div
                key={source.id}
                className="rounded-xl border border-border/70 bg-card p-3 shadow-xs"
              >
                <div className="flex items-center gap-2 text-sm font-medium">
                  <FileText
                    aria-hidden="true"
                    className="size-4 shrink-0 text-primary"
                  />
                  <span className="min-w-0 flex-1 truncate">
                    {source.filename}
                  </span>
                  <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
                    Page {source.pageNumber}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  {source.excerpt}
                </p>
              </div>
            ))}
          </SourcesContent>
        </Sources>
      ) : null}

      {message.role === "assistant" && isLastAssistantMessage && text ? (
        <MessageActions className="mt-1">
          <MessageAction
            tooltip="Retry"
            label="Retry"
            onClick={onRetry}
            disabled={!canRetry}
          >
            <RefreshCcwIcon />
          </MessageAction>
          <MessageAction
            tooltip="Copy"
            label="Copy"
            onClick={() => void navigator.clipboard.writeText(copyText)}
          >
            <CopyIcon />
          </MessageAction>
        </MessageActions>
      ) : null}
    </div>
  )
}
