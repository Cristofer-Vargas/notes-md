import type { IconType } from 'react-icons'
import * as FontAwesome from 'react-icons/fa6'
export type InlineIconFamily = 'font-awesome'

export interface InlineIconDefinition {
  family: InlineIconFamily
  name: string
  label: string
  category: string
  keywords: string
  Icon: IconType
}

export const FONT_AWESOME_ICONS: readonly InlineIconDefinition[] = Object.entries(FontAwesome)
  .filter(([name]) => name.startsWith('Fa'))
  .map(([exportName, Icon]) => {
    const name = exportName.replace(/^Fa/, '').replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
    return { family: 'font-awesome' as const, name, label: name, category: 'Font Awesome', keywords: exportName, Icon: Icon as IconType }
  })
  .sort((a, b) => a.name.localeCompare(b.name))

export const INLINE_ICON_CATALOG: readonly InlineIconDefinition[] = FONT_AWESOME_ICONS

export function findInlineIcon(family: string, name: string): InlineIconDefinition | undefined {
  return INLINE_ICON_CATALOG.find((icon) => icon.family === family && icon.name === name)
}
