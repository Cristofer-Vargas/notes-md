import fs from 'node:fs/promises'
import path from 'node:path'
import {
  MAX_NOTE_IMAGE_BYTES, NOTE_IMAGE_TYPES, normalizeImageFolder,
  type NoteImageImportResult
} from '../shared/noteImages'

function isInVault(root: string, target: string): boolean {
  const relative = path.relative(root, target)
  return relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative)
}

async function getImageFolder(vaultPath: string, folder: string): Promise<string> {
  const relative = normalizeImageFolder(folder)
  if (!relative) throw new Error('Escolha uma pasta relativa dentro do cofre.')
  const root = await fs.realpath(vaultPath)
  let directory = root
  // Check each existing directory before creating any child so a junction cannot redirect writes.
  for (const segment of relative.split('/')) {
    const target = path.join(directory, segment)
    try {
      await fs.mkdir(target)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
    }
    directory = await fs.realpath(target)
    if (!isInVault(root, directory) || !(await fs.stat(directory)).isDirectory()) {
      throw new Error('A pasta de imagens precisa estar dentro do cofre.')
    }
  }
  return directory
}

function matchesFormat(bytes: Buffer, mime: string): boolean {
  const ascii = (start: number, end: number): string => bytes.toString('ascii', start, end)
  switch (mime) {
    case 'image/png': return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    case 'image/jpeg': return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
    case 'image/gif': return ['GIF87a', 'GIF89a'].includes(ascii(0, 6))
    case 'image/webp': return ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP'
    case 'image/bmp': return ascii(0, 2) === 'BM'
    default: return false
  }
}

function imageType(name: string): string | undefined {
  const extension = path.extname(name).slice(1).toLowerCase()
  return Object.hasOwn(NOTE_IMAGE_TYPES, extension) ? NOTE_IMAGE_TYPES[extension] : undefined
}

export async function readImageSource(filePath: string): Promise<Uint8Array> {
  const stat = await fs.stat(filePath)
  if (!stat.isFile()) throw new Error('Arquivo inválido.')
  if (stat.size > MAX_NOTE_IMAGE_BYTES) throw new Error('A imagem excede 25 MB.')
  return fs.readFile(filePath)
}

export async function importNoteImages(
  vaultPath: string,
  folder: string,
  sources: { name: string; read: () => Promise<Uint8Array> }[]
): Promise<NoteImageImportResult[]> {
  if (!sources.length) return []
  const directory = await getImageFolder(vaultPath, folder)
  const root = await fs.realpath(vaultPath)
  const result: NoteImageImportResult[] = []

  for (const source of sources) {
    const name = path.basename(source.name.replace(/\\/g, '/'))
    try {
      const mime = imageType(name)
      if (!mime) throw new Error('Formato de imagem não suportado.')
      const bytes = Buffer.from(await source.read())
      if (bytes.length > MAX_NOTE_IMAGE_BYTES) throw new Error('A imagem excede 25 MB.')
      if (!matchesFormat(bytes, mime)) throw new Error('O conteúdo não corresponde ao formato da imagem.')

      const { name: stem, ext } = path.parse(name)
      const safeStem = stem.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').replace(/[. ]+$/, '').slice(0, 160) || 'Imagem'
      const fileStem = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(safeStem) ? `_${safeStem}` : safeStem
      for (let suffix = 1; ; suffix++) {
        const candidate = path.join(directory, `${fileStem}${suffix === 1 ? '' : ` (${suffix})`}${ext.toLowerCase()}`)
        let handle
        try {
          handle = await fs.open(candidate, 'wx')
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code === 'EEXIST') continue
          throw error
        }
        try {
          await handle.writeFile(bytes)
          await handle.close()
        } catch (error) {
          await handle.close().catch(() => {})
          await fs.unlink(candidate).catch(() => {})
          throw error
        }
        result.push({ name, relativePath: path.relative(root, candidate).split(path.sep).join('/') })
        break
      }
    } catch (error) {
      const message = error instanceof Error && !('code' in error) ? error.message : 'Não foi possível copiar o arquivo.'
      result.push({ name, error: message })
    }
  }
  return result
}

export async function readNoteImage(vaultPath: string, relativePath: string): Promise<{ mime: string; bytes: Uint8Array } | null> {
  const mime = imageType(relativePath)
  if (!mime || !normalizeImageFolder(relativePath)) return null
  try {
    const root = await fs.realpath(vaultPath)
    const target = await fs.realpath(path.resolve(root, relativePath))
    if (!isInVault(root, target)) return null
    return { mime, bytes: await readImageSource(target) }
  } catch {
    return null
  }
}
