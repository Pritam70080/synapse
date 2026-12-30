"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport } from "ai"
import { toast } from "sonner"
import type { ChatUIMessage } from "@/modules/chat/types"

type UseChatMessagesOptions = {
  chatId: string
  model: string
  initialMessages: ChatUIMessage[]
  autoTrigger?: boolean
}

type ChatPostVariables = {
  input: RequestInfo | URL
  init?: RequestInit
}

export function useChatMessages({
  chatId,
  model,
  initialMessages,
  autoTrigger = false,
}: UseChatMessagesOptions) {
  const [shouldAutoTrigger, setShouldAutoTrigger] = useState(autoTrigger)
  const [skipUserMessage, setSkipUserMessage] = useState(autoTrigger)
  const autoTriggerConsumed = useRef(false)
  const chatMutation = useMutation({
    mutationKey: ["chat", chatId],
    mutationFn: ({ input, init }: ChatPostVariables) =>
      fetch(input, init),
  })

  const transport = useMemo(
    () =>
      new DefaultChatTransport<ChatUIMessage>({
        api: "/api/chat",
        fetch: (input, init) =>
          chatMutation.mutateAsync({ input, init }),
        prepareSendMessagesRequest: ({ messages }) => ({
          body: {
            chatId,
            messages,
            model,
            skipUserMessage,
          },
        }),
      }),
    [chatId, chatMutation, model, skipUserMessage],
  )

  const chat = useChat<ChatUIMessage>({
    id: chatId,
    messages: initialMessages,
    transport,
    throttle: 50,
    onError: () => {
      toast.error("Couldn't generate a response. Please try again.")
    },
  })
  const { regenerate, status } = chat

  useEffect(() => {
    if (!shouldAutoTrigger || status !== "ready") return
    if (autoTriggerConsumed.current) return

    autoTriggerConsumed.current = true
    void regenerate()
      .then(() => {
        const url = new URL(window.location.href)
        url.searchParams.delete("autoTrigger")
        window.history.replaceState(
          window.history.state,
          "",
          `${url.pathname}${url.search}${url.hash}`,
        )
      })
      .finally(() => {
        setSkipUserMessage(false)
        setShouldAutoTrigger(false)
      })
  }, [regenerate, shouldAutoTrigger, status])

  return chat
}
