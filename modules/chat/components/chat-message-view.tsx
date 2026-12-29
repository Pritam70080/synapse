"use client"

import { useState } from "react"
import { ChatMessageForm } from "@/modules/chat/components/chat-message-form"
import { ChatWelcomeTabs } from "@/modules/chat/components/chat-welcome-tabs"

type ChatMessageViewProps = {
  userName: string | null | undefined
}

export function ChatMessageView({ userName }: ChatMessageViewProps) {
  const [message, setMessage] = useState("")

  return (
    <div className="relative h-full min-h-0 w-full min-w-0 overflow-hidden">
      <div className="absolute inset-0 overflow-y-auto">
        <div className="mx-auto w-full max-w-3xl space-y-16 px-4 pb-44 pt-4 sm:space-y-32 sm:px-8 sm:pb-52 sm:pt-8">
          <ChatWelcomeTabs
            userName={userName}
            onMessageSelect={setMessage}
          />
        </div>
      </div>
      <ChatMessageForm message={message} onMessageChange={setMessage} />
    </div>
  )
}

