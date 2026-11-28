export interface ParsedInlineIconShortcode {
  family: string
  name: string
  color: string | null
  length: number
}

const SHORT_ICON_CODE = /^:([a-z0-9-]+):(?:\{color="(#[\da-fA-F]{6})"\})?/

export function isValidInlineIconColor(color: unknown): color is string {
  return typeof color === 'string' && /^#[\da-fA-F]{6}$/.test(color)
}

export function parseInlineIconShortcode(source: string): ParsedInlineIconShortcode | null {
  const match = SHORT_ICON_CODE.exec(source)
  return match ? { family: 'font-awesome', name: match[1], color: match[2] ?? null, length: match[0].length } : null
}

export function serializeInlineIconShortcode(name: string, color?: string | null): string {
  const safeName = /^[a-z0-9-]+$/.test(name) ? name : 'unknown'
  const colorAttribute = isValidInlineIconColor(color) ? `{color="${color}"}` : ''
  return `:${safeName}:${colorAttribute}`
}

export function createInlineIconHtml({ family, name, color }: ParsedInlineIconShortcode): string {
  const colorAttribute = color ? ` data-icon-color="${color}"` : ''
  return `<span data-notes-md-icon="true" data-icon-family="${family}" data-icon-name="${name}"${colorAttribute}></span>`
}
