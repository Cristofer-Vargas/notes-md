import { describe, expect, it } from 'vitest'
import { Schema } from '@tiptap/pm/model'
import { EditorState, NodeSelection, TextSelection } from '@tiptap/pm/state'
import { DecorationSet, type EditorView } from '@tiptap/pm/view'
import { iconEditingPlugin } from '../InlineIconExtension'

const schema = new Schema({ nodes: {
  doc: { content: 'paragraph+' },
  paragraph: { content: 'inline*' },
  text: { group: 'inline' },
  inlineIcon: { inline: true, group: 'inline', atom: true, attrs: { family: {}, name: {}, color: { default: null } } }
} })

describe('edição de ícones', () => {
  it.each(['ArrowRight', 'ArrowLeft'])('abre o código com %s e restaura o ícone e sua cor', (key) => {
    const icon = schema.nodes.inlineIcon.create({ family: 'font-awesome', name: 'git', color: '#123456' })
    const doc = schema.nodes.doc.create(null, schema.nodes.paragraph.create(null, [schema.text('a'), icon, schema.text('b')]))
    const plugin = iconEditingPlugin()
    let state = EditorState.create({ doc, plugins: [plugin], selection: TextSelection.create(doc, key === 'ArrowRight' ? 2 : 3) })
    const view = { editable: true, get state() { return state }, dispatch(tr) { state = state.apply(tr) }, focus() {} } as EditorView
    expect(plugin.props.handleKeyDown!.call(plugin, view, { key, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false } as KeyboardEvent)).toBe(true)
    expect(state.doc.textContent).toBe('a:git:b')
    state = state.apply(state.tr.setSelection(TextSelection.create(state.doc, 1)))
    expect(state.doc.firstChild?.child(1).attrs).toMatchObject({ name: 'git', color: '#123456' })
  })

  it('destaca ícones selecionados junto com o texto', () => {
    const icon = schema.nodes.inlineIcon.create({ family: 'font-awesome', name: 'git', color: null })
    const doc = schema.nodes.doc.create(null, schema.nodes.paragraph.create(null, [schema.text('a'), icon, schema.text('b')]))
    const plugin = iconEditingPlugin()
    const state = EditorState.create({ doc, plugins: [plugin], selection: TextSelection.create(doc, 1, 4) })
    const decorations = plugin.props.decorations!.call(plugin, state)
    expect((decorations as DecorationSet).find(2, 3)).toHaveLength(1)
  })

  it('abre um ícone selecionado com uma seta', () => {
    const icon = schema.nodes.inlineIcon.create({ family: 'font-awesome', name: 'git', color: null })
    const doc = schema.nodes.doc.create(null, schema.nodes.paragraph.create(null, [schema.text('a'), icon, schema.text('b')]))
    const plugin = iconEditingPlugin()
    let state = EditorState.create({ doc, plugins: [plugin], selection: NodeSelection.create(doc, 2) })
    const view = { editable: true, get state() { return state }, dispatch(tr) { state = state.apply(tr) }, focus() {} } as EditorView
    expect(plugin.props.handleKeyDown!.call(plugin, view, { key: 'ArrowRight', shiftKey: false, ctrlKey: false, altKey: false, metaKey: false } as KeyboardEvent)).toBe(true)
    expect(state.doc.textContent).toBe('a:git:b')
  })

})
