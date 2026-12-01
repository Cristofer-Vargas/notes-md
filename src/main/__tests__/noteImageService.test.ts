import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_IMAGE_FOLDER, noteImageSource, normalizeImageFolder, resolveNoteImagePath } from '../../shared/noteImages'
import { importNoteImages, readNoteImage } from '../noteImageService'
import { moveVaultEntry } from '../vaultService'

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jERsAAAAASUVORK5CYII=', 'base64')

describe('imagens nas notas', () => {
  let root: string
  let vault: string

  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), 'notes-md-image-'))
    vault = path.join(root, 'cofre')
    await fs.mkdir(vault)
  })
  afterEach(async () => { await fs.rm(root, { recursive: true, force: true }) })

  it('copia na ordem recebida sem substituir arquivos e reporta erros por imagem', async () => {
    const name = 'Gráfico (ação).PNG'
    const sources = [{ name, read: async () => png }, { name: 'inválida.png', read: async () => Buffer.from('texto') }]
    const first = await importNoteImages(vault, DEFAULT_IMAGE_FOLDER, sources)
    const second = await importNoteImages(vault, DEFAULT_IMAGE_FOLDER, sources.slice(0, 1))
    expect(first).toEqual([
      { name, relativePath: '.notes-md/images/Gráfico (ação).png' },
      { name: 'inválida.png', error: 'O conteúdo não corresponde ao formato da imagem.' }
    ])
    expect(second).toEqual([{ name, relativePath: '.notes-md/images/Gráfico (ação) (2).png' }])
    expect(await readNoteImage(vault, '.notes-md/images/Gráfico (ação).png')).toEqual({ mime: 'image/png', bytes: png })

    const [custom] = await importNoteImages(vault, 'Anexos/Imagens', sources.slice(0, 1))
    expect(custom).toEqual({ name, relativePath: 'Anexos/Imagens/Gráfico (ação).png' })
    expect(await readNoteImage(vault, '.notes-md/images/Gráfico (ação).png')).not.toBeNull()
  })

  it('rejeita caminhos absolutos e relativos que saem do cofre', async () => {
    const source = [{ name: 'imagem.png', read: async () => png }]
    expect(normalizeImageFolder('Anexos\\Imagens')).toBe('Anexos/Imagens')
    for (const invalid of ['../externo', '/externo', 'C:\\externo']) {
      await expect(importNoteImages(vault, invalid, source)).rejects.toThrow()
    }
  })

  it('rejeita links de diretório que apontam para fora do cofre', async ({ skip }) => {
    const outside = path.join(root, 'externo')
    const link = path.join(vault, 'atalho')
    await fs.mkdir(outside)
    await fs.writeFile(path.join(outside, 'imagem.png'), png)
    const source = [{ name: 'imagem.png', read: async () => png }]
    try {
      await fs.symlink(outside, link, 'junction')
    } catch (error) {
      // Some Windows execution environments disallow creating reparse points.
      if (['EPERM', 'EACCES'].includes((error as NodeJS.ErrnoException).code ?? '')) skip()
      throw error
    }
    await expect(importNoteImages(vault, 'atalho/imagens', source)).rejects.toThrow()
    expect(await readNoteImage(vault, 'atalho/imagem.png')).toBeNull()
    expect(await fs.readdir(outside)).toEqual(['imagem.png'])
  })

  it('preserva o vínculo ao mover uma nota e não altera exemplos em código ou URLs', async () => {
    const asset = '.notes-md/images/Gráfico (ação).png'
    const source = noteImageSource('Estudos/Aula.md', asset)
    expect(source).toBe('../.notes-md/images/Gr%C3%A1fico%20%28a%C3%A7%C3%A3o%29.png')
    expect(resolveNoteImagePath('Estudos/Aula.md', source)).toBe(asset)
    expect(resolveNoteImagePath('Estudos/Aula.md', '../../fora.png')).toBeNull()
    const markup = `![Diagrama](${source})`
    const content = `${markup}<!-- notes-md:image-width=50% -->\n\n\`${markup}\`\n\n![Remota](https://example.com/imagem.png)\n`
    await fs.mkdir(path.join(vault, 'Estudos'))
    await fs.writeFile(path.join(vault, 'Estudos', 'Aula.md'), content)
    const moved = await moveVaultEntry(vault, 'Estudos/Aula.md', 'Arquivo/2026')
    expect(moved).toEqual({ newRelativePath: 'Arquivo/2026/Aula.md' })
    expect(await fs.readFile(path.join(vault, moved.newRelativePath), 'utf8')).toBe(
      content.replace(markup, `![Diagrama](../${source})`)
    )
  })

  it('mantém caminhos relativos para imagens que se movem com a pasta da nota', async () => {
    await fs.mkdir(path.join(vault, 'Estudos'))
    const content = '![Local](imagem.png)\n\n![Cofre](../.notes-md/images/externa.png)'
    await fs.writeFile(path.join(vault, 'Estudos', 'Aula.md'), content)
    await fs.writeFile(path.join(vault, 'Estudos', 'imagem.png'), png)
    await moveVaultEntry(vault, 'Estudos', 'Arquivo')
    expect(await fs.readFile(path.join(vault, 'Arquivo', 'Estudos', 'Aula.md'), 'utf8')).toBe(
      content.replace('../.notes-md', '../../.notes-md')
    )
  })
})
