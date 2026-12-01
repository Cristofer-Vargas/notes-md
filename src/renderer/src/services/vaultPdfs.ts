import type { VaultFileEntry } from '../../../preload/index.d'

export function indexVaultPdfs(tree: VaultFileEntry[]): Map<string, VaultFileEntry> {
  const pdfs = new Map<string, VaultFileEntry>()
  const visit = (entries: VaultFileEntry[]): void => {
    for (const entry of entries) {
      if (entry.isDirectory) {
        if (entry.children) visit(entry.children)
      } else if (entry.extension === 'pdf') {
        pdfs.set(entry.relativePath, entry)
      }
    }
  }
  visit(tree)
  return pdfs
}
