import { useEffect } from 'react'
import { PanelLeft, PanelRight } from 'lucide-react'
import type { SplitLayoutMode, ThemeMode } from '../../types/app'
import { IconButton } from '../ui'

interface WindowTitleBarProps {
  theme: ThemeMode
  onToggleLeftSidebar: () => void
  onToggleRightSidebar: () => void
  isLeftSidebarOpen: boolean
  isRightSidebarOpen: boolean
  tabLayout: {
    splitLayout: SplitLayoutMode
    splitRatio: number
  }
}

export function WindowTitleBar({
  theme, onToggleLeftSidebar, onToggleRightSidebar,
  isLeftSidebarOpen, isRightSidebarOpen, tabLayout
}: WindowTitleBarProps): JSX.Element {
  const leftControlWidth = 36
  const rightControlWidth = 36
  const leftInset = '40px + var(--workspace-left-sidebar)'
  const workspaceWidth = `max(0px, 100vw - (${leftInset}) - var(--workspace-right-sidebar))`
  // Reserve the window controls without moving the editor divider.
  const tabGridColumns = tabLayout.splitLayout === 'horizontal'
    ? `min(100%, max(0px, (${workspaceWidth} - 2px) * ${tabLayout.splitRatio})) 2px minmax(0, 1fr)`
    : 'minmax(0, 1fr)'

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const color = getComputedStyle(document.documentElement).getPropertyValue('--text-secondary').trim()
      void window.electronAPI.setTitleBarSymbolColor(color).catch(() => {})
    })
    return () => cancelAnimationFrame(frame)
  }, [theme])

  return (
    <header className="window-titlebar pointer-events-none absolute inset-x-0 top-0 z-30 select-none" aria-label="Barra do Notes MD">
      <div
        className="window-titlebar-drag pointer-events-auto absolute inset-y-0 border-b border-surface-border bg-surface-secondary"
        style={{ left: `calc(${leftInset})`, right: 'var(--workspace-right-sidebar)' }}
        aria-hidden="true"
      />
      <div className="window-titlebar-tabs-clip" aria-label="Guias abertas">
        <div
          className="window-titlebar-controls pointer-events-auto absolute inset-y-0 left-0 flex items-center justify-center"
          style={{ width: leftControlWidth }}
        >
          <IconButton
            size="sm"
            aria-pressed={isLeftSidebarOpen}
            isActive={isLeftSidebarOpen}
            tooltip={isLeftSidebarOpen ? 'Recolher painel esquerdo' : 'Expandir painel esquerdo'}
            icon={<PanelLeft aria-hidden="true" className="h-4 w-4" />}
            onClick={onToggleLeftSidebar}
          />
        </div>
        <div
          className="window-titlebar-tab-content grid min-w-0 overflow-hidden pointer-events-none"
          style={{
            left: `max(0px, ${leftInset} - env(titlebar-area-x, 0px))`,
            width: `max(0px, min(${workspaceWidth}, 100% - max(0px, ${leftInset} - env(titlebar-area-x, 0px)) - ${rightControlWidth}px))`,
            gridTemplateColumns: tabGridColumns
          }}
        >
          <div id="window-pane-tabs-pane-1" className="min-w-0 overflow-hidden" />
          {tabLayout.splitLayout === 'horizontal' && (
            <>
              <div aria-hidden="true" className="bg-surface-border" />
              <div id="window-pane-tabs-pane-2" className="min-w-0 overflow-hidden" />
            </>
          )}
        </div>
        <div
          className="window-titlebar-controls pointer-events-auto absolute inset-y-0 right-0 flex items-center justify-center"
          style={{ width: rightControlWidth }}
        >
          <IconButton
            size="sm"
            aria-pressed={isRightSidebarOpen}
            isActive={isRightSidebarOpen}
            tooltip={isRightSidebarOpen ? 'Recolher painel direito' : 'Expandir painel direito'}
            icon={<PanelRight aria-hidden="true" className="h-4 w-4" />}
            onClick={onToggleRightSidebar}
          />
        </div>
      </div>
    </header>
  )
}
