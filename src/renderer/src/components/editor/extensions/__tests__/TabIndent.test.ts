import { describe, expect, it } from 'vitest'
import { findOutdentRange, TAB_INDENT, tabIndentAction } from '../TabIndent'

describe('Shift+Tab', () => {
  it('remove um dos recuos consecutivos imediatamente antes do cursor', () => {
    const indent = TAB_INDENT.replaceAll(' ', '\u00a0')
    const text = `Antes${indent}${indent}Depois`
    const cursor = 5 + indent.length * 2
    expect(findOutdentRange(text, cursor)).toEqual({ from: cursor - indent.length, to: cursor })
  })

  it('remove o recuo inicial da linha atual quando o cursor está no texto', () => {
    const text = '    Primeira\n  Segunda'
    const lineStart = text.indexOf('\n') + 1
    expect(findOutdentRange(text, text.length)).toEqual({ from: lineStart, to: lineStart + 2 })
  })

  it('remove um caractere de tabulação existente', () => {
    expect(findOutdentRange('\tTexto', 6)).toEqual({ from: 0, to: 1 })
  })

  it('preserva espaços comuns entre palavras e recuos de outras linhas', () => {
    expect(findOutdentRange('Antes Depois', 6)).toBeNull()
    expect(findOutdentRange('    Primeira\nSegunda', 13)).toBeNull()
  })

  it('reconhece Shift+Tab e preserva os atalhos com Ctrl ou Alt', () => {
    const tab = (modifiers: Partial<KeyboardEvent> = {}): KeyboardEvent => ({ key: 'Tab', ...modifiers }) as KeyboardEvent
    expect(tabIndentAction(tab())).toBe('indent')
    expect(tabIndentAction(tab({ shiftKey: true }))).toBe('outdent')
    expect(tabIndentAction(tab({ shiftKey: true, ctrlKey: true }))).toBeNull()
    expect(tabIndentAction(tab({ altKey: true }))).toBeNull()
  })
})
