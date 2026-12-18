"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { ArrowUp, LoaderCircle, Paperclip, Square } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useSidebar } from "@/components/ui/sidebar"
import { Textarea } from "@/components/ui/textarea"
import { ModelSelector } from "@/modules/chat/components/model-selector"
import { useCreateChat } from "@/modules/chat/hooks/use-chats"
import {
  Attachment,
  AttachmentInfo,
  AttachmentPreview,
  AttachmentRemove,
  Attachments,
  type AttachmentData,
} from "@/components/ai-elements/attachments"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import type { ChatStatus } from "ai"

type ChatMessageFormProps = {
  message: string
  onMessageChange: (message: string) => void
  chatId?: string
  initialModel?: string
  onModelChange?: (model: string) => void
  onSendMessage?: (
    message: string,
    model: string,
    attachments?: { id?: string; filename: string; size?: number }[],
  ) => Promise<void>
  onStopMessage?: () => void
  status?: ChatStatus
  onUploadDocuments?: (files: File[]) => Promise<
    { id: string; filename: string; size: number; createdAt: string; chunkCount: number }[]
  >
}

export function ChatMessageForm({
  message,
  onMessageChange,
  chatId,
  initialModel = "",
  onModelChange,
  onSendMessage,
  onStopMessage,
  status = "ready",
  onUploadDocuments,
}: ChatMessageFormProps) {
  const [selectedModel, setSelectedModel] = useState(initialModel)
  const [selectedFiles, setSelectedFiles] = useState<{ id: string; file: File }[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { isMobile, state } = useSidebar()
  const createChat = useCreateChat()
  const router = useRouter()
  const queryClient = useQueryClient()
  const left = !isMobile && state === "expanded" ? "var(--sidebar-width)" : "0px"

  const handleFileSelection = (files: FileList | null) => {
    if (!files?.length) return
    const newFiles = Array.from(files)
    if (newFiles.some((file) => !file.name.toLowerCase().endsWith(".pdf") || file.type !== "application/pdf")) {
      toast.error("Choose PDF files only.")
      return
    }
    if (newFiles.some((file) => file.size === 0 || file.size > 2 * 1024 * 1024)) {
      toast.error("Each PDF must be under 2 MiB.")
      return
    }
    if (selectedFiles.length + newFiles.length > 2) {
      toast.error("Upload up to two PDFs at a time.")
      return
    }
    setSelectedFiles((current) => [
      ...current,
      ...newFiles.map((file) => ({ id: crypto.randomUUID(), file })),
    ])
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const content = message.trim()
    if ((!content && selectedFiles.length === 0) || createChat.isPending || isUploading) return

    if (!selectedModel) {
      return
    }

    if (!chatId && selectedFiles.length > 0 && !content) {
      toast.error("Add a message to start a chat with PDFs.")
      return
    }

    if (selectedFiles.length > 0) {
      setIsUploading(true)
      let uploadedAttachments: { id?: string; filename: string; size?: number }[] =
        selectedFiles.map(({ file }) => ({
          filename: file.name,
          size: file.size,
        }))
      try {
        if (chatId) {
          if (!onUploadDocuments) {
            throw new Error("PDF uploads are unavailable in this chat.")
          }
          const documents = await onUploadDocuments(
            selectedFiles.map(({ file }) => file),
          )
          uploadedAttachments = documents.map((document) => ({
            id: document.id,
            filename: document.filename,
            size: document.size,
          }))
        } else {
          const formData = new FormData()
          formData.append("content", content)
          formData.append("model", selectedModel)
          selectedFiles.forEach(({ file }) => formData.append("files", file))
          const response = await fetch("/api/chat/documents", {
            method: "POST",
            body: formData,
          })
          if (!response.ok) {
            const body: unknown = await response.json().catch(() => null)
            const error =
              typeof body === "object" &&
              body !== null &&
              "error" in body &&
              typeof body.error === "string"
                ? body.error
                : "Couldn't create a chat with these PDFs."
            throw new Error(error)
          }
          const result: { chatId: string } = await response.json()
          onMessageChange("")
          setSelectedFiles([])
          toast.success("Your PDFs are ready. Starting the chat...")
          void queryClient.invalidateQueries({ queryKey: ["chats"] })
          router.push(`/chat/${result.chatId}?autoTrigger=true`)
          return
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "PDF upload failed.")
        return
      } finally {
        setIsUploading(false)
      }

      if (content) {
        try {
          await onSendMessage?.(content, selectedModel, uploadedAttachments)
          onMessageChange("")
          setSelectedFiles([])
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "Couldn't send message.")
        }
        return
      }

      if (chatId) {
        setSelectedFiles([])
      }
      return
    }

    if (content && chatId && onSendMessage) {
      try {
        await onSendMessage(content, selectedModel)
        onMessageChange("")
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Couldn't send message.")
      }
      return
    }

    if (!chatId && content) {
      createChat.mutate(
        { model: selectedModel, content },
        {
          onSuccess: (result) => {
            if (result.success) onMessageChange("")
          },
        },
      )
    }
  }

  const canSend =
    (message.trim().length > 0 || (chatId ? selectedFiles.length > 0 : false)) &&
    !createChat.isPending &&
    !isUploading &&
    (chatId ? status === "ready" : true)
  const isChatActive =
    chatId && (status === "submitted" || status === "streaming")

  return (
    <div
      className="pointer-events-none fixed right-0 bottom-0 z-20 max-w-full px-3 pb-4 pt-6 sm:px-8 sm:pb-8 sm:pt-10"
      style={{ left }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-t from-background via-background/90 to-transparent"
        style={{
          maskImage:
            "linear-gradient(to right, transparent, black 5%, black 95%, transparent)",
          WebkitMaskImage:
            "linear-gradient(to right, transparent, black 5%, black 95%, transparent)",
        }}
      />
      <form
        aria-label="Start a chat"
        onSubmit={handleSubmit}
        className="pointer-events-auto mx-auto max-w-3xl rounded-3xl border border-border bg-card/90 p-2 shadow-lg backdrop-blur-xl"
      >
        {selectedFiles.length > 0 ? (
          <Attachments variant="list" className="mb-2 gap-1 px-1 pt-1">
            {selectedFiles.map(({ id, file }) => {
              const data: AttachmentData = {
                id,
                type: "file",
                filename: file.name,
                mediaType: file.type,
                url: "",
              }
              return (
                <Attachment
                  key={id}
                  data={data}
                  onRemove={() =>
                    setSelectedFiles((current) =>
                      current.filter((selected) => selected.id !== id),
                    )
                  }
                  className="border-border/70 bg-background/70 px-2 py-1.5"
                >
                  <AttachmentPreview className="size-8 bg-muted/70" />
                  <AttachmentInfo className="text-xs" />
                  <AttachmentRemove
                    label={`Remove ${file.name}`}
                    className="opacity-100"
                    disabled={isUploading}
                  />
                </Attachment>
              )
            })}
          </Attachments>
        ) : null}

        <Textarea
          aria-label="Message"
          placeholder="Message Synapse..."
          rows={1}
          value={message}
          onChange={(event) => onMessageChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault()
              event.currentTarget.form?.requestSubmit()
            }
          }}
          className="chat-message-textarea min-h-9 max-h-[40vh] overflow-y-auto rounded-2xl border-0 bg-transparent px-3 py-1 text-base shadow-none focus-visible:ring-0 dark:bg-transparent"
        />

        <div className="mt-1 flex items-center justify-between gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            multiple
            className="sr-only"
            aria-label="Choose PDF files"
            onChange={(event) => {
              handleFileSelection(event.currentTarget.files)
              event.currentTarget.value = ""
            }}
          />
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Attach PDFs"
                  disabled={isUploading || (chatId ? status !== "ready" : false)}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Paperclip aria-hidden="true" />
                </Button>
              }
            />
            <TooltipContent side="top">
              Attach up to two PDFs (2 MiB each)
            </TooltipContent>
          </Tooltip>

          <ModelSelector
            value={selectedModel}
            onValueChange={(model) => {
              setSelectedModel(model)
              onModelChange?.(model)
            }}
          />

          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type={isChatActive ? "button" : "submit"}
                  size="icon"
                  disabled={isChatActive ? false : !canSend}
                  onClick={
                    isChatActive
                      ? (event) => {
                          event.preventDefault()
                          onStopMessage?.()
                        }
                      : undefined
                  }
                  aria-label={
                    createChat.isPending || isUploading
                      ? "Preparing chat"
                      : isChatActive
                        ? "Stop generating"
                      : "Send message"
                  }
                >
                  {createChat.isPending || isUploading ? (
                    <LoaderCircle
                      className="animate-spin"
                      aria-hidden="true"
                    />
                  ) : isChatActive ? (
                    <Square className="size-3.5 fill-current" aria-hidden="true" />
                  ) : (
                    <ArrowUp aria-hidden="true" />
                  )}
                </Button>
              }
            />
            <TooltipContent side="top">
              {createChat.isPending || isUploading
                ? "Preparing your PDFs..."
                : isChatActive
                  ? "Stop generating"
                : "Send message"}
            </TooltipContent>
          </Tooltip>
        </div>
      </form>
    </div>
  )
}
