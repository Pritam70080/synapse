CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE "chat_document" (
    "id" TEXT NOT NULL,
    "chatId" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chat_document_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "chat_document_chunk" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "chunkIndex" INTEGER NOT NULL,
    "pageNumber" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "embedding" vector(1536) NOT NULL,

    CONSTRAINT "chat_document_chunk_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "chat_document_chatId_createdAt_idx" ON "chat_document"("chatId", "createdAt");
CREATE UNIQUE INDEX "chat_document_chunk_documentId_chunkIndex_key" ON "chat_document_chunk"("documentId", "chunkIndex");

ALTER TABLE "chat_document"
ADD CONSTRAINT "chat_document_chatId_fkey"
FOREIGN KEY ("chatId") REFERENCES "chat"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "chat_document_chunk"
ADD CONSTRAINT "chat_document_chunk_documentId_fkey"
FOREIGN KEY ("documentId") REFERENCES "chat_document"("id") ON DELETE CASCADE ON UPDATE CASCADE;
