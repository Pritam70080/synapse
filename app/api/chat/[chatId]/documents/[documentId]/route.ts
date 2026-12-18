import { prisma } from "@/lib/db"
import { getCurrentUser } from "@/modules/authentication/actions"
import { NextRequest } from "next/server"

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ chatId: string; documentId: string }> },
) {
  const user = await getCurrentUser()
  if (!user) {
    return Response.json({ error: "User not authenticated." }, { status: 401 })
  }

  const { chatId, documentId } = await params
  const chat = await prisma.chat.findFirst({
    where: { id: chatId, userId: user.id },
    select: {
      id: true,
      documents: {
        where: { id: documentId },
        select: { filename: true },
        take: 1,
      },
    },
  })
  if (!chat) {
    return Response.json({ error: "Chat not found." }, { status: 404 })
  }

  const document = chat.documents[0]
  if (!document) {
    return Response.json({ error: "Document not found." }, { status: 404 })
  }

  const result = await prisma.chatDocument.deleteMany({
    where: { id: documentId, chatId },
  })
  if (result.count === 0) {
    return Response.json({ error: "Document not found." }, { status: 404 })
  }

  const messages = await prisma.message.findMany({
    where: { chatId, messageRole: "USER" },
    select: { id: true, content: true },
  })

  const updates = messages.flatMap((message) => {
    try {
      const parsed: unknown = JSON.parse(message.content)
      if (
        typeof parsed !== "object" ||
        parsed === null ||
        !("metadata" in parsed) ||
        typeof parsed.metadata !== "object" ||
        parsed.metadata === null ||
        !("attachments" in parsed.metadata) ||
        !Array.isArray(parsed.metadata.attachments)
      ) {
        return []
      }

      const attachments = parsed.metadata.attachments.filter(
        (attachment: unknown) =>
          typeof attachment !== "object" ||
          attachment === null ||
          !("filename" in attachment) ||
          typeof attachment.filename !== "string" ||
          attachment.filename !== document.filename,
      )
      if (attachments.length === parsed.metadata.attachments.length) return []

      const nextMetadata = { ...parsed.metadata }
      if (attachments.length > 0) {
        nextMetadata.attachments = attachments
      } else {
        delete nextMetadata.attachments
      }

      return [
        prisma.message.update({
          where: { id: message.id },
          data: {
            content: JSON.stringify({
              ...parsed,
              metadata: nextMetadata,
            }),
          },
        }),
      ]
    } catch {
      return []
    }
  })

  if (updates.length > 0) {
    await prisma.$transaction(updates)
  }

  return Response.json({ success: true })
}
