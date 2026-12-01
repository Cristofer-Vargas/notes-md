import { useEffect, useState } from 'react'
import Image from '@tiptap/extension-image'
import { defaultMarkdownSerializer, type MarkdownSerializerState } from '@tiptap/pm/markdown'
import type { Node } from '@tiptap/pm/model'
import { NodeSelection, Plugin } from '@tiptap/pm/state'
import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react'
import { ImageOff } from 'lucide-react'
import { normalizeNoteImageWidth, noteImageMarkdown, noteImageWidthMarker, resolveNoteImagePath } from '../../../../../shared/noteImages'
import { useNotification } from '../../notifications/NotificationProvider'
import { NoteImageContextMenu } from '../NoteImageContextMenu'

interface ImageContext {
  vaultPath: string
  notePath: string | null
}

interface NoteImageOptions {
  inline: boolean
  allowBase64: boolean
  HTMLAttributes: Record<string, unknown>
  getImageContext: () => ImageContext | null
}

function NoteImageView({ node, extension, selected, editor, getPos, updateAttributes, deleteNode }: NodeViewProps): JSX.Element {
  const { src, alt, title } = node.attrs as { src: string; alt: string | null; title: string | null }
  const maxWidth = normalizeNoteImageWidth(node.attrs.maxWidth)
  const context = (extension.options as NoteImageOptions).getImageContext()
  const vaultPath = context?.vaultPath
  const notePath = context?.notePath
  const external = /^(?:https?:)?\/\//i.test(src)
  const relativePath = notePath && !external ? resolveNoteImagePath(notePath, src) : null
  const [loaded, setLoaded] = useState<{ path: string; url: string | null } | null>(null)
  const [broken, setBroken] = useState<string | null>(null)
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)
  const notify = useNotification()
  const key = relativePath && vaultPath ? JSON.stringify([vaultPath, relativePath]) : null

  useEffect(() => {
    if (!key || !vaultPath || !relativePath) return
    let disposed = false
    let objectUrl: string | null = null
    const read = async (): Promise<void> => {
      try {
        const image = await window.electronAPI.readNoteImage(vaultPath, relativePath)
        if (disposed) return
        if (image) objectUrl = URL.createObjectURL(new Blob([new Uint8Array(image.bytes)], { type: image.mime }))
        setLoaded({ path: key, url: objectUrl })
      } catch {
        if (!disposed) setLoaded({ path: key, url: null })
      }
    }
    void read()
    return () => {
      disposed = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [key, vaultPath, relativePath])

  const url = external ? src : loaded?.path === key ? loaded.url : null
  const pending = Boolean(key && loaded?.path !== key)
  const name = alt || relativePath?.split('/').pop() || 'Imagem'
  const reportError = (message: string): void => notify({ title: 'Imagem', message })
  const preview = relativePath && vaultPath && url && broken !== url
    ? () => {
        void window.electronAPI.openImageWindow(vaultPath, relativePath, relativePath.split('/').pop() ?? name)
          .catch(() => reportError('Não foi possível abrir o visualizador.'))
      }
    : external
      ? () => {
          const address = src.startsWith('//') ? `https:${src}` : src
          void window.electronAPI.openExternal(address).catch(() => reportError('Não foi possível abrir o endereço.'))
        }
      : undefined

  return (
    <NodeViewWrapper
      data-note-image-block
      className={`my-3 w-full min-w-0 ${selected ? 'outline outline-1 outline-accent' : ''}`}
      style={{ maxWidth: `${maxWidth}%` }}
      contentEditable={false}
      onContextMenu={(event: React.MouseEvent) => {
        if (!editor.isEditable) return
        const position = getPos()
        if (typeof position !== 'number') return
        event.preventDefault()
        event.stopPropagation()
        editor.commands.setNodeSelection(position)
        setMenu({ x: event.clientX, y: event.clientY })
      }}
    >
      {url && broken !== url ? (
        <img src={url} alt={alt ?? ''} title={title ?? undefined} loading="lazy" className="h-auto w-full" onError={() => setBroken(url)} />
      ) : (
        <span role="status" className="inline-flex max-w-full items-center gap-2 rounded-sm border border-surface-border px-2 py-1 text-xs text-content-muted">
          <ImageOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="break-all">{pending ? 'Carregando imagem…' : alt ? `Imagem indisponível · ${alt}` : 'Imagem indisponível'}</span>
        </span>
      )}
      {menu && (
        <NoteImageContextMenu
          position={menu}
          name={name}
          alt={alt ?? ''}
          maxWidth={maxWidth}
          previewLabel={external ? 'Abrir no navegador' : 'Visualizar imagem'}
          onPreview={preview}
          onSaveAlt={(text) => updateAttributes({ alt: text || null })}
          onSaveWidth={(width) => updateAttributes({ maxWidth: width })}
          onCopy={src ? () => {
            const destination = src.replace(/[()]/g, '\\$&').replace(/\s/g, encodeURIComponent)
            void navigator.clipboard.writeText(noteImageMarkdown(destination, alt ?? '', title, maxWidth))
              .catch(() => reportError('Não foi possível copiar o Markdown.'))
          } : undefined}
          onRemove={deleteNode}
          onClose={(restoreFocus) => {
            setMenu(null)
            if (restoreFocus && !editor.isDestroyed) editor.view.focus()
          }}
        />
      )}
    </NodeViewWrapper>
  )
}

export const NoteImage = Image.extend<NoteImageOptions>({
  addOptions() {
    return { ...this.parent?.(), inline: false, allowBase64: false, HTMLAttributes: {}, getImageContext: () => null }
  },
  addAttributes() {
    return {
      ...this.parent?.(),
      maxWidth: {
        default: 100,
        parseHTML: (element) => normalizeNoteImageWidth(element.getAttribute('data-image-width')),
        renderHTML: (attributes) => {
          const width = normalizeNoteImageWidth(attributes.maxWidth)
          return width < 100 ? { 'data-image-width': String(width) } : {}
        }
      }
    }
  },
  addNodeView() {
    return ReactNodeViewRenderer(NoteImageView)
  },
  addProseMirrorPlugins() {
    return [new Plugin({
      props: {
        handleDOMEvents: {
          keydown(view, event) {
            if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return false
            const selection = view.state.selection
            if (!view.editable || !(selection instanceof NodeSelection) || selection.node.type.name !== 'image') return false
            const wrapper = view.nodeDOM(selection.from)
            if (!(wrapper instanceof HTMLElement)) return false
            const image = wrapper.matches('[data-note-image-block]')
              ? wrapper
              : wrapper.querySelector<HTMLElement>('[data-note-image-block]')
            if (!image) return false
            const bounds = image.getBoundingClientRect()
            event.preventDefault()
            image.dispatchEvent(new MouseEvent('contextmenu', {
              bubbles: true,
              cancelable: true,
              clientX: bounds.left + 8,
              clientY: Math.min(bounds.bottom, bounds.top + 28)
            }))
            return true
          }
        }
      }
    })]
  },
  addStorage() {
    return {
      markdown: {
        serialize(state: MarkdownSerializerState, node: Node, parent: Node, index: number) {
          defaultMarkdownSerializer.nodes.image(state, node, parent, index)
          state.write(noteImageWidthMarker(node.attrs.maxWidth))
          state.closeBlock(node)
        },
        parse: {
          updateDOM(root: HTMLElement) {
            for (const image of root.querySelectorAll('img')) {
              const comment = image.nextSibling
              if (comment?.nodeType !== globalThis.Node.COMMENT_NODE) continue
              const match = /^\s*notes-md:image-width=(\d{1,3})%\s*$/.exec(comment.textContent ?? '')
              if (!match) continue
              image.setAttribute('data-image-width', String(normalizeNoteImageWidth(match[1])))
              comment.remove()
            }
          }
        }
      }
    }
  }
})
