"use client"

import { useEffect } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

export type ChatDocument = {
  id: string
  filename: string
  size: number
  createdAt: string
  chunkCount: number
}

async function readError(response: Response, fallback: string) {
  const body: unknown = await response.json().catch(() => null)
  if (
    typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "string"
  ) {
    return body.error
  }
  return fallback
}

export function useChatDocuments(chatId: string) {
  const queryClient = useQueryClient()
  const queryKey = ["chat-documents", chatId]

  const documentsQuery = useQuery({
    queryKey,
    queryFn: async () => {
      const response = await fetch(`/api/chat/${chatId}/documents`)
      if (!response.ok) {
        throw new Error(await readError(response, "Couldn't load attached PDFs."))
      }
      const body: { documents: ChatDocument[] } = await response.json()
      return body.documents
    },
  })

  useEffect(() => {
    if (documentsQuery.error instanceof Error) {
      toast.error(documentsQuery.error.message)
    }
  }, [documentsQuery.error])

  const uploadMutation = useMutation({
    mutationFn: async (files: File[]) => {
      const formData = new FormData()
      formData.append("chatId", chatId)
      for (const file of files) formData.append("files", file)
      const response = await fetch(`/api/chat/documents`, {
        method: "POST",
        body: formData,
      })
      if (!response.ok) {
        throw new Error(await readError(response, "Couldn't index these PDFs."))
      }
      const body: { documents: ChatDocument[] } = await response.json()
      return body.documents
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey })
      toast.success("PDFs are ready to use in this chat.")
    },
  })

  const removeMutation = useMutation({
    mutationFn: async (documentId: string) => {
      const response = await fetch(
        `/api/chat/${chatId}/documents/${documentId}`,
        { method: "DELETE" },
      )
      if (!response.ok) {
        throw new Error(await readError(response, "Couldn't remove this PDF."))
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey })
      toast.success("PDF removed from this chat.")
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  return {
    documents: documentsQuery.data ?? [],
    uploadDocuments: uploadMutation.mutateAsync,
    removeDocument: removeMutation.mutateAsync,
  }
}
