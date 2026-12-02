import React, { Suspense, lazy, useRef, useState, useEffect, useLayoutEffect } from 'react'
import { createPortal } from 'react-dom'
import {
  FileText,
  FileType2,
  X,
  Plus,
  Columns2,
  Rows2,
  Minimize2,
  ArrowRightLeft,
  FolderOpen
} from 'lucide-react'
import { Button, IconButton } from '../ui'
import { SelectionButton } from '../ui/SelectionButton'
import type {
  AppSettings,
  EditorPaneState,
  IndexedNoteMeta,
  OpenTab,
  SplitLayoutMode
} from '../../types/app'
import type { VaultFileEntry, VaultNoteData } from '../../../../preload/index.d'
import { MarkdownEditor } from './MarkdownEditor'
import appLogo from '../../assets/logo.png'
import { createDragReorder, setDragPreview } from '../../utils/dragReorder'
import type { VaultAudioNavigationTarget } from '../../services/vaultAudioReferences'

const PdfViewer = lazy(() => import('./PdfViewer'))

export interface DraggedTabInfo {
  paneId: 'pane-1' | 'pane-2'
  relativePath: string
}

export type DropZoneDirection = 'left' | 'right' | 'top' | 'bottom' | 'center'

interface EditorPaneViewProps {
  vaultPath: string
  observationsPanelTarget: HTMLDivElement | null
  observationsFilter: 'current' | 'vault'
  observationsSearch: string
  onOpenNoteByPath: (path: string) => void
  pane: EditorPaneState
  isActivePane: boolean
  splitLayout: SplitLayoutMode
  allNotes: VaultNoteData[]
  pdfFiles: ReadonlyMap<string, VaultFileEntry>
  vaultIndex: Record<string, IndexedNoteMeta>
  settings: AppSettings
  isZenMode: boolean
  draggedTabInfo: DraggedTabInfo | null
  setDraggedTabInfo: (info: DraggedTabInfo | null) => void
  onFocusPane: () => void
  onSelectTab: (relativePath: string) => void
  onCloseTab: (relativePath: string, e?: React.MouseEvent) => void
  onReorderTabs: (fromIndex: number, toIndex: number) => void
  onNewNote: () => void
  onClosePane: () => void
  onDropNote: (notePath: string, dropZone: DropZoneDirection) => void
  onSaveContent: (relativePath: string, content: string) => Promise<void>
  onRenameNote: (path: string, newTitle: string) => Promise<boolean>
  focusTitlePath: string | null
  onTitleFocusHandled: () => void
  onNavigateWikiLink: (target: string, openInNewTab?: boolean) => void
  onToggleZenMode: () => void
  onOpenHelpModal: () => void
  onUpdateSettings: (partial: Partial<AppSettings>) => void
  onOpenQuickSwitcher: () => void
  hasLeftFloatingToggle?: boolean
  hasRightFloatingToggle?: boolean
  pomodoroControl?: React.ReactNode
  audioNavigationTarget?: VaultAudioNavigationTarget | null
  onAudioNavigationHandled?: (requestId: number) => void
}

