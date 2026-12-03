import React, { useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, Search } from 'lucide-react'
import { DEFAULT_EDITOR_FONT, getEditorFontStack } from '../../services/settingsManager'
import { cn } from '../../utils/cn'
import { Input } from '../ui'
import { SelectionButton } from '../ui/SelectionButton'
import { useAnchoredMenuPosition } from '../ui/useAnchoredMenuPosition'

const FONT_BATCH_SIZE = 36

interface SystemFontSelectProps {
  value: string
  onChange: (value: string) => void
}

export function SystemFontSelect({ value, onChange }: SystemFontSelectProps): React.ReactElement {
  const [open, setOpen] = useState(false)
  const [fonts, setFonts] = useState<string[] | null>(null)
  const [search, setSearch] = useState('')
  const [visibleCount, setVisibleCount] = useState(FONT_BATCH_SIZE)
  const [activeIndex, setActiveIndex] = useState(-1)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const listId = `${panelId}-fonts`
  const position = useAnchoredMenuPosition(open, triggerRef)

  const name = search.trim()
  const query = name.toLocaleLowerCase()
  const filtered = useMemo(
    () => fonts?.filter((font) => font.toLocaleLowerCase().includes(query)) ?? [],
    [fonts, query]
  )
  const manual = query && !filtered.some((font) => font.toLocaleLowerCase() === query) ? name : ''
  const activeFont = (value || DEFAULT_EDITOR_FONT).toLocaleLowerCase()
  const optionCount = filtered.length + Number(Boolean(manual))

  useEffect(() => {
    if (!open || fonts !== null) return
    let cancelled = false
    const pending = window.electronAPI?.getSystemFonts?.() ?? Promise.resolve([])
    pending.then(
      (result) => { if (!cancelled) setFonts(result) },
      () => { if (!cancelled) setFonts([]) }
    )
    return () => { cancelled = true }
  }, [open, fonts])

  useEffect(() => {
    if (!open) return
    const closeOutside = (event: PointerEvent): void => {
      const target = event.target as Node
      if (!triggerRef.current?.contains(target) && !panelRef.current?.contains(target)) setOpen(false)
    }
    window.addEventListener('pointerdown', closeOutside)
    return () => window.removeEventListener('pointerdown', closeOutside)
  }, [open])

  const activeOptionId = open && activeIndex >= 0 && activeIndex < optionCount
    ? `${listId}-${activeIndex}`
    : undefined
  useEffect(() => {
    if (activeOptionId) document.getElementById(activeOptionId)?.scrollIntoView({ block: 'nearest' })
  }, [activeOptionId])

  const choose = (font: string): void => {
    onChange(font.toLocaleLowerCase() === DEFAULT_EDITOR_FONT.toLocaleLowerCase() ? '' : font)
    setOpen(false)
    triggerRef.current?.focus({ preventScroll: true })
  }

  const handleSearchKey = (event: React.KeyboardEvent<HTMLInputElement>): void => {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Escape' || event.key === 'Tab') {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
      }
      setOpen(false)
      triggerRef.current?.focus({ preventScroll: true })
    } else if (optionCount && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      const next = Math.max(0, Math.min(optionCount - 1, activeIndex + step))
      setActiveIndex(next)
      if (next >= visibleCount && next < filtered.length) setVisibleCount(next + FONT_BATCH_SIZE)
    } else if (event.key === 'Enter') {
      const index = activeIndex >= 0 ? activeIndex : query ? 0 : -1
      if (index >= 0 && index < optionCount) {
        event.preventDefault()
        choose(filtered[index] ?? manual)
      }
    }
  }

  const renderOption = (font: string, index: number, isManual = false): React.ReactElement => {
    const selected = activeFont === font.toLocaleLowerCase()
    return (
      <SelectionButton
        key={font}
        id={`${listId}-${index}`}
        tabIndex={-1}
        role="option"
        aria-selected={selected}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => choose(font)}
        className={cn(
          'flex w-full items-center justify-between gap-2 px-2 py-1.5 text-left text-xs hover:bg-surface-tertiary',
          selected ? 'text-accent' : 'text-content-primary',
          index === activeIndex && 'bg-surface-tertiary',
          isManual && 'border-t border-surface-border'
        )}
      >
        <span className="truncate" style={isManual ? undefined : { fontFamily: getEditorFontStack({ customFontFamily: font }) }}>
          {isManual ? `Usar “${font}” se estiver instalada` : font}
        </span>
        {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
      </SelectionButton>
    )
  }

  return (
    <>
      <SelectionButton
        ref={triggerRef}
        aria-label={value ? `Fontes do sistema, ${value}` : 'Fontes do sistema'}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => {
          if (!open) {
            setSearch('')
            setVisibleCount(FONT_BATCH_SIZE)
            setActiveIndex(-1)
          }
          setOpen(!open)
        }}
        onKeyDown={(event) => {
          if (!open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            event.preventDefault()
            event.currentTarget.click()
          }
        }}
        className={cn(
          'flex h-8 w-full items-center justify-between gap-2 border border-surface-border bg-surface-secondary px-2.5 text-left text-xs hover:bg-surface-tertiary',
          open && 'border-accent'
        )}
      >
        <span className={cn('truncate', value ? 'text-content-primary' : 'text-content-muted')}>{value || 'Selecionar fonte…'}</span>
        <ChevronDown className={cn('h-3.5 w-3.5 shrink-0 text-content-muted', open && 'rotate-180')} />
      </SelectionButton>
      {open && createPortal(
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-label="Selecionar fonte do sistema"
          style={position}
          className="fixed z-[9999] flex flex-col overflow-hidden rounded-sm border border-surface-border bg-surface-bg shadow-xl"
        >
          <div className="shrink-0 border-b border-surface-border p-2">
            <Input
              autoFocus
              leftIcon={<Search className="h-3.5 w-3.5" />}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setVisibleCount(FONT_BATCH_SIZE)
                setActiveIndex(-1)
                if (listRef.current) listRef.current.scrollTop = 0
              }}
              onKeyDown={handleSearchKey}
              placeholder="Buscar fontes…"
              aria-label="Buscar fontes instaladas"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={true}
              aria-controls={listId}
              aria-activedescendant={activeOptionId}
            />
          </div>
          <div id={listId} role="listbox" aria-label="Fontes do sistema" aria-busy={fonts === null} className="flex min-h-0 flex-col">
            <div
              ref={listRef}
              className="min-h-0 overflow-y-auto overscroll-contain p-1"
              onScroll={(event) => {
                const list = event.currentTarget
                if (visibleCount < filtered.length && list.scrollTop + list.clientHeight >= list.scrollHeight - 48) {
                  setVisibleCount((count) => Math.min(count + FONT_BATCH_SIZE, filtered.length))
                }
              }}
            >
              {filtered.slice(0, visibleCount).map((font, index) => renderOption(font, index))}
              {filtered.length === 0 && (
                <p role="status" className="px-2 py-1.5 text-xs text-content-muted">
                  {fonts === null ? 'Carregando fontes…' : fonts.length ? 'Nenhuma fonte encontrada.' : 'Lista indisponível. Digite o nome de uma fonte instalada.'}
                </p>
              )}
            </div>
            {manual && renderOption(manual, filtered.length, true)}
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
