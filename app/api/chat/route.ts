import { convertToModelMessages, streamText } from "ai";
import { CHAT_SYSTEM_PROMPT } from "@/lib/prompts";
import { prisma } from "@/lib/db";
import { MessageRole } from "../../../lib/generated/prisma/enums";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { NextRequest } from "next/server";
import { getCurrentUser } from "@/modules/authentication/actions";
import { retrieveChatContext } from "@/modules/chat/server/documents";
import type { ChatUIMessage } from "@/modules/chat/types";


const openRouter = createOpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY!,
});

function extractAssistantMessageAsJSON(message: ChatUIMessage) {
  return JSON.stringify({
    parts: message.parts,
    ...(message.metadata ? { metadata: message.metadata } : {}),
  });
}

function extractUserMessageAsJSON(message: ChatUIMessage) {
  return JSON.stringify({
    parts: message.parts,
    ...(message.metadata ? { metadata: message.metadata } : {}),
  });
}

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    if (
      typeof body !== "object" ||
      body === null ||
      !("chatId" in body) ||
      typeof body.chatId !== "string" ||
      !("messages" in body) ||
      !Array.isArray(body.messages)
    ) {
      return Response.json({ error: "Invalid chat request." }, { status: 400 });
    }

    const chatId = body.chatId;
    const newMessages = body.messages as ChatUIMessage[];
    const model =
      "model" in body && typeof body.model === "string"
        ? body.model
        : "";
    const skipUserMessage =
      "skipUserMessage" in body && body.skipUserMessage === true;

    const user = await getCurrentUser();
    if (!user) {
      return Response.json({ error: "User not authenticated." }, { status: 401 });
    }

    const chat = await prisma.chat.findFirst({
      where: { id: chatId, userId: user.id },
    });
    if (!chat) {
      return Response.json({ error: "Chat not found." }, { status: 404 });
    }

    const selectedModel = model || chat.model;
    if (!selectedModel) {
      return Response.json({ error: "A model is required." }, { status: 400 });
    }

    const allUIMessages = newMessages;
    const modelMessages = await convertToModelMessages(allUIMessages);
    const latestUserMessage = [...allUIMessages]
      .reverse()
      .find((message) => message.role === "user");
    const query = latestUserMessage?.parts
      .filter((part) => part.type === "text")
      .map((part) => part.text)
      .join("\n")
      .trim();
    const retrievedContext = query
      ? await retrieveChatContext(chatId, query)
      : { context: "", sources: [] };

    const result = streamText({
      model: openRouter.chat(selectedModel),
      messages: modelMessages,
      system: retrievedContext.context
        ? `${CHAT_SYSTEM_PROMPT}\n\n${retrievedContext.context}`
        : CHAT_SYSTEM_PROMPT,
    });

    return result.toUIMessageStreamResponse<ChatUIMessage>({
      sendReasoning: true,
      originalMessages: allUIMessages,
      messageMetadata: ({ part }) =>
        part.type === "start" && retrievedContext.sources.length > 0
          ? { sources: retrievedContext.sources }
          : undefined,
      onFinish: async ({ responseMessage }) => {
        try {
          const messagesToSave = [];

          if (!skipUserMessage) {
            const latestUserMessage = newMessages[newMessages.length - 1];

            if (latestUserMessage?.role === "user") {
              const userPartsJSON = extractUserMessageAsJSON(latestUserMessage);


              messagesToSave.push({
                chatId,
                content: userPartsJSON,
                messageRole: MessageRole.USER,
                model: selectedModel,
                messageType: "NORMAL" as const,
              });
            }
          }

          // Save assistant response
          if (responseMessage?.parts && responseMessage.parts.length > 0) {
            const assistantPartsJSON =
              extractAssistantMessageAsJSON(responseMessage);
       

            messagesToSave.push({
              chatId,
              content: assistantPartsJSON,
              messageRole: MessageRole.ASSISTANT,
              model: selectedModel,
              messageType: "NORMAL" as const,
            });
          }

          if (messagesToSave.length > 0) {
            await prisma.message.createMany({
              data: messagesToSave,
            });
           
          }
        } catch (error) {
          console.error("❌ Error saving messages:", error);
        }
      },
    });
  } catch (error: unknown) {
    console.error("❌ API Route Error:", error);
    const message =
      error instanceof Error ? error.message : "Internal server error";
    return new Response(
      JSON.stringify({ 
        error: message,
        details: error instanceof Error ? error.message : String(error)
      }),
      { 
        status: 500, 
        headers: { "Content-Type": "application/json" } 
      }
    );
  }
}