export const EditorPaneView: React.FC<EditorPaneViewProps> = ({
  vaultPath,
  observationsPanelTarget,
  observationsFilter,
  observationsSearch,
  onOpenNoteByPath,
  pane,
  isActivePane,
  splitLayout,
  allNotes,
  pdfFiles,
  vaultIndex,
  settings,
  isZenMode,
  draggedTabInfo,
  setDraggedTabInfo,
  onFocusPane,
  onSelectTab,
  onCloseTab,
  onReorderTabs,
  onNewNote,
  onClosePane,
  onDropNote,
  onSaveContent,
  onRenameNote,
  focusTitlePath,
  onTitleFocusHandled,
  onNavigateWikiLink,
  onToggleZenMode,
  onOpenHelpModal,
  onUpdateSettings,
  onOpenQuickSwitcher,
  hasLeftFloatingToggle,
  hasRightFloatingToggle,
  pomodoroControl,
  audioNavigationTarget,
  onAudioNavigationHandled
}) => {
  const editorContentRef = useRef<HTMLDivElement | null>(null)
  const tabListRef = useRef<HTMLDivElement>(null)
  const [tabReorder] = useState(() => createDragReorder('x'))
  const [dropZone, setDropZone] = useState<DropZoneDirection | null>(null)
  const [dragOverTabPath, setDragOverTabPath] = useState<string | null>(null)
  const [tabBarHost, setTabBarHost] = useState<HTMLElement | null>(null)
  const [saveStatusTarget, setSaveStatusTarget] = useState<HTMLSpanElement | null>(null)

  const activeNote = allNotes.find((n) => n.relativePath === pane.activeNotePath) || null
  const activePdf = pane.activeNotePath ? pdfFiles.get(pane.activeNotePath) : undefined
  const hasRightSplitDivider = splitLayout === 'horizontal' && pane.id === 'pane-1'
  const hasLeftSplitDivider = splitLayout === 'horizontal' && pane.id === 'pane-2'

  useLayoutEffect(() => {
    const host = document.getElementById(`window-pane-tabs-${pane.id}`)
    if (!host) {
      setTabBarHost(null)
      return
    }

    // Keep the controls in the pane when the Windows caption leaves too little room.
    const updateHost = (): void => {
      setTabBarHost(host.clientWidth >= 150 ? host : null)
    }
    updateHost()
    const observer = new ResizeObserver(updateHost)
    observer.observe(host)
    return () => observer.disconnect()
  }, [pane.id, splitLayout])

  useLayoutEffect(() => {
    tabListRef.current?.querySelector('[aria-current="true"]')?.scrollIntoView({
      block: 'nearest',
      inline: 'nearest'
    })
  }, [pane.activeNotePath, tabBarHost])

  // Ensure drop zones and drag states are unconditionally cleaned up on any drag cancellation or completion
  useEffect(() => {
    const handleGlobalDragEnd = (): void => {
      tabReorder.reset()
      setDropZone(null)
      setDragOverTabPath(null)
      setDraggedTabInfo(null)
    }

    const handleWindowDragLeave = (e: DragEvent): void => {
      if (
        !e.relatedTarget ||
        e.clientY <= 0 ||
        e.clientX <= 0 ||
        e.clientX >= window.innerWidth ||
        e.clientY >= window.innerHeight
      ) {
        tabReorder.reset()
        setDropZone(null)
        setDragOverTabPath(null)
      }
    }

    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        tabReorder.reset()
        setDropZone(null)
        setDragOverTabPath(null)
        setDraggedTabInfo(null)
      }
    }

    window.addEventListener('dragend', handleGlobalDragEnd)
    window.addEventListener('drop', handleGlobalDragEnd)
    window.addEventListener('dragleave', handleWindowDragLeave)
    window.addEventListener('mouseup', handleGlobalDragEnd)
    window.addEventListener('blur', handleGlobalDragEnd)
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('dragend', handleGlobalDragEnd)
      window.removeEventListener('drop', handleGlobalDragEnd)
      window.removeEventListener('dragleave', handleWindowDragLeave)
      window.removeEventListener('mouseup', handleGlobalDragEnd)
      window.removeEventListener('blur', handleGlobalDragEnd)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [setDraggedTabInfo, tabReorder])

  const previewTabOrder = (e: React.DragEvent<HTMLDivElement>): boolean => {
    if (draggedTabInfo?.paneId !== pane.id) return false
    const tabs = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[data-drag-tab]'))
    const source = tabs.find((tab) => tab.dataset.dragTab === draggedTabInfo.relativePath)
    if (!source) return false
    tabReorder.preview(tabs, source, e.clientX)
    return true
  }

  const extractNotePath = (e: React.DragEvent): string | null => {
    const customEntry = e.dataTransfer.getData('application/notes-md-entry')
    if (customEntry) {
      try {
        const parsed = JSON.parse(customEntry)
        if (parsed.relativePath && !parsed.isDirectory) {
          return parsed.relativePath
        }
      } catch {
        // ignore
      }
    }
    const tabData = e.dataTransfer.getData('application/notes-md-tab')
    if (tabData) return tabData
    const textData = e.dataTransfer.getData('text/plain')
    if (textData) return textData
    return draggedTabInfo?.relativePath || null
  }

  const calculateDropZone = (e: React.DragEvent): DropZoneDirection => {
    if (!editorContentRef.current) return 'center'
    const rect = editorContentRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const xPct = x / rect.width
    const yPct = y / rect.height

    if (xPct > 0.75) return 'right'
    if (xPct < 0.25) return 'left'
    if (yPct > 0.75) return 'bottom'
    if (yPct < 0.25) return 'top'
    return 'center'
  }

  const handleEditorDragOver = (e: React.DragEvent): void => {
    const hasNoteOrTab =
      e.dataTransfer.types.includes('application/notes-md-tab') ||
      e.dataTransfer.types.includes('application/notes-md-entry') ||
      e.dataTransfer.types.includes('text/plain')

    if (!hasNoteOrTab) return

    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    const zone = calculateDropZone(e)
    if (zone !== dropZone) {
      setDropZone(zone)
    }
  }

  const handleEditorDragLeave = (e: React.DragEvent): void => {
    if (
      !editorContentRef.current ||
      !editorContentRef.current.contains(e.relatedTarget as Node)
    ) {
      setDropZone(null)
    }
  }

  const handleEditorDrop = (e: React.DragEvent): void => {
    e.preventDefault()
    e.stopPropagation()
    const zone = dropZone || calculateDropZone(e)
    setDropZone(null)
    setDragOverTabPath(null)

    const notePath = extractNotePath(e)
    if (notePath) {
      onDropNote(notePath, zone)
    }
  }

  const handleTabDropCapture = (e: React.DragEvent): void => {
    const isTabDrop =
      e.dataTransfer.types.includes('application/notes-md-tab') ||
      draggedTabInfo !== null
    if (isTabDrop) handleEditorDrop(e)
  }

  const handleTabBarDrop = (e: React.DragEvent): void => {
    e.preventDefault()
    e.stopPropagation()
    setDropZone(null)
    setDragOverTabPath(null)

    const notePath = extractNotePath(e)
    if (!notePath) return

    const fromIndex = pane.tabs.findIndex((t) => t.relativePath === notePath)
    if (fromIndex !== -1 && (!draggedTabInfo || draggedTabInfo.paneId === pane.id)) {
      // Reordered within this pane: move to end
      onReorderTabs(fromIndex, pane.tabs.length - 1)
    } else {
      // Dropped into this pane's tab bar: add to this pane
      onDropNote(notePath, 'center')
    }
  }

  const paneTabBar = (
    <div
        onDragEnter={() => setDropZone(null)}
        onDragOver={(e) => {
          e.preventDefault()
          setDropZone(null)
        }}
        className={`${tabBarHost ? 'h-9 pointer-events-none' : 'h-11'} bg-surface-secondary border-b border-surface-border px-2 flex items-center gap-1.5 shrink-0 select-none ${
          isActivePane && splitLayout !== 'single' ? 'border-b-accent/30' : ''
        } ${hasLeftFloatingToggle ? 'pl-11' : ''} ${hasRightFloatingToggle ? 'pr-11' : ''} ${hasRightSplitDivider ? 'pr-4' : ''} ${hasLeftSplitDivider ? 'pl-4' : ''}`}
      >
        <div
          onDragOver={(e) => {
            e.preventDefault()
            e.stopPropagation()
            e.dataTransfer.dropEffect = 'move'
            setDropZone(null)
          }}
          onDrop={handleTabBarDrop}
          onDragOverCapture={previewTabOrder}
          onDragLeave={(e) => {
            if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) tabReorder.reset()
          }}
          onDropCapture={(e) => {
            if (!previewTabOrder(e) || !tabReorder.finish(onReorderTabs)) return
            e.preventDefault()
            e.stopPropagation()
          }}
          className={`flex flex-1 min-w-0 items-center gap-1 ${tabBarHost ? 'window-titlebar-controls pointer-events-auto' : ''}`}
        >
          <div
            ref={tabListRef}
            role="group"
            aria-label={pane.id === 'pane-1' ? 'Guias do primeiro painel' : 'Guias do segundo painel'}
            className="editor-pane-tab-list relative flex min-w-0 items-center gap-1 overflow-x-auto py-0.5"
            onWheel={(event) => {
              if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
                event.currentTarget.scrollLeft += event.deltaY
              }
            }}
            onKeyDown={(event) => {
              if (!(event.target instanceof HTMLButtonElement) || !event.target.hasAttribute('aria-current')) return
              const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button[aria-current]'))
              const index = tabs.indexOf(event.target)
              const next = {
                ArrowLeft: (index - 1 + tabs.length) % tabs.length,
                ArrowRight: (index + 1) % tabs.length,
                Home: 0,
                End: tabs.length - 1
              }[event.key]
              if (next === undefined) return
              event.preventDefault()
              event.stopPropagation()
              tabs[next]?.focus()
              tabs[next]?.click()
            }}
          >
            {pane.tabs.map((tab, idx) => {
              const isTabActive = tab.relativePath === pane.activeNotePath
              const TabIcon = pdfFiles.has(tab.relativePath) ? FileType2 : FileText
              const isDragging = draggedTabInfo?.paneId === pane.id && draggedTabInfo.relativePath === tab.relativePath
              const isDragOverThis = dragOverTabPath === tab.relativePath

              return (
                <div
                  key={tab.relativePath}
                  data-drag-tab={tab.relativePath}
                  data-drag-source={isDragging || undefined}
                  draggable={true}
                  onDragStart={(e) => {
                    e.stopPropagation()
                    e.dataTransfer.setData('application/notes-md-tab', tab.relativePath)
                    e.dataTransfer.setData('text/plain', tab.relativePath)
                    e.dataTransfer.effectAllowed = 'move'
                    setDragPreview(e)
                    setDraggedTabInfo({ paneId: pane.id, relativePath: tab.relativePath })
                  }}
                  onDragEnd={() => {
                    tabReorder.reset()
                    setDraggedTabInfo(null)
                    setDragOverTabPath(null)
                    setDropZone(null)
                  }}
                  onDragEnter={() => setDropZone(null)}
                  onDragOver={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    setDropZone(null)
                    if (draggedTabInfo && draggedTabInfo.paneId !== pane.id) {
                      e.dataTransfer.dropEffect = 'move'
                      setDragOverTabPath(tab.relativePath)
                    }
                  }}
                  onDragLeave={() => {
                    if (dragOverTabPath === tab.relativePath) {
                      setDragOverTabPath(null)
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    setDropZone(null)
                    setDragOverTabPath(null)
                    const sourcePath = extractNotePath(e)

                    if (!sourcePath || isDragging) return

                    // Reorder within this pane or move to this pane
                    const fromIndex = pane.tabs.findIndex((t) => t.relativePath === sourcePath)
                    if (fromIndex !== -1 && (!draggedTabInfo || draggedTabInfo.paneId === pane.id)) {
                      onReorderTabs(fromIndex, idx)
                    } else {
                      onDropNote(sourcePath, 'center')
                    }
                  }}
                  onMouseDown={(e) => {
                    if (e.button === 1) e.preventDefault()
                  }}
                  onAuxClick={(e) => {
                    if (e.button === 1) {
                      e.preventDefault()
                      e.stopPropagation()
                      onCloseTab(tab.relativePath)
                    }
                  }}
                  className={`workspace-draggable group flex items-center gap-0.5 pl-1 pr-1.5 ${tabBarHost ? 'h-7' : 'h-8'} rounded-sm text-xs max-w-[190px] shrink-0 select-none ${
                    isDragging ? 'opacity-35' : ''
                  } ${
                    isDragOverThis
                      ? 'ring-2 ring-accent bg-accent-soft text-accent'
                      : isTabActive
                        ? 'bg-surface-bg text-content-primary font-semibold'
                        : 'bg-transparent text-content-secondary hover:bg-surface-tertiary/70 hover:text-content-primary'
                  }`}
                >
                  <SelectionButton
                    aria-current={isTabActive}
                    title={`${tab.title}\n(Clique com botão do meio para fechar • Arraste para reposicionar)`}
                    onClick={(event) => {
                      event.stopPropagation()
                      onSelectTab(tab.relativePath)
                    }}
                    className="flex h-full min-w-0 items-center gap-1.5 rounded-sm px-1"
                  >
                    <TabIcon aria-hidden="true" className={`h-3.5 w-3.5 shrink-0 ${isTabActive ? 'text-accent' : 'text-content-muted'}`} />
                    <span className="truncate">{tab.title}</span>
                  </SelectionButton>
                  {isTabActive && activeNote && (
                    <span ref={setSaveStatusTarget} className="flex w-3 shrink-0 items-center justify-center" />
                  )}
                  <IconButton
                    size="xs"
                    onClick={(e) => {
                      e.stopPropagation()
                      onCloseTab(tab.relativePath, e)
                    }}
                    tooltip="Fechar guia"
                    aria-label={`Fechar guia ${tab.title}`}
                    icon={<X className="w-3 h-3" />}
                    className="!w-5 !h-5 opacity-50 group-hover:opacity-100"
                  />
                </div>
              )
            })}
          </div>

          <IconButton
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              onFocusPane()
              onNewNote()
            }}
            tooltip="Nova nota neste painel"
            disabled={!vaultPath}
            icon={<Plus className="w-3.5 h-3.5 text-content-secondary hover:text-accent" />}
            className="shrink-0 ml-0.5"
          />
        </div>

        {tabBarHost && <div aria-hidden="true" className="w-5 shrink-0 self-stretch" />}
      </div>
  )

  return (
    <div
      onClick={onFocusPane}
      data-active-editor-pane={isActivePane ? 'true' : undefined}
      className={`relative flex-1 flex flex-col min-w-0 min-h-0 bg-surface-bg overflow-hidden transition-all ${
        isActivePane && splitLayout !== 'single'
          ? 'ring-1 ring-accent/40 shadow-sm'
          : 'border-surface-border'
      }`}
    >
      {tabBarHost ? createPortal(paneTabBar, tabBarHost) : paneTabBar}

      {/* Editor Content Area OR Empty State */}
      <div
        ref={editorContentRef}
        onDragOver={handleEditorDragOver}
        onDragLeave={handleEditorDragLeave}
        onDropCapture={handleTabDropCapture}
        onDrop={handleEditorDrop}
        className="flex-1 min-h-0 relative flex flex-col overflow-hidden"
      >
        {activeNote ? (
          <MarkdownEditor
            vaultPath={vaultPath}
            observationsPanelTarget={isActivePane ? observationsPanelTarget : null}
            observationsFilter={observationsFilter}
            observationsSearch={observationsSearch}
            onOpenNoteByPath={onOpenNoteByPath}
            activeNote={activeNote}
            allNotes={allNotes}
            vaultIndex={vaultIndex}
            settings={settings}
            onUpdateSettings={onUpdateSettings}
            onSaveContent={onSaveContent}
            saveStatusTarget={saveStatusTarget}
            onRenameNote={onRenameNote}
            shouldFocusTitle={focusTitlePath === activeNote.relativePath}
            onTitleFocusHandled={onTitleFocusHandled}
            onNavigateWikiLink={onNavigateWikiLink}
            isZenMode={isZenMode}
            onToggleZenMode={onToggleZenMode}
            onOpenHelpModal={onOpenHelpModal}
            toolbarDividerSide={hasLeftSplitDivider ? 'left' : hasRightSplitDivider ? 'right' : undefined}
            pomodoroControl={pomodoroControl}
            audioNavigationTarget={audioNavigationTarget}
            onAudioNavigationHandled={onAudioNavigationHandled}
          />
        ) : activePdf ? (
          <Suspense fallback={<p role="status" className="m-auto text-sm text-content-muted">Carregando PDF…</p>}>
            <PdfViewer
              key={activePdf.fullPath}
              vaultPath={vaultPath}
              file={activePdf}
              hasRightSplitDivider={hasRightSplitDivider}
            />
          </Suspense>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center select-none bg-surface-canvas/30 space-y-4">
            <div className="w-16 h-16 rounded-sm bg-surface-secondary/70 border border-surface-border flex items-center justify-center shadow-xs p-3">
              <img
                src={appLogo}
                alt="Notes MD"
                className="app-logo w-full h-full object-contain select-none pointer-events-none drop-shadow-xs"
              />
            </div>

            <div className="max-w-xs space-y-1">
              <h3 className="text-sm font-semibold text-content-primary">
                Nenhuma nota aberta nesta janela
              </h3>
              <p className="text-xs text-content-muted leading-relaxed">
                Arraste uma nota para cá, crie uma nova ou abra pelo explorador de arquivos.
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <Button
                variant="primary"
                size="sm"
                onClick={onNewNote}
                leftIcon={<Plus className="w-3.5 h-3.5" />}
              >
                Nova Nota
              </Button>

              <Button
                variant="secondary"
                size="sm"
                onClick={onOpenQuickSwitcher}
                leftIcon={<FolderOpen className="w-3.5 h-3.5" />}
              >
                Quick Switcher (Ctrl+P)
              </Button>

              {splitLayout !== 'single' && (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={onClosePane}
                  leftIcon={<Minimize2 className="w-3.5 h-3.5" />}
                >
                  Fechar Janela
                </Button>
              )}
            </div>
          </div>
        )}

        {!activeNote && pomodoroControl && <div className="flex h-7 shrink-0 items-center justify-end border-t border-surface-border bg-surface-bg px-4">{pomodoroControl}</div>}

        {/* Dynamic Drag-and-Drop Drop Zone Overlays */}
        {dropZone === 'right' && (
          <div className="absolute right-0 top-0 bottom-0 w-1/2 bg-accent/20 border-2 border-dashed border-accent rounded-sm flex flex-col items-center justify-center gap-2 pointer-events-none z-50 backdrop-blur-2xs animate-in fade-in duration-100 m-1.5 shadow-xl">
            <div className="p-3 rounded-full bg-accent text-white shadow-md">
              <Columns2 className="w-6 h-6" />
            </div>
            <div className="text-center px-4">
              <p className="text-xs font-bold text-content-primary">Dividir à Direita</p>
              <p className="text-[11px] text-content-secondary">Visualizar lado a lado</p>
            </div>
          </div>
        )}

        {dropZone === 'left' && (
          <div className="absolute left-0 top-0 bottom-0 w-1/2 bg-accent/20 border-2 border-dashed border-accent rounded-sm flex flex-col items-center justify-center gap-2 pointer-events-none z-50 backdrop-blur-2xs animate-in fade-in duration-100 m-1.5 shadow-xl">
            <div className="p-3 rounded-full bg-accent text-white shadow-md">
              <Columns2 className="w-6 h-6" />
            </div>
            <div className="text-center px-4">
              <p className="text-xs font-bold text-content-primary">Dividir à Esquerda</p>
              <p className="text-[11px] text-content-secondary">Visualizar lado a lado</p>
            </div>
          </div>
        )}

        {dropZone === 'bottom' && (
          <div className="absolute left-0 right-0 bottom-0 h-1/2 bg-accent/20 border-2 border-dashed border-accent rounded-sm flex flex-col items-center justify-center gap-2 pointer-events-none z-50 backdrop-blur-2xs animate-in fade-in duration-100 m-1.5 shadow-xl">
            <div className="p-3 rounded-full bg-accent text-white shadow-md">
              <Rows2 className="w-6 h-6" />
            </div>
            <div className="text-center px-4">
              <p className="text-xs font-bold text-content-primary">Dividir Abaixo</p>
              <p className="text-[11px] text-content-secondary">Visualizar em cima e embaixo</p>
            </div>
          </div>
        )}

        {dropZone === 'top' && (
          <div className="absolute left-0 right-0 top-0 h-1/2 bg-accent/20 border-2 border-dashed border-accent rounded-sm flex flex-col items-center justify-center gap-2 pointer-events-none z-50 backdrop-blur-2xs animate-in fade-in duration-100 m-1.5 shadow-xl">
            <div className="p-3 rounded-full bg-accent text-white shadow-md">
              <Rows2 className="w-6 h-6" />
            </div>
            <div className="text-center px-4">
              <p className="text-xs font-bold text-content-primary">Dividir Acima</p>
              <p className="text-[11px] text-content-secondary">Visualizar em cima e embaixo</p>
            </div>
          </div>
        )}

        {dropZone === 'center' && (
          <div className="absolute inset-2 bg-accent/15 border-2 border-dashed border-accent/70 rounded-sm flex flex-col items-center justify-center gap-2 pointer-events-none z-50 backdrop-blur-2xs animate-in fade-in duration-100 shadow-lg">
            <div className="p-2.5 rounded-full bg-accent text-white shadow-sm">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <p className="text-xs font-bold text-content-primary">Mover para esta Janela</p>
          </div>
        )}
      </div>
    </div>
  )
}
