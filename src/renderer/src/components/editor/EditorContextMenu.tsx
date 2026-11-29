import { SelectionButton } from '../ui/SelectionButton'
import React, { useEffect, useRef, useState } from 'react'
import type { Editor } from '@tiptap/react'
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Highlighter,
  Type,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  Pilcrow,
  MessageSquareQuote,
  Code2,
  List,
  ListOrdered,
  CheckSquare,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Table as TableIcon,
  FileSymlink,
  Minus,
  RemoveFormatting,
  Scissors,
  Copy,
  ClipboardPaste,
  ChevronRight,
  Plus,
  Trash2,
  CaseSensitive,
  Workflow,
  Check,
  EyeOff,
  Sparkles,
  MessageSquarePlus
} from 'lucide-react'
import { HIGHLIGHT_COLORS, TEXT_COLORS } from './EditorToolbar'
import {
  generateFallbackSuggestions,
  mergeSpellSuggestions
} from '../../services/spellcheckService'
import { cn } from '../../utils/cn'
import { useContextMenuPosition } from '../ui/useContextMenuPosition'

export interface EditorContextMenuPosition {
  x: number
  y: number
  selectionBottom?: number
  trigger?: 'contextmenu' | 'selection'
}

interface EditorContextMenuProps {
  editor: Editor | null
  position: EditorContextMenuPosition | null
  targetWordRange?: { from: number; to: number; word: string } | null
  spellSuggestions?: {
    misspelledWord: string
    suggestions: string[]
    isMisspelled?: boolean
  } | null
  ignoredWords?: string[]
  isInsideCode?: boolean
  onClearSpellSuggestions?: () => void
  onAddIgnoredWord?: (word: string) => void
  onClose: () => void
  onOpenWikiLinkPicker: () => void
  onCreateSideNote?: () => void
}

type SubmenuId =
  | null
  | 'format'
  | 'headings'
  | 'colors'
  | 'lists'
  | 'insert'
  | 'table'

