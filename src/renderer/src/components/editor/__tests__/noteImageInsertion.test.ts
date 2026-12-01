import { describe, expect, it } from 'vitest'
import { insertImageBlocks, mapSourceImagePosition } from '../noteImageInsertion'

describe('inserção de imagens no Markdown', () => {
  it('insere várias imagens em blocos no ponto original sem descartar texto', () => {
    const result = insertImageBlocks('antes\r\ndepois', 5, ['![A](a.png)', '![B](b.png)'])
    expect(result.value).toBe('antes\r\n\r\n![A](a.png)\r\n\r\n![B](b.png)\r\n\r\ndepois')
    expect(result.value.slice(result.cursor)).toBe('\r\n\r\ndepois')
  })

  it('acompanha alterações antes do cursor enquanto a importação está em andamento', () => {
    expect(mapSourceImagePosition('um dois', 'um três dois', 3)).toBe(8)
    expect(mapSourceImagePosition('um dois', 'um', 5)).toBe(2)
    expect(mapSourceImagePosition('um dois', 'um três', 1)).toBe(1)
  })
})
