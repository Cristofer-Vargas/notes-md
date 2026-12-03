import { Extension } from '@tiptap/core'
import { Plugin, TextSelection } from '@tiptap/pm/state'
import { isInTable } from '@tiptap/pm/tables'
import type { EditorView } from '@tiptap/pm/view'

export const TAB_INDENT = '    '

type IndentAction = 'indent' | 'outdent'

export function tabIndentAction(event: KeyboardEvent): IndentAction | null {
  if (event.key !== 'Tab' || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return null
  return event.shiftKey ? 'outdent' : 'indent'
}

export function findOutdentRange(text: string, cursor: number): { from: number; to: number } | null {
  const lineStart = cursor === 0 ? 0 : text.lastIndexOf('\n', cursor - 1) + 1
  const nearby = text.slice(lineStart, cursor).match(/(?:\t|[ \u00a0]{4})$/)?.[0]
  if (nearby) return { from: cursor - nearby.length, to: cursor }

  const leading = text.slice(lineStart).match(/^(?:\t|[ \u00a0]{1,4})/)?.[0]
  return leading ? { from: lineStart, to: lineStart + leading.length } : null
}

function editIndent(view: EditorView, action: IndentAction): boolean {
  const { state, editable, composing } = view
  const { selection, tr } = state
  const { $from } = selection
  if (!editable || composing || !(selection instanceof TextSelection) || !$from.parent.isTextblock) return false

  if (action === 'outdent') {
    const text = $from.parent.textBetween(0, $from.parent.content.size, '', (node) =>
      node.type.name === 'hardBreak' ? '\n' : '\ufffc'
    )
    const range = findOutdentRange(text, $from.parentOffset)
    if (!range) return false
    tr.delete($from.start() + range.from, $from.start() + range.to)
  } else {
    // Non-breaking spaces keep text indentation visible across Markdown saves.
    const indent = $from.parent.type.spec.code ? TAB_INDENT : TAB_INDENT.replaceAll(' ', '\u00a0')
    tr.insertText(indent, selection.from)
  }

  tr.setSelection(TextSelection.create(tr.doc, tr.mapping.map(selection.anchor), tr.mapping.map(selection.head)))
  view.dispatch(tr.scrollIntoView())
  return true
}

export const TabIndent = Extension.create({
  name: 'tabIndent',
  // Give autocomplete, list nesting, and table navigation the first chance to handle Tab.
  priority: 10,

  addKeyboardShortcuts() {
    return {
      Tab: () => editIndent(this.editor.view, 'indent')
    }
  },

  addProseMirrorPlugins() {
    return [new Plugin({
      props: {
        handleDOMEvents: {
          keydown(view, event) {
            const action = tabIndentAction(event)
            if (!action) return false
            const inCode = view.state.selection.$from.parent.type.spec.code
            // Text outdent takes priority over lifting a list item. Tables keep their cell navigation.
            if (!inCode && (action === 'indent' || isInTable(view.state))) return false
            if (!editIndent(view, action)) return false
            event.preventDefault()
            return true
          }
        }
      }
    })]
  }
})
