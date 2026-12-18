import { NextRequest } from "next/server"
import { MessageRole, MessageType } from "@/lib/generated/prisma/enums"
import { prisma } from "@/lib/db"
import { getCurrentUser } from "@/modules/authentication/actions"
import {
  documentUploadSchema,
  EmbeddingProviderError,
  indexPdfFiles,
  PdfInputError,
  persistIndexedPdfs,
} from "@/modules/chat/server/documents"

export async function POST(request: NextRequest) {
  const user = await getCurrentUser()
  if (!user) {
    return Response.json({ error: "User not authenticated." }, { status: 401 })
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return Response.json({ error: "Upload a valid multipart form." }, { status: 400 })
  }

  const metadata = documentUploadSchema.safeParse({
    chatId: formData.get("chatId") || undefined,
    model: formData.get("model") || undefined,
    content: formData.get("content") || undefined,
  })
  if (!metadata.success) {
    return Response.json({ error: metadata.error.issues[0]?.message }, { status: 400 })
  }

  const { chatId, model, content } = metadata.data
  if (chatId) {
    const chat = await prisma.chat.findFirst({
      where: { id: chatId, userId: user.id },
      select: { id: true },
    })
    if (!chat) {
      return Response.json({ error: "Chat not found." }, { status: 404 })
    }
  }

  try {
    const indexedPdfs = await indexPdfFiles(formData.getAll("files"))

    if (chatId) {
      const documents = await prisma.$transaction((transaction) =>
        persistIndexedPdfs(transaction, chatId, indexedPdfs),
      )
      return Response.json({ success: true, documents })
    }

    if (!model || !content) {
      return Response.json(
        { error: "A question and model are required to start a chat with PDFs." },
        { status: 400 },
      )
    }

    const chat = await prisma.$transaction(async (transaction) => {
      const newChat = await transaction.chat.create({
        data: {
          userId: user.id,
          title: content.length > 20 ? `${content.substring(0, 20)}...` : content,
          model,
        },
        select: { id: true },
      })
      const documents = await persistIndexedPdfs(transaction, newChat.id, indexedPdfs)
      await transaction.message.create({
        data: {
          chatId: newChat.id,
          content: JSON.stringify({
            parts: [{ type: "text", text: content }],
            metadata: {
              attachments: documents.map((document) => ({
                id: document.id,
                filename: document.filename,
                size: document.size,
              })),
            },
          }),
          messageRole: MessageRole.USER,
          messageType: MessageType.NORMAL,
          model,
        },
      })
      return newChat
    })

    return Response.json({ success: true, chatId: chat.id }, { status: 201 })
  } catch (error) {
    console.error("Error during PDF upload and indexing:", error)
    if (error instanceof PdfInputError) {
      return Response.json({ error: error.message }, { status: 422 })
    }
    if (error instanceof EmbeddingProviderError) {
      return Response.json({ error: error.message }, { status: 502 })
    }
    console.error("PDF upload and indexing failed:", error)
    return Response.json({ error: "PDF processing failed. Please try again." }, { status: 500 })
  }
}
