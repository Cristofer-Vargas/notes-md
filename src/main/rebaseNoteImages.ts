import { fromMarkdown } from 'mdast-util-from-markdown'
import { noteImageMarkdown, noteImageSource, resolveNoteImagePath } from '../shared/noteImages'

interface MarkdownBranch {
  type: string
  url?: string
  alt?: string | null
  title?: string | null
  position?: { start: { offset?: number }; end: { offset?: number } }
  children?: MarkdownBranch[]
}

export function rebaseNoteImages(
  markdown: string,
  oldNotePath: string,
  newNotePath: string,
  mapAssetPath: (path: string) => string = (path) => path
): string {
  if (!markdown.includes('![')) return markdown
  const edits: { start: number; end: number; value: string }[] = []
  const visit = (node: MarkdownBranch): void => {
    if (node.type === 'image' && node.url) {
      const start = node.position?.start.offset
      const end = node.position?.end.offset
      const asset = resolveNoteImagePath(oldNotePath, node.url)
      if (start !== undefined && end !== undefined && asset) {
        const nextAsset = mapAssetPath(asset)
        if (resolveNoteImagePath(newNotePath, node.url) !== nextAsset) {
          edits.push({
            start,
            end,
            value: noteImageMarkdown(noteImageSource(newNotePath, nextAsset), node.alt ?? '', node.title)
          })
        }
      }
    }
    node.children?.forEach(visit)
  }
  visit(fromMarkdown(markdown))

  let result = markdown
  for (const edit of edits.reverse()) {
    result = result.slice(0, edit.start) + edit.value + result.slice(edit.end)
  }
  return result
}
