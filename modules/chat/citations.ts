import type { ChatCitationSource } from "@/modules/chat/types"

export function getCitedSources(
  text: string,
  sources: ChatCitationSource[],
): ChatCitationSource[] {
  const citedIds = new Set(
    [...text.matchAll(/\[Source\s+(\d+)\]/gi)].map((match) => Number(match[1])),
  )
  return sources.filter((source) => citedIds.has(source.id))
}

export function replaceSourceCitations(
  text: string,
  sources: ChatCitationSource[],
): string {
  const sourcesById = new Map(sources.map((source) => [source.id, source]))
  return text
    .replace(/\[Source\s+(\d+)\]/gi, (citation, sourceId: string, offset: number) => {
      const source = sourcesById.get(Number(sourceId))
      if (!source) return ""
      const needsSeparator =
        offset > 0 && /\[Source\s+\d+\]$/i.test(text.slice(0, offset))
      return needsSeparator
        ? ` \`${source.filename} · p. ${source.pageNumber}\``
        : `\`${source.filename} · p. ${source.pageNumber}\``
    })
    .replace(/[ \t]+([.,;:!?])/g, "$1")
}
