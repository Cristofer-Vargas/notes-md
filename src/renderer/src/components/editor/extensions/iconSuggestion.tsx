import React, { useLayoutEffect, useRef, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { Plugin, type EditorState } from '@tiptap/pm/state'
import type { EditorView } from '@tiptap/pm/view'
import { SelectionButton } from '../../ui/SelectionButton'
import { FONT_AWESOME_ICONS, type InlineIconDefinition } from '../inlineIconCatalog'

const SUGGESTION_BATCH_SIZE = 48

interface IconSuggestionListProps {
  items: readonly InlineIconDefinition[]
  selected: number
  onChoose: (index: number) => void
}

const IconSuggestionList: React.FC<IconSuggestionListProps> = ({ items, selected, onChoose }) => {
  const selectedRef = useRef<HTMLButtonElement>(null)
  const [visibleCount, setVisibleCount] = useState(SUGGESTION_BATCH_SIZE)
  const displayedCount = Math.max(visibleCount, selected + 1)
  useLayoutEffect(() => {
    selectedRef.current?.scrollIntoView({ block: 'nearest' })
  }, [selected])

  return (
    <div role="listbox" aria-label="Sugestões de ícones" onScroll={(event) => {
      const list = event.currentTarget
      if (list.scrollTop + list.clientHeight >= list.scrollHeight - 80) {
        setVisibleCount((count) => Math.min(items.length, Math.max(count, displayedCount) + SUGGESTION_BATCH_SIZE))
      }
    }} className="max-h-[min(240px,calc(100vh-16px))] w-60 overflow-y-auto border border-surface-border bg-surface-bg p-1 shadow-xl">
      {items.slice(0, displayedCount).map((item, i) => <SelectionButton ref={i === selected ? selectedRef : undefined} key={item.name} role="option" aria-selected={i === selected} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => onChoose(i)} className={`flex w-full items-center gap-2 px-2 py-1.5 text-left text-xs ${i === selected ? 'bg-accent-soft text-accent' : 'text-content-primary hover:bg-surface-tertiary'}`}><item.Icon className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="truncate">{item.name}</span></SelectionButton>)}
    </div>
  )
}

export function iconSuggestionPlugin(isEditingIcon: (state: EditorState) => boolean = () => false): Plugin {
  let container: HTMLDivElement | null = null
  let root: Root | null = null
  let items: readonly InlineIconDefinition[] = []
  let selected = 0
  let start = 0
  let dismissedAt = -1
  let lastQuery = ''

  const close = (): void => {
    items = []
    if (container) container.style.display = 'none'
  }
  const choose = (view: EditorView, index: number): void => {
    const item = items[index]
    if (!item) return
    const node = view.state.schema.nodes.inlineIcon.create({ family: item.family, name: item.name, color: null })
    view.dispatch(view.state.tr.replaceWith(start, view.state.selection.from, node).scrollIntoView())
    close()
    view.focus()
  }
  const render = (view: EditorView): void => {
    if (!root || !container || !items.length) return
    const rect = view.coordsAtPos(view.state.selection.from)
    container.style.display = 'block'
    container.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - 260))}px`
    container.style.top = `${Math.max(8, Math.min(rect.bottom + 4, window.innerHeight - 300))}px`
    root.render(<IconSuggestionList key={lastQuery} items={items} selected={selected} onChoose={(index) => choose(view, index)} />)
  }
  return new Plugin({
    props: {
      handleKeyDown(view, event) {
        if (!items.length) return false
        if (event.key === 'Escape') { dismissedAt = start; close(); return true }
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          selected = (selected + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
          render(view); return true
        }
        if (event.key === 'Enter' || event.key === 'Tab') { choose(view, selected); return true }
        return false
      }
    },
    view(view) {
      container = document.createElement('div')
      container.style.cssText = 'position:fixed;z-index:10000;display:none'
      document.body.appendChild(container)
      root = createRoot(container)
      return {
        update(view) {
          const { selection } = view.state
          const { $from } = selection
          if (isEditingIcon(view.state) || !view.hasFocus() || !selection.empty || $from.parent.type.spec.code || $from.marks().some(mark => mark.type.spec.code)) { close(); return }
          const before = $from.parent.textBetween(0, $from.parentOffset, '\n', '\ufffc')
          const match = /:([a-zA-Z0-9-]*)$/.exec(before)
          if (!match) { dismissedAt = -1; close(); return }
          start = selection.from - match[1].length - 1
          const preceding = before.slice(0, match.index)
          const afterIcon = preceding.endsWith('\ufffc') && view.state.doc.resolve(start).nodeBefore?.type.name === 'inlineIcon'
          if (preceding && !/\s$/.test(preceding) && !afterIcon) { dismissedAt = -1; close(); return }
          if (start === dismissedAt) { close(); return }
          const query = match[1].toLowerCase()
          if (lastQuery !== query) { selected = 0; lastQuery = query }
          items = FONT_AWESOME_ICONS.filter(icon => icon.name.includes(query))
          if (!items.length) { close(); return }
          render(view)
        },
        destroy() { root?.unmount(); container?.remove(); root = null; container = null }
      }
    }
  })
}
