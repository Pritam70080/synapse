import { prisma } from "@/lib/db"
import { getCurrentUser } from "@/modules/authentication/actions"
import { NextRequest } from "next/server"

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ chatId: string }> },
) {
  const user = await getCurrentUser()
  if (!user) {
    return Response.json({ error: "User not authenticated." }, { status: 401 })
  }

  const { chatId } = await params
  const chat = await prisma.chat.findFirst({
    where: { id: chatId, userId: user.id },
    select: {
      documents: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          filename: true,
          size: true,
          createdAt: true,
          _count: { select: { chunks: true } },
        },
      },
    },
  })
  if (!chat) {
    return Response.json({ error: "Chat not found." }, { status: 404 })
  }

  return Response.json({
    documents: chat.documents.map((document) => ({
      id: document.id,
      filename: document.filename,
      size: document.size,
      createdAt: document.createdAt.toISOString(),
      chunkCount: document._count.chunks,
    })),
  })
}
