import React from 'react'
import { Node, mergeAttributes } from '@tiptap/core'
import { NodeSelection, Plugin, PluginKey, TextSelection } from '@tiptap/pm/state'
import type { Node as ProseMirrorNode } from '@tiptap/pm/model'
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view'
import { ReactNodeViewRenderer, NodeViewWrapper, type NodeViewProps } from '@tiptap/react'
import { iconSuggestionPlugin } from './iconSuggestion'
import { findInlineIcon } from '../inlineIconCatalog'
import { createInlineIconHtml, isValidInlineIconColor, parseInlineIconShortcode, serializeInlineIconShortcode } from './inlineIconShortcode'

interface MarkdownInlineState {
  src: string
  pos: number
  push: (type: string, tag: string, nesting: -1 | 0 | 1) => { content: string }
}

interface MarkdownItLike {
  inline: {
    ruler: {
      before: (beforeName: string, ruleName: string, rule: (state: MarkdownInlineState, silent: boolean) => boolean) => void
    }
  }
}

const configuredMarkdownInstances = new WeakSet<MarkdownItLike>()

export function setupInlineIconMarkdownParser(markdownIt: MarkdownItLike): void {
  if (configuredMarkdownInstances.has(markdownIt)) return
  configuredMarkdownInstances.add(markdownIt)

  markdownIt.inline.ruler.before('text', 'notes-md-inline-icon', (state, silent) => {
    const parsed = parseInlineIconShortcode(state.src.slice(state.pos))
    if (!parsed || !findInlineIcon(parsed.family, parsed.name)) return false
    if (!silent) {
      const token = state.push('html_inline', '', 0)
      token.content = createInlineIconHtml(parsed)
    }
    state.pos += parsed.length
    return true
  })
}

interface IconEditRange {
  from: number
  to: number
  family: string
  color: string | null
}

const iconEditingKey = new PluginKey<IconEditRange | null>('inlineIconEditing')

function editIcon(view: EditorView, position: number, node: ProseMirrorNode, fromRight: boolean): void {
  const family = String(node.attrs.family || 'font-awesome')
  const name = String(node.attrs.name || 'unknown')
  const color = isValidInlineIconColor(node.attrs.color) ? node.attrs.color : null
  const shortcode = `:${name}:`
  const tr = view.state.tr.replaceWith(position, position + node.nodeSize, view.state.schema.text(shortcode, node.marks))
  tr.setSelection(TextSelection.create(tr.doc, position + (fromRight ? shortcode.length - 1 : 1)))
  tr.setMeta(iconEditingKey, { from: position, to: position + shortcode.length, family, color })
  view.dispatch(tr)
  view.focus()
}

