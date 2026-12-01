export const DEFAULT_IMAGE_FOLDER = '.notes-md/images'
export const MAX_NOTE_IMAGE_BYTES = 25 * 1024 * 1024
export const NOTE_IMAGE_TYPES: Readonly<Record<string, string>> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  bmp: 'image/bmp'
}

export type NoteImageImportResult =
  | { name: string; relativePath: string }
  | { name: string; error: string }

export interface NoteImageUpload {
  name: string
  bytes: Uint8Array
}

const invalidSegment = /[<>:"|?*\u0000-\u001f]|[. ]$|^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i

export function normalizeImageFolder(value: string): string | null {
  const parts = value.trim().replace(/\\/g, '/').split('/')
  return parts.every((part) => part && !invalidSegment.test(part)) ? parts.join('/') : null
}

export function resolveNoteImagePath(notePath: string, source: string): string | null {
  if (!source || /^(?:[a-z][a-z\d+.-]*:|[\\/])/i.test(source)) return null
  const segments = notePath.split('/').slice(0, -1)
  for (const encoded of source.split('/')) {
    let part: string
    try {
      part = decodeURIComponent(encoded)
    } catch {
      return null
    }
    if (part === '.') continue
    if (part === '..') {
      if (!segments.pop()) return null
    } else {
      if (!part || /[\\/\u0000-\u001f:]/.test(part)) return null
      segments.push(part)
    }
  }
  return segments.join('/') || null
}

export function noteImageSource(notePath: string, imagePath: string): string {
  const noteFolders = notePath.split('/').slice(0, -1)
  const imageParts = imagePath.split('/')
  let common = 0
  while (common < noteFolders.length && noteFolders[common] === imageParts[common]) common++
  const escapedParts = imageParts.slice(common).map((part) =>
    encodeURIComponent(part).replace(/[()]/g, (character) => character === '(' ? '%28' : '%29')
  )
  return '../'.repeat(noteFolders.length - common) + escapedParts.join('/')
}

export function normalizeNoteImageWidth(value: unknown): number {
  const width = typeof value === 'string' && /^\d{1,3}$/.test(value) ? Number(value) : value
  return typeof width === 'number' && Number.isInteger(width) && width >= 1 && width <= 100 ? width : 100
}

export function noteImageWidthMarker(value: unknown): string {
  const width = normalizeNoteImageWidth(value)
  return width < 100 ? `<!-- notes-md:image-width=${width}% -->` : ''
}

export function noteImageMarkdown(source: string, alt: string, title?: string | null, maxWidth?: number): string {
  const escapeLabel = (value: string): string => value.replace(/[\\\[\]]/g, '\\$&').replace(/[\r\n]/g, ' ')
  const escapedTitle = title ? ` "${title.replace(/[\\"]/g, '\\$&').replace(/[\r\n]/g, ' ')}"` : ''
  return `![${escapeLabel(alt)}](${source}${escapedTitle})${noteImageWidthMarker(maxWidth)}`
}
