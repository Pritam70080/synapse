export type PdfPage = { pageNumber: number; text: string }
export type TextChunk = { pageNumber: number; content: string }

const CHUNK_WORDS = 700
const OVERLAP_WORDS = 105

export function splitIntoChunks(pages: PdfPage[]): TextChunk[] {
  const chunks: TextChunk[] = []
  let currentWords: string[] = []
  let currentPage = 1

  const saveChunk = () => {
    if (currentWords.length === 0) return
    chunks.push({ pageNumber: currentPage, content: currentWords.join(" ") })
    currentWords = currentWords.slice(-OVERLAP_WORDS)
  }

  for (const page of pages) {
    const paragraphs = page.text
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.replace(/\s+/g, " ").trim())
      .filter(Boolean)

    for (const paragraph of paragraphs) {
      const words = paragraph.split(" ")

      if (words.length > CHUNK_WORDS) {
        saveChunk()
        currentWords = []
        for (let start = 0; start < words.length; start += CHUNK_WORDS - OVERLAP_WORDS) {
          chunks.push({
            pageNumber: page.pageNumber,
            content: words.slice(start, start + CHUNK_WORDS).join(" "),
          })
        }
        currentWords = []
        continue
      }

      if (currentWords.length > 0 && currentWords.length + words.length > CHUNK_WORDS) {
        saveChunk()
        currentPage = page.pageNumber
      } else if (currentWords.length === 0) {
        currentPage = page.pageNumber
      }
      currentWords.push(...words)
    }
  }

  if (currentWords.length > 0) {
    chunks.push({ pageNumber: currentPage, content: currentWords.join(" ") })
  }
  return chunks.filter((chunk) => chunk.content.trim().length > 0)
}
