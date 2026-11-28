import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { NodeSelection } from '@tiptap/pm/state'
import type { Editor } from '@tiptap/react'
import { Shapes, Search } from 'lucide-react'
import { IconButton, Input } from '../ui'
import { SelectionButton } from '../ui/SelectionButton'
import { useContextMenuPosition } from '../ui/useContextMenuPosition'
import { cn } from '../../utils/cn'
import { FONT_AWESOME_ICONS, type InlineIconFamily } from './inlineIconCatalog'
import { serializeInlineIconShortcode } from './extensions/inlineIconShortcode'

interface IconPickerProps {
  editor: Editor
  isSourceMode: boolean
  onInsertSource: (shortcode: string) => void
}

const ICON_BATCH_SIZE = 120

const COLOR_PRESETS = [
  { name: 'Azul', value: '#2563eb' },
  { name: 'Roxo', value: '#7c3aed' },
  { name: 'Verde', value: '#059669' },
  { name: 'Âmbar', value: '#d97706' },
  { name: 'Rosa', value: '#e11d48' },
  { name: 'Cinza', value: '#64748b' }
]

export const IconPicker: React.FC<IconPickerProps> = ({ editor, isSourceMode, onInsertSource }) => {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [visibleCount, setVisibleCount] = useState(ICON_BATCH_SIZE)
  const pendingFocus = useRef<number | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const [selectedColor, setSelectedColor] = useState('')
  const [customColor, setCustomColor] = useState('#7c3aed')
  const [anchor, setAnchor] = useState<{ x: number; y: number; trigger?: 'contextmenu' | 'selection'; selectionBottom?: number } | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  useContextMenuPosition(menuRef, open ? anchor : null)

  const icons = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase()
    return FONT_AWESOME_ICONS.filter((icon) => (
      !normalizedQuery || `${icon.label} ${icon.name} ${icon.category} ${icon.keywords}`.toLocaleLowerCase().includes(normalizedQuery)
    ))
  }, [query])

  useLayoutEffect(() => {
    if (pendingFocus.current === null) return
    const choices = menuRef.current?.querySelectorAll<HTMLElement>('[data-icon-choice]')
    choices?.[pendingFocus.current]?.focus()
    pendingFocus.current = null
  }, [visibleCount])

  useEffect(() => {
    if (!open) return
    const closeOutside = (event: MouseEvent): void => {
      if (!triggerRef.current?.contains(event.target as Node) && !menuRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    window.addEventListener('mousedown', closeOutside)
    return () => window.removeEventListener('mousedown', closeOutside)
  }, [open])

  const togglePicker = (): void => {
    if (open) {
      setOpen(false)
      return
    }

    const selection = editor.state.selection
    const selectedIcon = selection instanceof NodeSelection && selection.node.type.name === 'inlineIcon'
      ? selection.node
      : null
    if (selectedIcon) {
      setSelectedColor(typeof selectedIcon.attrs.color === 'string' ? selectedIcon.attrs.color : '')
    } else {
      setSelectedColor('')
    }
    setQuery('')
    setVisibleCount(ICON_BATCH_SIZE)
    const rect = triggerRef.current?.getBoundingClientRect()
    setAnchor(rect ? { x: rect.left, y: rect.bottom + 4 } : { x: 12, y: 12 })
    setOpen(true)
  }

  const insertIcon = (iconFamily: InlineIconFamily, iconName: string): void => {
    const shortcode = serializeInlineIconShortcode(iconName, selectedColor || null)
    if (isSourceMode) {
      onInsertSource(shortcode)
    } else {
      const attrs = { family: iconFamily, name: iconName, color: selectedColor || null }
      const selection = editor.state.selection
      if (selection instanceof NodeSelection && selection.node.type.name === 'inlineIcon') {
        const position = selection.from
        editor.chain().focus().command(({ tr }) => {
          tr.setNodeMarkup(position, undefined, attrs)
          return true
        }).run()
      } else {
        editor.chain().focus().insertContent({ type: 'inlineIcon', attrs }).run()
      }
    }
    setOpen(false)
  }

  const handleMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
      triggerRef.current?.focus()
      return
    }

    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return
    const current = event.target as HTMLElement
    if (!current.matches('[data-icon-choice]')) return
    const choices = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[data-icon-choice]') ?? [])
    const currentIndex = choices.indexOf(current)
    const rowSize = 6
    const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowDown' ? rowSize : -rowSize
    const nextIndex = currentIndex + delta
    const next = choices[nextIndex]
    if (!next && nextIndex >= 0 && nextIndex < icons.length) {
      event.preventDefault()
      pendingFocus.current = nextIndex
      setVisibleCount((count) => Math.max(count + ICON_BATCH_SIZE, nextIndex + 1))
      return
    }
    if (next) {
      event.preventDefault()
      next.focus()
    }
  }

  return (
    <>
      <IconButton
        ref={triggerRef}
        type="button"
        icon={<Shapes className="h-4 w-4" />}
        tooltip="Inserir ícone na nota"
        aria-label="Inserir ícone na nota"
        aria-haspopup="dialog"
        aria-expanded={open}
        isActive={open}
        onMouseDown={(event) => event.preventDefault()}
        onClick={togglePicker}
      />
      {open && createPortal(
        <div
          ref={menuRef}
          role="dialog"
          aria-label="Seletor de ícones"
          onKeyDown={handleMenuKeyDown}
          className="fixed z-[10000] flex h-[min(440px,calc(100vh-16px))] w-[340px] max-w-[calc(100vw-16px)] flex-col overflow-hidden border border-surface-border bg-surface-bg shadow-2xl"
          style={{ left: 8, top: 8 }}
        >
          <div className="shrink-0 border-b border-surface-border p-2.5">
            <Input
              ref={searchRef}
              autoFocus
              type="search"
              value={query}
              onChange={(event) => { setQuery(event.target.value); setVisibleCount(ICON_BATCH_SIZE); if (listRef.current) listRef.current.scrollTop = 0 }}
              onMouseDown={(event) => event.stopPropagation()}
              placeholder="Buscar ícones..."
              aria-label="Buscar ícones"
              leftIcon={<Search className="h-3.5 w-3.5" />}
            />
            <div className="mt-2 flex items-center gap-1.5" aria-label="Cor do ícone">
              <SelectionButton
                type="button"
                aria-pressed={!selectedColor}
                title="Herdar cor do texto"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => setSelectedColor('')}
                className={cn(
                  'h-7 px-2 text-[11px] transition-colors',
                  !selectedColor ? 'bg-surface-tertiary text-content-primary' : 'text-content-muted hover:bg-surface-tertiary'
                )}
              >
                Herdar
              </SelectionButton>
              {COLOR_PRESETS.map((preset) => (
                <SelectionButton
                  key={preset.value}
                  type="button"
                  aria-label={`Cor ${preset.name}`}
                  aria-pressed={selectedColor === preset.value}
                  title={preset.name}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => setSelectedColor(preset.value)}
                  className={cn(
                    'h-5 w-5 rounded-full border border-surface-border transition-transform hover:scale-110',
                    selectedColor === preset.value && 'ring-2 ring-accent ring-offset-1 ring-offset-surface-bg'
                  )}
                  style={{ backgroundColor: preset.value }}
                />
              ))}
              <label className="relative ml-auto flex h-7 w-8 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-sm border border-surface-border bg-surface-secondary" title="Escolher outra cor">
                <Input
                  type="color"
                  value={customColor}
                  aria-label="Escolher outra cor para o ícone"
                  onChange={(event) => { setCustomColor(event.target.value); setSelectedColor(event.target.value) }}
                  className="absolute inset-0 h-full w-full cursor-pointer border-0 bg-transparent p-0 opacity-0"
                />
                <span aria-hidden="true" className="h-4 w-4 rounded-full border border-surface-border" style={{ backgroundColor: customColor }} />
              </label>
            </div>
          </div>

          <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto p-2" onScroll={(event) => {
            const list = event.currentTarget
            if (list.scrollTop + list.clientHeight >= list.scrollHeight - 100) {
              setVisibleCount((count) => Math.min(icons.length, count + ICON_BATCH_SIZE))
            }
          }}>
            {icons.length ? (
                <div className="grid grid-cols-6 gap-1">
                  {icons.slice(0, visibleCount).map(({ family: iconFamily, name, label, Icon }) => (
                    <SelectionButton
                      key={`${iconFamily}/${name}`}
                      type="button"
                      data-icon-choice
                      title={label}
                      aria-label={label}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => insertIcon(iconFamily, name)}
                      className="flex h-10 flex-col items-center justify-center gap-0.5 text-content-secondary transition-colors hover:bg-surface-tertiary hover:text-accent focus-visible:bg-accent-soft focus-visible:text-accent"
                    >
                      <Icon aria-hidden="true" focusable="false" className="h-4 w-4" style={{ color: selectedColor || undefined }} />
                      <span className="max-w-full truncate px-0.5 text-[8px] leading-none">{label}</span>
                    </SelectionButton>
                  ))}
                </div>
            ) : (
              <p className="px-2 py-6 text-center text-xs text-content-muted">Nenhum ícone encontrado.</p>
            )}
          </div>
          <div className="shrink-0 border-t border-surface-border px-3 py-1.5 text-[10px] text-content-muted">
            Digite para pesquisar todo o catálogo e escolha um ícone.
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