export const EditorContextMenu: React.FC<EditorContextMenuProps> = ({
  editor,
  position,
  targetWordRange,
  spellSuggestions,
  ignoredWords,
  isInsideCode = false,
  onClearSpellSuggestions,
  onAddIgnoredWord,
  onClose,
  onOpenWikiLinkPicker,
  onCreateSideNote
}) => {
  const [activeSubmenu, setActiveSubmenu] = useState<SubmenuId>(null)
  const [selectedSugIndex, setSelectedSugIndex] = useState(0)
  const menuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    setActiveSubmenu(null)
    setSelectedSugIndex(0)
  }, [position])

  useEffect(() => {
    if (!position || position.trigger === 'selection') return
    const frame = window.requestAnimationFrame(() => {
      menuRef.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({ preventScroll: true })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [position])

  useEffect(() => {
    if (!position) return
    const handleMouseDown = (e: MouseEvent): void => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    window.addEventListener('mousedown', handleMouseDown)
    return () => {
      window.removeEventListener('mousedown', handleMouseDown)
    }
  }, [position, onClose])

  let selectedText = ''
  try {
    if (editor && editor.state.selection.from !== editor.state.selection.to) {
      selectedText = editor.state.doc
        .textBetween(editor.state.selection.from, editor.state.selection.to, ' ')
        .trim()
    }
  } catch {
    selectedText = ''
  }

  const rawWord =
    spellSuggestions?.misspelledWord ||
    targetWordRange?.word ||
    (selectedText && !selectedText.includes(' ') ? selectedText : '')

  const activeWord = rawWord.replace(/^[\s.,;:!?()[\]{}"'`]+|[\s.,;:!?()[\]{}"'`]+$/g, '')
  const isIgnored = Boolean(activeWord && ignoredWords?.includes(activeWord))

  const rawSuggestions = Array.isArray(spellSuggestions?.suggestions)
    ? spellSuggestions.suggestions
    : []

  let isMisspelledByApi = false
  if (activeWord) {
    try {
      isMisspelledByApi = Boolean(window.electronAPI?.isWordMisspelled?.(activeWord))
    } catch {
      isMisspelledByApi = false
    }
  }

  const wordIsMisspelled = Boolean(spellSuggestions?.isMisspelled || isMisspelledByApi)
  let nativeSuggestions: string[] = []
  if (activeWord && wordIsMisspelled) {
    try {
      const res = window.electronAPI?.getWordSuggestions?.(activeWord)
      if (Array.isArray(res)) nativeSuggestions = res
    } catch {
      nativeSuggestions = []
    }
  }
  let fallbackSuggestions: string[] = []
  if (activeWord && wordIsMisspelled) {
    try {
      fallbackSuggestions = generateFallbackSuggestions(activeWord)
    } catch {
      fallbackSuggestions = []
    }
  }
  const combinedSuggestions = mergeSpellSuggestions(
    activeWord,
    rawSuggestions,
    nativeSuggestions,
    fallbackSuggestions
  )

  const hasTypo = Boolean(
    activeWord &&
      activeWord.length >= 2 &&
      !isIgnored &&
      !isInsideCode &&
      wordIsMisspelled
  )
  const actionableSuggestions = hasTypo ? combinedSuggestions : []

  const showSpellSection = Boolean(activeWord && activeWord.length >= 2 && !isInsideCode)

  const handleApplySuggestion = (sug: string): void => {
    if (!editor) return
    let replaced = false

    // 1. If we have the exact document range from right-click
    if (targetWordRange && targetWordRange.from < targetWordRange.to) {
      editor
        .chain()
        .focus()
        .insertContentAt({ from: targetWordRange.from, to: targetWordRange.to }, sug)
        .run()
      replaced = true
    }

    // 2. If range was not exact, search in current selection or document text nodes
    if (!replaced && activeWord) {
      const { from, to } = editor.state.selection
      const sel = editor.state.doc.textBetween(from, to, ' ').trim()
      if (sel === activeWord) {
        editor.chain().focus().insertContentAt({ from, to }, sug).run()
        replaced = true
      } else {
        editor.state.doc.descendants((node, pos) => {
          if (replaced || !node.isText || !node.text) return
          const idx = node.text.indexOf(activeWord)
          if (idx !== -1) {
            const start = pos + idx
            const end = start + activeWord.length
            editor.chain().focus().insertContentAt({ from: start, to: end }, sug).run()
            replaced = true
          }
        })
      }
    }

    // 3. Inform Electron native spellchecker
    window.electronAPI?.replaceMisspelling?.(sug)?.catch?.(() => {})

    onClearSpellSuggestions?.()
    onClose()
  }

  const handleAddWordToDict = (word: string): void => {
    const clean = word.trim()
    if (!clean) return
    onAddIgnoredWord?.(clean)
    window.electronAPI?.addWordToDictionary(clean).catch(() => {})
    onClearSpellSuggestions?.()
    onClose()
  }

  const handleIgnoreWord = (word: string): void => {
    const clean = word.trim()
    if (!clean) return
    onAddIgnoredWord?.(clean)
    window.electronAPI?.addWordToDictionary(clean).catch(() => {})
    onClearSpellSuggestions?.()
    onClose()
  }

  // Keyboard navigation for spellcheck suggestions and quick tools
  useEffect(() => {
    if (!position) return

    const handleKeyDown = (e: KeyboardEvent): void => {
      const menu = menuRef.current
      const focused = document.activeElement instanceof HTMLElement ? document.activeElement : null
      const inMenu = Boolean(menu && focused && menu.contains(focused))
      // The floating selection toolbar must not intercept normal typing in the editor.
      if (position.trigger === 'selection' && !inMenu) return

      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        if (activeSubmenu && focused?.closest('[data-menu-level="submenu"]')) {
          const parent = focused.closest<HTMLElement>('[data-submenu-panel]')?.parentElement?.querySelector<HTMLButtonElement>('[data-submenu-trigger]')
          setActiveSubmenu(null)
          parent?.focus({ preventScroll: true })
          return
        }
        onClose()
        editor?.commands.focus()
        return
      }

      if (inMenu && focused && menu && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
        const panel = focused.closest<HTMLElement>('[data-menu-level]') ?? menu
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
          const items = Array.from(panel.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))
            .filter((item) => item.closest('[data-menu-level]') === panel)
          if (!items.length) return
          const index = items.indexOf(focused as HTMLButtonElement)
          const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : e.key === 'ArrowDown' ? (index + 1) % items.length : (index - 1 + items.length) % items.length
          e.preventDefault()
          e.stopPropagation()
          if (panel === menu) setActiveSubmenu(null)
          items[next].focus({ preventScroll: true })
          return
        }
        const submenuId = focused.dataset.submenuTrigger as SubmenuId | undefined
        if ((e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') && submenuId && panel === menu) {
          e.preventDefault()
          e.stopPropagation()
          setActiveSubmenu(submenuId)
          window.requestAnimationFrame(() => {
            focused.parentElement?.querySelector<HTMLButtonElement>('[data-submenu-panel] button:not(:disabled)')?.focus({ preventScroll: true })
          })
          return
        }
        if (e.key === 'ArrowLeft' && panel !== menu) {
          e.preventDefault()
          e.stopPropagation()
          const parent = panel.parentElement?.querySelector<HTMLButtonElement>('[data-submenu-trigger]')
          setActiveSubmenu(null)
          parent?.focus({ preventScroll: true })
          return
        }
        // Native buttons handle Enter and Space for ordinary actions.
        if (e.key === 'Enter' || e.key === ' ') return
      }

      // Fast numbers 1-5 to apply suggestions directly
      if (actionableSuggestions.length > 0 && ['1', '2', '3', '4', '5'].includes(e.key)) {
        const idx = parseInt(e.key, 10) - 1
        if (idx < actionableSuggestions.length) {
          e.preventDefault()
          e.stopPropagation()
          handleApplySuggestion(actionableSuggestions[idx])
          return
        }
      }

      // 'i' or 'I' for Ignore
      if ((e.key === 'i' || e.key === 'I') && activeWord) {
        e.preventDefault()
        e.stopPropagation()
        handleIgnoreWord(activeWord)
        return
      }

      // 'd' or 'D' for Add to dictionary
      if ((e.key === 'd' || e.key === 'D') && activeWord) {
        e.preventDefault()
        e.stopPropagation()
        handleAddWordToDict(activeWord)
        return
      }

    }

    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [position, actionableSuggestions, activeWord, activeSubmenu, onClose, editor])

  useContextMenuPosition(menuRef, position, activeSubmenu)

  if (!editor || !position) return null

  const menuWidth = 248

  const runAction = (fn: () => void): void => {
    fn()
    onClose()
  }

  const transformSelectedCase = (mode: 'upper' | 'lower' | 'capitalize'): void => {
    const { from, to } = editor.state.selection
    if (from === to) {
      onClose()
      return
    }
    const selectedText = editor.state.doc.textBetween(from, to, ' ')
    let transformed = selectedText
    if (mode === 'upper') transformed = selectedText.toUpperCase()
    if (mode === 'lower') transformed = selectedText.toLowerCase()
    if (mode === 'capitalize') {
      transformed = selectedText.replace(/\b\w/g, (c) => c.toUpperCase())
    }
    editor.chain().focus().insertContentAt({ from, to }, transformed).run()
    onClose()
  }

  const handleCopy = async (): Promise<void> => {
    const { from, to } = editor.state.selection
    if (from !== to) {
      const text = editor.state.doc.textBetween(from, to, '\n')
      await navigator.clipboard.writeText(text)
    }
    onClose()
  }

  const handleCut = async (): Promise<void> => {
    const { from, to } = editor.state.selection
    if (from !== to) {
      const text = editor.state.doc.textBetween(from, to, '\n')
      await navigator.clipboard.writeText(text)
      editor.chain().focus().deleteSelection().run()
    }
    onClose()
  }

  const handlePaste = async (): Promise<void> => {
    try {
      const text = await navigator.clipboard.readText()
      if (text) {
        editor.chain().focus().insertContent(text).run()
      }
    } catch {
      // ignore clipboard error
    }
    onClose()
  }

  const submenuPositionClass = 'left-full top-0'

  return (
    <div
      ref={menuRef}
      data-menu-level="root"
      role="menu"
      aria-label="Ações da nota"
      style={{ top: 8, left: 8, width: menuWidth, overflowY: 'auto' }}
      onContextMenu={(e) => e.preventDefault()}
      className="app-context-menu fixed z-50 border border-surface-border bg-surface-bg shadow-xl p-1.5 select-none"
    >
      {onCreateSideNote && <SelectionButton role="menuitem" onMouseDown={(event) => event.preventDefault()} onClick={() => { onCreateSideNote(); onClose() }} className="flex w-full items-center gap-2 rounded-sm px-2 py-2 text-left text-xs text-content-primary hover:bg-surface-secondary"><MessageSquarePlus className="h-4 w-4 text-accent" />Adicionar observação</SelectionButton>}
      {/* Seção de Ortografia e Dicionário */}
      {showSpellSection && (
        <div
          className={`mb-1.5 p-1.5 rounded-lg border transition-colors ${
            hasTypo
              ? 'bg-rose-500/10 border-rose-500/25'
              : 'bg-surface-secondary border-surface-border/70'
          }`}
        >
          <div
            className={`px-1 py-0.5 text-[10px] font-bold flex items-center justify-between ${
              hasTypo ? 'text-rose-500' : 'text-content-secondary'
            }`}
          >
            <span className="flex items-center gap-1.5 truncate">
              <Sparkles
                className={`w-3.5 h-3.5 shrink-0 ${hasTypo ? 'text-rose-500' : 'text-accent'}`}
              />
              <span className="truncate">Ortografia: &ldquo;{activeWord}&rdquo;</span>
            </span>
            {isIgnored && (
              <span className="text-[9px] px-1 py-0.2 rounded bg-amber-500/15 text-amber-500 font-medium shrink-0 ml-1">
                Ignorada
              </span>
            )}
          </div>

          <div className="space-y-0.5 mt-1">
            {actionableSuggestions.length > 0 ? (
              actionableSuggestions.slice(0, 5).map((sug, idx) => {
                const isSelected = idx === selectedSugIndex
                return (
                  <SelectionButton
              role="menuitem"
                    key={sug}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onFocus={() => setSelectedSugIndex(idx)}
                    onClick={() => handleApplySuggestion(sug)}
                    className={cn(
                      'w-full flex items-center justify-between px-2 py-1.5 rounded-md text-xs font-medium text-left transition-colors group cursor-pointer',
                      isSelected
                        ? 'bg-accent-soft text-accent ring-1 ring-accent-border'
                        : 'text-content-primary hover:bg-surface-tertiary hover:text-content-primary'
                    )}
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="w-4 h-4 rounded bg-surface-tertiary flex items-center justify-center text-[10px] font-mono font-bold text-content-muted shrink-0 group-hover:bg-accent-soft group-hover:text-accent">
                        {idx + 1}
                      </span>
                      <span className="truncate font-semibold">{sug}</span>
                    </div>
                    <span className="text-[10px] text-content-muted group-hover:text-accent font-normal shrink-0 ml-1">
                      {isSelected ? 'Enter ↵' : 'Corrigir'}
                    </span>
                  </SelectionButton>
                )
              })
            ) : hasTypo ? (
              <div className="px-2 py-1 text-[11px] text-content-muted italic">
                Nenhuma sugestão automática
              </div>
            ) : null}

            <div
              className={`pt-1 mt-1 grid grid-cols-2 gap-1 ${
                actionableSuggestions.length > 0 || hasTypo
                  ? 'border-t border-surface-border/60'
                  : ''
              }`}
            >
              <SelectionButton
              role="menuitem"
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleAddWordToDict(activeWord)}
                title="Adicionar termo ao dicionário permanente (Atalho: D)"
                className="flex items-center justify-center gap-1 px-1.5 py-1 rounded text-[10.5px] font-medium text-content-secondary hover:text-content-primary hover:bg-surface-secondary text-center transition-colors cursor-pointer group"
              >
                <Plus className="w-3 h-3 text-accent shrink-0" />
                <span>+ Dicionário</span>
                <kbd className="text-[9px] px-1 rounded bg-surface-tertiary font-mono text-content-muted group-hover:text-content-primary">
                  D
                </kbd>
              </SelectionButton>

              <SelectionButton
              role="menuitem"
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleIgnoreWord(activeWord)}
                title="Ignorar esta palavra para não sublinhar como erro (Atalho: I)"
                className="flex items-center justify-center gap-1 px-1.5 py-1 rounded text-[10.5px] font-medium text-content-secondary hover:text-content-primary hover:bg-surface-secondary text-center transition-colors cursor-pointer group"
              >
                <EyeOff className="w-3 h-3 text-amber-500 shrink-0" />
                <span>Ignorar</span>
                <kbd className="text-[9px] px-1 rounded bg-surface-tertiary font-mono text-content-muted group-hover:text-content-primary">
                  I
                </kbd>
              </SelectionButton>
            </div>
          </div>
        </div>
      )}

      {/* Top Quick Mini-Bar (1-Click Basic Formatting) */}
      <div className="flex items-center justify-between gap-0.5 px-1 py-1 mb-1 rounded-lg bg-surface-secondary border border-surface-border/60">
        <SelectionButton
              role="menuitem"
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runAction(() => editor.chain().focus().toggleBold().run())}
          title="Negrito (Ctrl+B)"
          className={`p-1.5 rounded-md transition-colors ${
            editor.isActive('bold')
              ? 'bg-accent text-white'
              : 'text-content-secondary hover:bg-surface-tertiary hover:text-content-primary'
          }`}
        >
          <Bold className="w-3.5 h-3.5" />
        </SelectionButton>
        <SelectionButton
              role="menuitem"
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runAction(() => editor.chain().focus().toggleItalic().run())}
          title="Itálico (Ctrl+I)"
          className={`p-1.5 rounded-md transition-colors ${
            editor.isActive('italic')
              ? 'bg-accent text-white'
              : 'text-content-secondary hover:bg-surface-tertiary hover:text-content-primary'
          }`}
        >
          <Italic className="w-3.5 h-3.5" />
        </SelectionButton>
        <SelectionButton
              role="menuitem"
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runAction(() => editor.chain().focus().toggleUnderline().run())}
          title="Sublinhado (Ctrl+U)"
          className={`p-1.5 rounded-md transition-colors ${
            editor.isActive('underline')
              ? 'bg-accent text-white'
              : 'text-content-secondary hover:bg-surface-tertiary hover:text-content-primary'
          }`}
        >
          <UnderlineIcon className="w-3.5 h-3.5" />
        </SelectionButton>
        <SelectionButton
              role="menuitem"
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runAction(() => editor.chain().focus().toggleStrike().run())}
          title="Tachado"
          className={`p-1.5 rounded-md transition-colors ${
            editor.isActive('strike')
              ? 'bg-accent text-white'
              : 'text-content-secondary hover:bg-surface-tertiary hover:text-content-primary'
          }`}
        >
          <Strikethrough className="w-3.5 h-3.5" />
        </SelectionButton>
        <SelectionButton
              role="menuitem"
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() =>
            runAction(() => editor.chain().focus().toggleHighlight({ color: 'auto' }).run())
          }
          title="Destacar texto (Marca-texto)"
          className={`p-1.5 rounded-md transition-colors ${
            editor.isActive('highlight')
              ? 'bg-amber-300 text-slate-900'
              : 'text-content-secondary hover:bg-surface-tertiary hover:text-content-primary'
          }`}
        >
          <Highlighter className="w-3.5 h-3.5" />
        </SelectionButton>
        <SelectionButton
              role="menuitem"
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runAction(() => editor.chain().focus().unsetAllMarks().clearNodes().run())}
          title="Limpar Formatação"
          className="p-1.5 rounded-md text-content-secondary hover:bg-surface-tertiary hover:text-content-primary transition-colors"
        >
          <RemoveFormatting className="w-3.5 h-3.5" />
        </SelectionButton>
      </div>

      {/* 1. Submenu: Formatar Texto ▸ */}
      <div
        className="relative"
        onMouseEnter={() => setActiveSubmenu('format')}
      >
        <SelectionButton
              role="menuitem"
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          data-submenu-trigger="format"
          aria-haspopup="menu"
          aria-expanded={activeSubmenu === 'format'}
          onClick={() => setActiveSubmenu((prev) => (prev === 'format' ? null : 'format'))}
          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
            activeSubmenu === 'format'
              ? 'bg-accent-soft text-accent font-medium'
              : 'text-content-primary hover:bg-surface-secondary'
          }`}
        >
          <span className="flex items-center gap-2">
            <Type className="w-3.5 h-3.5 text-accent" />
            <span>Formatar Texto</span>
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-content-muted" />
        </SelectionButton>

        {activeSubmenu === 'format' && (
          <div
            data-menu-level="submenu"
            data-submenu-panel
            role="menu"
            className={`absolute ${submenuPositionClass} w-52 rounded-sm border border-surface-border bg-surface-bg shadow-xl p-1.5 space-y-0.5 z-50`}
          >
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => runAction(() => editor.chain().focus().toggleBold().run())}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs text-content-primary hover:bg-surface-secondary"
            >
              <span className="flex items-center gap-2">
                <Bold className="w-3.5 h-3.5 text-accent" /> Negrito
              </span>
              <span className="text-[10px] text-content-muted">Ctrl+B</span>
            </SelectionButton>
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => runAction(() => editor.chain().focus().toggleItalic().run())}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs text-content-primary hover:bg-surface-secondary"
            >
              <span className="flex items-center gap-2">
                <Italic className="w-3.5 h-3.5 text-accent" /> Itálico
              </span>
              <span className="text-[10px] text-content-muted">Ctrl+I</span>
            </SelectionButton>
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => runAction(() => editor.chain().focus().toggleUnderline().run())}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs text-content-primary hover:bg-surface-secondary"
            >
              <span className="flex items-center gap-2">
                <UnderlineIcon className="w-3.5 h-3.5 text-accent" /> Sublinhado
              </span>
              <span className="text-[10px] text-content-muted">Ctrl+U</span>
            </SelectionButton>
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => runAction(() => editor.chain().focus().toggleStrike().run())}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-content-primary hover:bg-surface-secondary"
            >
              <Strikethrough className="w-3.5 h-3.5 text-accent" /> Tachado
            </SelectionButton>
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => runAction(() => editor.chain().focus().toggleCode().run())}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-content-primary hover:bg-surface-secondary"
            >
              <Code2 className="w-3.5 h-3.5 text-accent" /> Código Inline
            </SelectionButton>
            <div className="h-px bg-surface-border my-1" />
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => transformSelectedCase('upper')}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-content-primary hover:bg-surface-secondary"
            >
              <CaseSensitive className="w-3.5 h-3.5 text-accent" /> MAIÚSCULAS
            </SelectionButton>
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => transformSelectedCase('lower')}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-content-primary hover:bg-surface-secondary"
            >
              <CaseSensitive className="w-3.5 h-3.5 text-accent" /> minúsculas
            </SelectionButton>
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => transformSelectedCase('capitalize')}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-content-primary hover:bg-surface-secondary"
            >
              <CaseSensitive className="w-3.5 h-3.5 text-accent" /> Capitalizar Palavras
            </SelectionButton>
          </div>
        )}
      </div>

      {/* 2. Submenu: Títulos e Blocos ▸ */}
      <div
        className="relative"
        onMouseEnter={() => setActiveSubmenu('headings')}
      >
        <SelectionButton
              role="menuitem"
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          data-submenu-trigger="headings"
          aria-haspopup="menu"
          aria-expanded={activeSubmenu === 'headings'}
          onClick={() => setActiveSubmenu((prev) => (prev === 'headings' ? null : 'headings'))}
          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
            activeSubmenu === 'headings'
              ? 'bg-accent-soft text-accent font-medium'
              : 'text-content-primary hover:bg-surface-secondary'
          }`}
        >
          <span className="flex items-center gap-2">
            <Heading1 className="w-3.5 h-3.5 text-accent" />
            <span>Títulos e Blocos</span>
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-content-muted" />
        </SelectionButton>

        {activeSubmenu === 'headings' && (
          <div
            data-menu-level="submenu"
            data-submenu-panel
            role="menu"
            className={`absolute ${submenuPositionClass} w-52 rounded-sm border border-surface-border bg-surface-bg shadow-xl p-1.5 space-y-0.5 z-50`}
          >
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => runAction(() => editor.chain().focus().setParagraph().run())}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-content-primary hover:bg-surface-secondary"
            >
              <Pilcrow className="w-3.5 h-3.5 text-accent" /> Parágrafo Normal
            </SelectionButton>
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() =>
                runAction(() => editor.chain().focus().toggleHeading({ level: 1 }).run())
              }
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-bold text-content-primary hover:bg-surface-secondary"
            >
              <Heading1 className="w-3.5 h-3.5 text-accent" /> Título 1 (H1)
            </SelectionButton>
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() =>
                runAction(() => editor.chain().focus().toggleHeading({ level: 2 }).run())
              }
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-content-primary hover:bg-surface-secondary"
            >
              <Heading2 className="w-3.5 h-3.5 text-accent" /> Título 2 (H2)
            </SelectionButton>
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() =>
                runAction(() => editor.chain().focus().toggleHeading({ level: 3 }).run())
              }
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-content-primary hover:bg-surface-secondary"
            >
              <Heading3 className="w-3.5 h-3.5 text-accent" /> Título 3 (H3)
            </SelectionButton>
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() =>
                runAction(() => editor.chain().focus().toggleHeading({ level: 4 }).run())
              }
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-content-primary hover:bg-surface-secondary"
            >
              <Heading4 className="w-3.5 h-3.5 text-accent" /> Título 4 (H4)
            </SelectionButton>
            <div className="h-px bg-surface-border my-1" />
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => runAction(() => editor.chain().focus().toggleBlockquote().run())}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-content-primary hover:bg-surface-secondary"
            >
              <MessageSquareQuote className="w-3.5 h-3.5 text-accent" /> Citação (Blockquote)
            </SelectionButton>
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => runAction(() => editor.chain().focus().toggleCodeBlock().run())}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-content-primary hover:bg-surface-secondary"
            >
              <Code2 className="w-3.5 h-3.5 text-accent" /> Bloco de Código
            </SelectionButton>
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() =>
                runAction(() => editor.chain().focus().setCodeBlock({ language: 'mermaid' }).run())
              }
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-accent hover:bg-surface-secondary font-medium"
            >
              <Workflow className="w-3.5 h-3.5 text-accent" /> Diagrama Mermaid (Obsidian)
            </SelectionButton>
          </div>
        )}
      </div>

      {/* 3. Submenu: Destaques e Cores ▸ */}
      <div
        className="relative"
        onMouseEnter={() => setActiveSubmenu('colors')}
      >
        <SelectionButton
              role="menuitem"
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          data-submenu-trigger="colors"
          aria-haspopup="menu"
          aria-expanded={activeSubmenu === 'colors'}
          onClick={() => setActiveSubmenu((prev) => (prev === 'colors' ? null : 'colors'))}
          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
            activeSubmenu === 'colors'
              ? 'bg-accent-soft text-accent font-medium'
              : 'text-content-primary hover:bg-surface-secondary'
          }`}
        >
          <span className="flex items-center gap-2">
            <Highlighter className="w-3.5 h-3.5 text-accent" />
            <span>Destaques e Cores</span>
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-content-muted" />
        </SelectionButton>

        {activeSubmenu === 'colors' && (
          <div
            data-menu-level="submenu"
            data-submenu-panel
            role="menu"
            className={`absolute ${submenuPositionClass} w-56 rounded-sm border border-surface-border bg-surface-bg shadow-xl p-2 space-y-2 z-50`}
          >
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-content-muted px-1 mb-1">
                Marca-texto (Highlight)
              </div>
              <div className="grid grid-cols-3 gap-1">
                {HIGHLIGHT_COLORS.map((h) => (
                  <SelectionButton
              role="menuitem"
                    key={h.color}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() =>
                      runAction(() =>
                        editor.chain().focus().toggleHighlight({ color: h.color }).run()
                      )
                    }
                    title={h.name}
                    aria-label={`Marca-texto ${h.name}`}
                    className={`h-6 rounded border border-surface-border text-[11px] font-bold hover:scale-105 transition-transform ${h.color === 'auto' ? 'text-content-primary' : 'text-slate-900'}`}
                    style={{ backgroundColor: h.color === 'auto' ? 'var(--highlight-auto-bg)' : h.color }}
                  >
                    Aa
                  </SelectionButton>
                ))}
              </div>
              <SelectionButton
              role="menuitem"
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runAction(() => editor.chain().focus().unsetHighlight().run())}
                className="w-full mt-1 py-1 text-[11px] text-content-secondary hover:bg-surface-secondary rounded"
              >
                Remover destaque
              </SelectionButton>
            </div>

            <div className="h-px bg-surface-border" />

            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-content-muted px-1 mb-1">
                Cor da Fonte
              </div>
              <div className="space-y-0.5">
                {TEXT_COLORS.map((item) => (
                  <SelectionButton
              role="menuitem"
                    key={item.name}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() =>
                      runAction(() => {
                        if (item.color) {
                          editor.chain().focus().setColor(item.color).run()
                        } else {
                          editor.chain().focus().unsetColor().run()
                        }
                      })
                    }
                    className="w-full flex items-center gap-2 px-2 py-1 rounded text-xs text-content-primary hover:bg-surface-secondary"
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-surface-border"
                      style={{ backgroundColor: item.color || 'var(--text-primary)' }}
                    />
                    <span>{item.name}</span>
                  </SelectionButton>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 4. Submenu: Listas e Alinhamento ▸ */}
      <div
        className="relative"
        onMouseEnter={() => setActiveSubmenu('lists')}
      >
        <SelectionButton
              role="menuitem"
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          data-submenu-trigger="lists"
          aria-haspopup="menu"
          aria-expanded={activeSubmenu === 'lists'}
          onClick={() => setActiveSubmenu((prev) => (prev === 'lists' ? null : 'lists'))}
          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
            activeSubmenu === 'lists'
              ? 'bg-accent-soft text-accent font-medium'
              : 'text-content-primary hover:bg-surface-secondary'
          }`}
        >
          <span className="flex items-center gap-2">
            <List className="w-3.5 h-3.5 text-accent" />
            <span>Listas e Alinhamento</span>
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-content-muted" />
        </SelectionButton>

        {activeSubmenu === 'lists' && (
          <div
            data-menu-level="submenu"
            data-submenu-panel
            role="menu"
            className={`absolute ${submenuPositionClass} w-52 rounded-sm border border-surface-border bg-surface-bg shadow-xl p-1.5 space-y-0.5 z-50`}
          >
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => runAction(() => editor.chain().focus().toggleBulletList().run())}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-content-primary hover:bg-surface-secondary"
            >
              <List className="w-3.5 h-3.5 text-accent" /> Lista com Marcadores
            </SelectionButton>
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => runAction(() => editor.chain().focus().toggleOrderedList().run())}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-content-primary hover:bg-surface-secondary"
            >
              <ListOrdered className="w-3.5 h-3.5 text-accent" /> Lista Numerada
            </SelectionButton>
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => runAction(() => editor.chain().focus().toggleTaskList().run())}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-content-primary hover:bg-surface-secondary"
            >
              <CheckSquare className="w-3.5 h-3.5 text-accent" /> Checklist de Tarefas
            </SelectionButton>
            <div className="h-px bg-surface-border my-1" />
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => runAction(() => editor.chain().focus().setTextAlign('left').run())}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-content-primary hover:bg-surface-secondary"
            >
              <AlignLeft className="w-3.5 h-3.5 text-accent" /> Alinhar à Esquerda
            </SelectionButton>
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => runAction(() => editor.chain().focus().setTextAlign('center').run())}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-content-primary hover:bg-surface-secondary"
            >
              <AlignCenter className="w-3.5 h-3.5 text-accent" /> Centralizar
            </SelectionButton>
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => runAction(() => editor.chain().focus().setTextAlign('right').run())}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-content-primary hover:bg-surface-secondary"
            >
              <AlignRight className="w-3.5 h-3.5 text-accent" /> Alinhar à Direita
            </SelectionButton>
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => runAction(() => editor.chain().focus().setTextAlign('justify').run())}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-content-primary hover:bg-surface-secondary"
            >
              <AlignJustify className="w-3.5 h-3.5 text-accent" /> Justificar
            </SelectionButton>
          </div>
        )}
      </div>

      {/* 5. Submenu: Inserir / Tabelas ▸ */}
      <div
        className="relative"
        onMouseEnter={() => setActiveSubmenu('insert')}
      >
        <SelectionButton
              role="menuitem"
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          data-submenu-trigger="insert"
          aria-haspopup="menu"
          aria-expanded={activeSubmenu === 'insert'}
          onClick={() => setActiveSubmenu((prev) => (prev === 'insert' ? null : 'insert'))}
          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
            activeSubmenu === 'insert'
              ? 'bg-accent-soft text-accent font-medium'
              : 'text-content-primary hover:bg-surface-secondary'
          }`}
        >
          <span className="flex items-center gap-2">
            <TableIcon className="w-3.5 h-3.5 text-accent" />
            <span>Inserir e Tabelas</span>
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-content-muted" />
        </SelectionButton>

        {activeSubmenu === 'insert' && (
          <div
            data-menu-level="submenu"
            data-submenu-panel
            role="menu"
            className={`absolute ${submenuPositionClass} w-56 rounded-sm border border-surface-border bg-surface-bg shadow-xl p-1.5 space-y-0.5 z-50`}
          >
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() =>
                runAction(() =>
                  editor
                    .chain()
                    .focus()
                    .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                    .run()
                )
              }
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-content-primary hover:bg-surface-secondary"
            >
              <Plus className="w-3.5 h-3.5 text-accent" /> Inserir Tabela (3×3)
            </SelectionButton>
            {editor.isActive('table') && (
              <>
                <SelectionButton
              role="menuitem"
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => runAction(() => editor.chain().focus().addRowAfter().run())}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-content-secondary hover:bg-surface-secondary"
                >
                  + Adicionar Linha Abaixo
                </SelectionButton>
                <SelectionButton
              role="menuitem"
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => runAction(() => editor.chain().focus().addColumnAfter().run())}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-content-secondary hover:bg-surface-secondary"
                >
                  + Adicionar Coluna à Direita
                </SelectionButton>
                <SelectionButton
              role="menuitem"
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => runAction(() => editor.chain().focus().deleteRow().run())}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-content-secondary hover:bg-surface-secondary"
                >
                  − Remover Linha Atual
                </SelectionButton>
                <SelectionButton
              role="menuitem"
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => runAction(() => editor.chain().focus().deleteColumn().run())}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-content-secondary hover:bg-surface-secondary"
                >
                  − Remover Coluna Atual
                </SelectionButton>
                <SelectionButton
              role="menuitem"
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => runAction(() => editor.chain().focus().deleteTable().run())}
                  className="w-full flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-rose-500 hover:bg-rose-500/10"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Excluir Tabela
                </SelectionButton>
              </>
            )}
            <div className="h-px bg-surface-border my-1" />
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => runAction(() => editor.chain().focus().setHorizontalRule().run())}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-content-primary hover:bg-surface-secondary"
            >
              <Minus className="w-3.5 h-3.5 text-accent" /> Linha Divisória (---)
            </SelectionButton>
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => runAction(() => editor.chain().focus().toggleCodeBlock().run())}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-content-primary hover:bg-surface-secondary"
            >
              <Code2 className="w-3.5 h-3.5 text-accent" /> Bloco de Código
            </SelectionButton>
            <SelectionButton
              role="menuitem"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() =>
                runAction(() => editor.chain().focus().setCodeBlock({ language: 'mermaid' }).run())
              }
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-accent hover:bg-surface-secondary font-medium"
            >
              <Workflow className="w-3.5 h-3.5 text-accent" /> Diagrama Mermaid (Obsidian)
            </SelectionButton>
          </div>
        )}
      </div>

      {/* Direct Action: Conectar Nota [[WikiLink]] */}
      <SelectionButton
              role="menuitem"
        type="button"
        onMouseEnter={() => setActiveSubmenu(null)}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => runAction(onOpenWikiLinkPicker)}
        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium text-accent hover:bg-accent-soft transition-colors"
      >
        <span className="flex items-center gap-2">
          <FileSymlink className="w-3.5 h-3.5" />
          <span>Conectar Nota [[WikiLink]]</span>
        </span>
        <span className="text-[10px] opacity-75">[[</span>
      </SelectionButton>

      <div className="h-px bg-surface-border my-1" />

      {/* Clipboard Actions */}
      <SelectionButton
              role="menuitem"
        type="button"
        onMouseEnter={() => setActiveSubmenu(null)}
        onMouseDown={(e) => e.preventDefault()}
        onClick={handleCut}
        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs text-content-primary hover:bg-surface-secondary transition-colors"
      >
        <span className="flex items-center gap-2">
          <Scissors className="w-3.5 h-3.5 text-content-muted" />
          <span>Recortar</span>
        </span>
        <span className="text-[10px] text-content-muted">Ctrl+X</span>
      </SelectionButton>
      <SelectionButton
              role="menuitem"
        type="button"
        onMouseEnter={() => setActiveSubmenu(null)}
        onMouseDown={(e) => e.preventDefault()}
        onClick={handleCopy}
        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs text-content-primary hover:bg-surface-secondary transition-colors"
      >
        <span className="flex items-center gap-2">
          <Copy className="w-3.5 h-3.5 text-content-muted" />
          <span>Copiar</span>
        </span>
        <span className="text-[10px] text-content-muted">Ctrl+C</span>
      </SelectionButton>
      <SelectionButton
              role="menuitem"
        type="button"
        onMouseEnter={() => setActiveSubmenu(null)}
        onMouseDown={(e) => e.preventDefault()}
        onClick={handlePaste}
        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs text-content-primary hover:bg-surface-secondary transition-colors"
      >
        <span className="flex items-center gap-2">
          <ClipboardPaste className="w-3.5 h-3.5 text-content-muted" />
          <span>Colar</span>
        </span>
        <span className="text-[10px] text-content-muted">Ctrl+V</span>
      </SelectionButton>
    </div>
  )
}
