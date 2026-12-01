import type {
  DiscordPresenceContext,
  DiscordPresenceSettings,
  DiscordPresenceStatus
} from '../shared/discordPresence'
import type { AppRuntimeInfo, AppUpdateState } from '../shared/appUpdate'
import type { SideNote } from '../shared/sideNotes'
import type { NoteImageImportResult, NoteImageUpload } from '../shared/noteImages'
import type { PomodoroAction, PomodoroContext, PomodoroDebugAction, PomodoroNote, PomodoroReward, PomodoroSession, PomodoroSettings, PomodoroSound, PomodoroState } from '../shared/pomodoro'

export interface VaultFileEntry {
  name: string
  relativePath: string
  fullPath: string
  isDirectory: boolean
  updatedAt: number
  extension?: string
  children?: VaultFileEntry[]
}

export interface VaultNoteData {
  name: string // filename without .md
  fileName: string // filename with .md
  relativePath: string // normalized forward slashes e.g. "Projetos/App.md"
  fullPath: string
  content: string
  updatedAt: number
}

export interface VaultSnapshot {
  vaultPath: string
  vaultName: string
  tree: VaultFileEntry[]
  notes: VaultNoteData[]
}

export interface ElectronAPI {
  platform: string
  listSideNotes: (vaultPath: string) => Promise<SideNote[]>
  createSideNote: (vaultPath: string, data: Omit<SideNote, 'id' | 'createdAt' | 'updatedAt'>) => Promise<SideNote>
  updateSideNote: (vaultPath: string, note: SideNote) => Promise<SideNote>
  deleteSideNote: (vaultPath: string, id: string) => Promise<void>
  onSideNotesChanged: (callback: (vaultPath: string) => void) => () => void
  getPomodoro: () => Promise<PomodoroState>
  getPomodoroHistory: () => Promise<PomodoroSession[]>
  deletePomodoroHistory: (from: number, to: number) => Promise<number>
  openPomodoroReports: () => Promise<void>
  onOpenPomodoroReports: (callback: () => void) => () => void
  getPomodoroContext: () => Promise<PomodoroContext>
  setPomodoroContext: (context: PomodoroContext) => Promise<void>
  onPomodoroContext: (callback: (context: PomodoroContext) => void) => () => void
  pomodoroAction: (action: PomodoroAction, note?: PomodoroNote | null) => Promise<PomodoroState>
  configurePomodoro: (settings: Partial<PomodoroSettings>) => Promise<PomodoroState>
  debugPomodoro: (action: PomodoroDebugAction) => Promise<PomodoroState>
  openPomodoroWindow: () => Promise<void>
  setPomodoroAlwaysOnTop: (enabled: boolean) => Promise<void>
  onPomodoroState: (callback: (state: PomodoroState) => void) => () => void
  onPomodoroSound: (callback: (sound: PomodoroSound) => void) => () => void
  onPomodoroReward: (callback: (reward: PomodoroReward, level: number) => void) => () => void
  getDefaultVault: () => Promise<VaultSnapshot>
  selectVaultFolder: () => Promise<VaultSnapshot | null>
  loadVault: (vaultPath: string) => Promise<VaultSnapshot>
  readNote: (vaultPath: string, relativePath: string) => Promise<string>
  writeNote: (
    vaultPath: string,
    relativePath: string,
    content: string
  ) => Promise<{ updatedAt: number }>
  createNote: (
    vaultPath: string,
    folderRelativePath: string,
    noteTitle: string,
    initialContent?: string
  ) => Promise<VaultNoteData>
  createFolder: (vaultPath: string, parentRelativePath: string, folderName: string) => Promise<string>
  renameEntry: (
    vaultPath: string,
    oldRelativePath: string,
    newName: string
  ) => Promise<{ newRelativePath: string; newName: string }>
  moveEntry: (
    vaultPath: string,
    oldRelativePath: string,
    newParentFolderRelativePath: string
  ) => Promise<{ newRelativePath: string; imageRebaseFailures?: string[] }>
  readImageBase64: (
    vaultPath: string,
    relativePath: string
  ) => Promise<{ dataUrl: string; size: number } | null>
  readVaultPdf: (vaultPath: string, relativePath: string) => Promise<Uint8Array>
  chooseNoteImages: (vaultPath: string, folder: string) => Promise<NoteImageImportResult[]>
  importNoteImage: (vaultPath: string, folder: string, upload: NoteImageUpload) => Promise<NoteImageImportResult>
  readNoteImage: (vaultPath: string, relativePath: string) => Promise<{ mime: string; bytes: Uint8Array } | null>
  saveVaultAudio: (vaultPath: string, audioBytes: Uint8Array, contentType: string) => Promise<{ relativePath: string; size: number }>
  readVaultAudioBase64: (vaultPath: string, relativePath: string) => Promise<{ dataUrl: string; size: number } | null>
  deleteVaultAudio: (vaultPath: string, relativePath: string) => Promise<boolean>
  deleteEntry: (vaultPath: string, relativePath: string) => Promise<boolean>
  openExternal: (url: string) => Promise<void>
  openInExplorer: (vaultPath: string) => Promise<void>
  checkPathExists: (folderPath: string) => Promise<boolean>
  onVaultChanged: (callback: (snapshot: VaultSnapshot) => void) => () => void
  getSpellCheckerLanguages: () => Promise<string[]>
  getAvailableSpellCheckerLanguages: () => Promise<string[]>
  setSpellCheckerLanguages: (languages: string[]) => Promise<boolean>
  setSpellCheckerEnabled: (enabled: boolean) => Promise<boolean>
  addWordToDictionary: (word: string) => Promise<boolean>
  removeWordFromDictionary: (word: string) => Promise<boolean>
  listWordsInDictionary: () => Promise<string[]>
  syncIgnoredWords: (words: string[]) => Promise<boolean>
  isWordMisspelled: (word: string) => boolean
  getWordSuggestions: (word: string) => string[]
  getEnhancedSpellSuggestions: (word: string) => Promise<string[]>
  configureDiscordPresence: (
    settings: DiscordPresenceSettings
  ) => Promise<DiscordPresenceStatus | undefined>
  updateDiscordPresenceContext: (
    context: DiscordPresenceContext
  ) => Promise<DiscordPresenceStatus | undefined>
  getDiscordPresenceStatus: () => Promise<DiscordPresenceStatus | undefined>
  reconnectDiscordPresence: () => Promise<DiscordPresenceStatus | undefined>
  onDiscordPresenceStatus: (
    callback: (status: DiscordPresenceStatus) => void
  ) => () => void
  replaceMisspelling: (suggestion: string) => Promise<void>
  onSpellcheckSuggestions: (
    callback: (data: { misspelledWord: string; suggestions: string[] }) => void
  ) => () => void
  openImageWindow: (vaultPath: string, relativePath: string, fileName: string) => Promise<void>
  openSettingsWindow: () => Promise<void>
  closeCurrentWindow: () => Promise<void>
  minimizeCurrentWindow: () => Promise<void>
  toggleMaximizeCurrentWindow: () => Promise<boolean>
  isCurrentWindowMaximized: () => Promise<boolean>
  onWindowMaximizedChanged: (callback: (isMaximized: boolean) => void) => () => void
  broadcastSettings: (settings: unknown) => Promise<void>
  onSettingsChanged: (callback: (settings: unknown) => void) => () => void
  getAppRuntimeInfo: () => Promise<AppRuntimeInfo>
  getSystemFonts: () => Promise<string[]>
  getAppUpdateState: () => Promise<AppUpdateState | undefined>
  checkForAppUpdates: () => Promise<AppUpdateState | undefined>
  downloadAppUpdate: () => Promise<AppUpdateState | undefined>
  installAppUpdate: () => Promise<boolean>
  onAppUpdateStateChanged: (callback: (state: AppUpdateState) => void) => () => void
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
