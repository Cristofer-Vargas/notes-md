import { contextBridge, ipcRenderer, webFrame } from 'electron'
import type { ElectronAPI, VaultSnapshot } from './index.d'

const api: ElectronAPI = {
  platform: process.platform,
  listSideNotes: (vaultPath) => ipcRenderer.invoke('side-notes:list', vaultPath),
  createSideNote: (vaultPath, data) => ipcRenderer.invoke('side-notes:create', vaultPath, data),
  updateSideNote: (vaultPath, note) => ipcRenderer.invoke('side-notes:update', vaultPath, note),
  deleteSideNote: (vaultPath, id) => ipcRenderer.invoke('side-notes:delete', vaultPath, id),
  onSideNotesChanged: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, vaultPath: string): void => callback(vaultPath)
    ipcRenderer.on('side-notes:changed', listener)
    return () => { ipcRenderer.removeListener('side-notes:changed', listener) }
  },
  getDefaultVault: () => ipcRenderer.invoke('vault:get-default'),
  selectVaultFolder: () => ipcRenderer.invoke('vault:select-folder'),
  loadVault: (vaultPath: string) => ipcRenderer.invoke('vault:load', vaultPath),
  readNote: (vaultPath: string, relativePath: string) =>
    ipcRenderer.invoke('vault:read-note', vaultPath, relativePath),
  writeNote: (vaultPath: string, relativePath: string, content: string) =>
    ipcRenderer.invoke('vault:write-note', vaultPath, relativePath, content),
  createNote: (
    vaultPath: string,
    folderRelativePath: string,
    noteTitle: string,
    initialContent?: string
  ) =>
    ipcRenderer.invoke(
      'vault:create-note',
      vaultPath,
      folderRelativePath,
      noteTitle,
      initialContent
    ),
  createFolder: (vaultPath: string, parentRelativePath: string, folderName: string) =>
    ipcRenderer.invoke('vault:create-folder', vaultPath, parentRelativePath, folderName),
  renameEntry: (vaultPath: string, oldRelativePath: string, newName: string) =>
    ipcRenderer.invoke('vault:rename-entry', vaultPath, oldRelativePath, newName),
  moveEntry: (
    vaultPath: string,
    oldRelativePath: string,
    newParentFolderRelativePath: string
  ) =>
    ipcRenderer.invoke('vault:move-entry', vaultPath, oldRelativePath, newParentFolderRelativePath),
  readImageBase64: (vaultPath: string, relativePath: string) =>
    ipcRenderer.invoke('vault:read-image-base64', vaultPath, relativePath),
  readVaultPdf: (vaultPath: string, relativePath: string) =>
    ipcRenderer.invoke('vault:read-pdf', vaultPath, relativePath),
  saveVaultAudio: (vaultPath: string, audioBytes: Uint8Array, contentType: string) =>
    ipcRenderer.invoke('vault:save-audio', vaultPath, audioBytes, contentType),
  readVaultAudioBase64: (vaultPath: string, relativePath: string) =>
    ipcRenderer.invoke('vault:read-audio-base64', vaultPath, relativePath),
  deleteVaultAudio: (vaultPath: string, relativePath: string) =>
    ipcRenderer.invoke('vault:delete-audio', vaultPath, relativePath),
  deleteEntry: (vaultPath: string, relativePath: string) =>
    ipcRenderer.invoke('vault:delete-entry', vaultPath, relativePath),
  openExternal: (url: string) => ipcRenderer.invoke('shell:open-external', url),
  openInExplorer: (vaultPath: string) => ipcRenderer.invoke('shell:open-in-explorer', vaultPath),
  checkPathExists: (folderPath: string) => ipcRenderer.invoke('vault:exists', folderPath),
  onVaultChanged: (callback: (snapshot: VaultSnapshot) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, snapshot: VaultSnapshot): void => {
      callback(snapshot)
    }
    ipcRenderer.on('vault:changed', listener)
    return () => {
      ipcRenderer.removeListener('vault:changed', listener)
    }
  },
  getSpellCheckerLanguages: () => ipcRenderer.invoke('spellcheck:get-languages'),
  getAvailableSpellCheckerLanguages: () =>
    ipcRenderer.invoke('spellcheck:get-available-languages'),
  setSpellCheckerLanguages: (languages: string[]) =>
    ipcRenderer.invoke('spellcheck:set-languages', languages),
  setSpellCheckerEnabled: (enabled: boolean) =>
    ipcRenderer.invoke('spellcheck:set-enabled', enabled),
  addWordToDictionary: (word: string) => ipcRenderer.invoke('spellcheck:add-word', word),
  removeWordFromDictionary: (word: string) =>
    ipcRenderer.invoke('spellcheck:remove-word', word),
  listWordsInDictionary: () => ipcRenderer.invoke('spellcheck:list-words'),
  syncIgnoredWords: (words: string[]) =>
    ipcRenderer.invoke('spellcheck:sync-ignored-words', words),
  isWordMisspelled: (word: string) => {
    try {
      return webFrame.isWordMisspelled(word)
    } catch {
      return false
    }
  },
  getWordSuggestions: (word: string) => {
    try {
      return webFrame.getWordSuggestions(word)
    } catch {
      return []
    }
  },
  getEnhancedSpellSuggestions: (word: string) =>
    ipcRenderer.invoke('spellcheck:get-enhanced-suggestions', word),
  configureDiscordPresence: (settings) =>
    ipcRenderer.invoke('discord-presence:configure', settings),
  updateDiscordPresenceContext: (context) =>
    ipcRenderer.invoke('discord-presence:update-context', context),
  getDiscordPresenceStatus: () => ipcRenderer.invoke('discord-presence:get-status'),
  reconnectDiscordPresence: () => ipcRenderer.invoke('discord-presence:reconnect'),
  onDiscordPresenceStatus: (callback) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      status: Parameters<typeof callback>[0]
    ): void => callback(status)
    ipcRenderer.on('discord-presence:status', listener)
    return () => {
      ipcRenderer.removeListener('discord-presence:status', listener)
    }
  },
  replaceMisspelling: (suggestion: string) =>
    ipcRenderer.invoke('spellcheck:replace-misspelling', suggestion),
  onSpellcheckSuggestions: (
    callback: (data: { misspelledWord: string; suggestions: string[] }) => void
  ) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      data: { misspelledWord: string; suggestions: string[] }
    ): void => {
      callback(data)
    }
    ipcRenderer.on('editor:spellcheck-suggestions', listener)
    return () => {
      ipcRenderer.removeListener('editor:spellcheck-suggestions', listener)
    }
  },
  openImageWindow: (vaultPath: string, relativePath: string, fileName: string) =>
    ipcRenderer.invoke('window:open-image', vaultPath, relativePath, fileName),
  openSettingsWindow: () => ipcRenderer.invoke('window:open-settings'),
  closeCurrentWindow: () => ipcRenderer.invoke('window:close-current'),
  setTitleBarSymbolColor: (color) => ipcRenderer.invoke('window:title-bar-symbol-color', color),
  broadcastSettings: (settings: unknown) => ipcRenderer.invoke('settings:broadcast', settings),
  onSettingsChanged: (callback: (settings: unknown) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, settings: unknown): void => {
      callback(settings)
    }
    ipcRenderer.on('settings:changed', listener)
    return () => {
      ipcRenderer.removeListener('settings:changed', listener)
    }
  },
  getAppRuntimeInfo: () => ipcRenderer.invoke('app:get-runtime-info'),
  getSystemFonts: () => ipcRenderer.invoke('system-fonts:list'),
  getAppUpdateState: () => ipcRenderer.invoke('app-update:get-state'),
  checkForAppUpdates: () => ipcRenderer.invoke('app-update:check'),
  downloadAppUpdate: () => ipcRenderer.invoke('app-update:download'),
  installAppUpdate: () => ipcRenderer.invoke('app-update:install'),
  onAppUpdateStateChanged: (callback) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      state: Parameters<typeof callback>[0]
    ): void => callback(state)
    ipcRenderer.on('app-update:state-changed', listener)
    return () => {
      ipcRenderer.removeListener('app-update:state-changed', listener)
    }
  }
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electronAPI', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electronAPI = api
}