export function iconEditingPlugin(): Plugin {
  return new Plugin<IconEditRange | null>({
    key: iconEditingKey,
    props: {
      decorations(state) {
        const { from, to, empty } = state.selection
        if (empty) return DecorationSet.empty
        const decorations: Decoration[] = []
        state.doc.nodesBetween(from, to, (node, pos) => {
          if (node.type.name === 'inlineIcon' && pos >= from && pos + node.nodeSize <= to) {
            decorations.push(Decoration.node(pos, pos + node.nodeSize, { class: 'inline-icon-selected' }))
          }
        })
        return DecorationSet.create(state.doc, decorations)
      },
      handleClickOn(view, _pos, node, nodePos, event, direct) {
        if (!view.editable || !direct || node.type.name !== 'inlineIcon' || event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return false
        const selection = view.state.selection
        if (!selection.empty && !(selection instanceof NodeSelection)) return false
        editIcon(view, nodePos, node, true)
        return true
      },
      handleKeyDown(view, event) {
        if (!view.editable || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return false
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return false
        if (iconEditingKey.getState(view.state)) return false
        const selection = view.state.selection
        if (selection instanceof NodeSelection && selection.node.type.name === 'inlineIcon') {
          editIcon(view, selection.from, selection.node, event.key === 'ArrowLeft')
          return true
        }
        if (!selection.empty) return false
        const { $from } = selection
        const fromRight = event.key === 'ArrowLeft'
        const node = fromRight ? $from.nodeBefore : $from.nodeAfter
        if (!node || node.type.name !== 'inlineIcon') return false
        editIcon(view, fromRight ? $from.pos - node.nodeSize : $from.pos, node, fromRight)
        return true
      }
    },
    state: {
      init: () => null,
      apply(tr, range) {
        const action = tr.getMeta(iconEditingKey) as IconEditRange | null | undefined
        if (action !== undefined) return action
        if (!range) return null
        const from = tr.mapping.map(range.from, -1)
        const to = tr.mapping.map(range.to, 1)
        return from <= to ? { ...range, from, to } : null
      }
    },
    appendTransaction(_transactions, _oldState, state) {
      const range = iconEditingKey.getState(state)
      if (!range) return null
      const { from, to } = state.selection
      if (from >= range.from && to <= range.to) return null
      const text = state.doc.textBetween(range.from, range.to, '\n', '\ufffc')
      const short = /^:([a-z0-9-]+):$/.exec(text)
      const parsed = parseInlineIconShortcode(text)
      const attrs = short && range.family === 'font-awesome' && findInlineIcon('font-awesome', short[1])
        ? { family: range.family, name: short[1], color: range.color }
        : parsed && parsed.length === text.length && findInlineIcon(parsed.family, parsed.name) ? { family: parsed.family, name: parsed.name, color: parsed.color } : null
      const tr = state.tr.setMeta(iconEditingKey, null)
      if (attrs && state.doc.resolve(range.from).sameParent(state.doc.resolve(range.to))) {
        tr.replaceWith(range.from, range.to, state.schema.nodes.inlineIcon.create(attrs))
      }
      return tr
    }
  })
}

const InlineIconView: React.FC<NodeViewProps> = ({ node }) => {
  const family = String(node.attrs.family || 'font-awesome')
  const name = String(node.attrs.name || 'unknown')
  const color = isValidInlineIconColor(node.attrs.color) ? node.attrs.color : undefined
  const definition = findInlineIcon(family, name)
  const Icon = definition?.Icon
  const label = definition?.label ?? `${family}/${name}`

  return (
    <NodeViewWrapper
      as="span"
      contentEditable={false}
      role="img"
      aria-label={`Ícone: ${label}`}
      title={`${label} — clique para editar o código`}
      className="mx-0.5 inline-flex h-[1em] w-[1em] items-center justify-center align-[-0.12em] text-content-primary"
      style={color ? { color } : undefined}
    >
      {Icon
        ? <Icon aria-hidden="true" focusable="false" size="1em" />
        : <span aria-hidden="true" className="text-[0.8em] font-semibold">?</span>}
    </NodeViewWrapper>
  )
}

export const InlineIcon = Node.create({
  name: 'inlineIcon',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      family: {
        default: 'font-awesome',
        parseHTML: (element: HTMLElement) => element.getAttribute('data-icon-family') || 'font-awesome',
        renderHTML: () => ({})
      },
      name: {
        default: 'unknown',
        parseHTML: (element: HTMLElement) => element.getAttribute('data-icon-name') || 'unknown',
        renderHTML: () => ({})
      },
      color: {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute('data-icon-color'),
        renderHTML: () => ({})
      }
    }
  },

  parseHTML() {
    return [{ tag: 'span[data-notes-md-icon="true"]' }]
  },

  renderHTML({ node, HTMLAttributes }) {
    const family = String(node.attrs.family || 'font-awesome')
    const name = String(node.attrs.name || 'unknown')
    const color = isValidInlineIconColor(node.attrs.color) ? node.attrs.color : null
    return ['span', mergeAttributes(HTMLAttributes, {
      'data-notes-md-icon': 'true',
      'data-icon-family': family,
      'data-icon-name': name,
      ...(color ? { 'data-icon-color': color } : {})
    })]
  },

  renderText({ node }) {
    return serializeInlineIconShortcode(String(node.attrs.name || 'unknown'), node.attrs.color)
  },

  addProseMirrorPlugins() {
    return [iconEditingPlugin(), iconSuggestionPlugin((state) => Boolean(iconEditingKey.getState(state)))]
  },

  addNodeView() {
    return ReactNodeViewRenderer(InlineIconView)
  },

  addStorage() {
    return {
      markdown: {
        serialize(state: { write: (value: string) => void }, node: { attrs: { family?: string; name?: string; color?: string | null } }) {
          state.write(serializeInlineIconShortcode(String(node.attrs.name || 'unknown'), node.attrs.color))
        },
        parse: {
          setup(markdownIt: MarkdownItLike) {
            setupInlineIconMarkdownParser(markdownIt)
          }
        }
      }
    }
  }
})
