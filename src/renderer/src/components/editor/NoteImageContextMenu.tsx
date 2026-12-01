import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { Copy, Image, MoveHorizontal, Pencil, Unlink } from 'lucide-react'
import { Button, Input } from '../ui'
import { SelectionButton } from '../ui/SelectionButton'
import { useContextMenuPosition } from '../ui/useContextMenuPosition'

interface NoteImageContextMenuProps {
  position: { x: number; y: number }
  name: string
  alt: string
  maxWidth: number
  previewLabel: string
  onPreview?: () => void
  onSaveAlt: (text: string) => void
  onSaveWidth: (width: number) => void
  onCopy?: () => void
  onRemove: () => void
  onClose: (restoreFocus: boolean) => void
}

export function NoteImageContextMenu({
  position, name, alt, maxWidth, previewLabel, onPreview, onSaveAlt, onSaveWidth, onCopy, onRemove, onClose
}: NoteImageContextMenuProps): JSX.Element {
  const menuRef = useRef<HTMLDivElement>(null)
  const inputId = useId()
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const [editField, setEditField] = useState<'alt' | 'width' | null>(null)
  const [draft, setDraft] = useState('')
  const fieldLabel = editField === 'width' ? 'Largura máxima (%)' : 'Texto alternativo'

  useContextMenuPosition(menuRef, position)

  useEffect(() => {
    const onPointerDown = (event: PointerEvent): void => {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) {
        closeRef.current(false)
      }
    }
    window.addEventListener('pointerdown', onPointerDown, true)
    return () => window.removeEventListener('pointerdown', onPointerDown, true)
  }, [])

  useEffect(() => {
    const target = editField ? 'input' : 'button:not(:disabled)'
    menuRef.current?.querySelector<HTMLElement>(target)?.focus({ preventScroll: true })
  }, [editField, position])

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      onClose(true)
      return
    }
    if (editField || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))
    if (!items.length) return
    const current = items.indexOf(document.activeElement as HTMLButtonElement)
    const delta = event.key === 'ArrowDown' ? 1 : -1
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (current + delta + items.length) % items.length
    event.preventDefault()
    event.stopPropagation()
    items[next].focus()
  }

  const rowClass = 'flex w-full items-center gap-2 rounded-sm px-2.5 py-1.5 text-left text-xs text-content-primary hover:bg-surface-secondary'
  const run = (action: () => void): void => {
    onClose(true)
    action()
  }

  return createPortal(
    <div
      ref={menuRef}
      role={editField ? 'dialog' : 'menu'}
      aria-label={editField ? fieldLabel : 'Ações da imagem'}
      className="app-context-menu fixed z-[150] w-56 overflow-y-auto border border-surface-border bg-surface-bg p-1.5 shadow-xl"
      style={{ left: 8, top: 8 }}
      onContextMenu={(event) => { event.preventDefault(); event.stopPropagation() }}
      onKeyDown={handleKeyDown}
      onBlur={(event) => {
        if (event.relatedTarget instanceof HTMLElement && !event.currentTarget.contains(event.relatedTarget)) onClose(false)
      }}
    >
      {editField ? (
        <form className="space-y-2 p-1.5" onSubmit={(event) => {
          event.preventDefault()
          run(() => {
            if (editField === 'width') onSaveWidth(Number(draft))
            else onSaveAlt(draft.trim())
          })
        }}>
          <label className="block text-xs font-medium text-content-primary" htmlFor={inputId}>{fieldLabel}</label>
          <Input
            id={inputId}
            value={draft}
            type={editField === 'width' ? 'number' : 'text'}
            min={editField === 'width' ? 1 : undefined}
            max={editField === 'width' ? 100 : undefined}
            required={editField === 'width'}
            onChange={(event) => setDraft(event.target.value)}
          />
          <div className="flex justify-end gap-1.5">
            <Button type="button" size="xs" variant="ghost" onClick={() => onClose(true)}>Cancelar</Button>
            <Button type="submit" size="xs" variant="primary">Salvar</Button>
          </div>
        </form>
      ) : (
        <>
          <div className="mb-1 truncate border-b border-surface-border px-2.5 py-1.5 text-[11px] font-semibold text-content-primary" title={name}>
            {name}
          </div>
          {onPreview && (
            <SelectionButton type="button" role="menuitem" className={rowClass} onClick={() => run(onPreview)}>
              <Image className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
              {previewLabel}
            </SelectionButton>
          )}
          <SelectionButton type="button" role="menuitem" className={rowClass} onClick={() => {
            setDraft(String(maxWidth))
            setEditField('width')
          }}>
            <MoveHorizontal className="h-3.5 w-3.5 shrink-0 text-content-muted" aria-hidden="true" />
            <span className="flex-1">Largura máxima</span>
            <span className="tabular-nums text-content-muted">{maxWidth}%</span>
          </SelectionButton>
          <SelectionButton type="button" role="menuitem" className={rowClass} onClick={() => {
            setDraft(alt)
            setEditField('alt')
          }}>
            <Pencil className="h-3.5 w-3.5 shrink-0 text-content-muted" aria-hidden="true" />
            Editar texto alternativo
          </SelectionButton>
          {onCopy && (
            <SelectionButton type="button" role="menuitem" className={rowClass} onClick={() => run(onCopy)}>
              <Copy className="h-3.5 w-3.5 shrink-0 text-content-muted" aria-hidden="true" />
              Copiar Markdown
            </SelectionButton>
          )}
          <SelectionButton type="button" role="menuitem" className={rowClass} onClick={() => run(onRemove)}>
            <Unlink className="h-3.5 w-3.5 shrink-0 text-content-muted" aria-hidden="true" />
            Remover da nota
          </SelectionButton>
        </>
      )}
    </div>,
    document.body
  )
}
