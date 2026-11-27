import React, { useEffect, useState } from 'react'
import { Copy, Minus, Square, X } from 'lucide-react'
import appLogo from '../../assets/logo.png'
import { IconButton } from '../ui'

export function WindowTitleBar(): React.ReactElement {
  const [isMaximized, setIsMaximized] = useState(false)
  const windowApi = window.electronAPI

  useEffect(() => {
    let mounted = true
    const unsubscribe = windowApi.onWindowMaximizedChanged(setIsMaximized)
    void windowApi.isCurrentWindowMaximized()
      .then((maximized) => { if (mounted) setIsMaximized(maximized) })
      .catch(() => {})

    return () => {
      mounted = false
      unsubscribe()
    }
  }, [windowApi])

  const toggleMaximize = (): void => {
    void windowApi.toggleMaximizeCurrentWindow()
      .then(setIsMaximized)
      .catch(() => {})
  }

  return (
    <header className="relative isolate flex h-9 shrink-0 items-center border-b border-surface-border bg-surface-bg select-none">
      <div className="window-titlebar-drag absolute inset-0" aria-hidden="true" />

      <div className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center" aria-hidden="true">
        <img src={appLogo} alt="Notes MD" className="app-logo h-5 w-5 object-contain" />
      </div>

      <div className="window-titlebar-controls relative z-10 ml-auto flex h-full items-center">
        <IconButton
          variant="ghost"
          className="h-9 w-11 rounded-none border-0 p-0 text-content-secondary hover:bg-surface-tertiary hover:text-content-primary focus-visible:ring-inset"
          tooltip="Minimizar janela"
          icon={<Minus className="h-3.5 w-3.5" />}
          onClick={() => { void windowApi.minimizeCurrentWindow().catch(() => {}) }}
          onDoubleClick={(event) => event.stopPropagation()}
        />
        <IconButton
          variant="ghost"
          className="h-9 w-11 rounded-none border-0 p-0 text-content-secondary hover:bg-surface-tertiary hover:text-content-primary focus-visible:ring-inset"
          tooltip={isMaximized ? 'Restaurar janela' : 'Maximizar janela'}
          icon={isMaximized ? <Copy className="h-3 w-3" /> : <Square className="h-3 w-3" />}
          onClick={toggleMaximize}
          onDoubleClick={(event) => event.stopPropagation()}
        />
        <IconButton
          variant="danger"
          className="h-9 w-11 rounded-none border-0 p-0 focus-visible:ring-inset"
          tooltip="Fechar janela"
          icon={<X className="h-3.5 w-3.5" />}
          onClick={() => { void windowApi.closeCurrentWindow().catch(() => {}) }}
          onDoubleClick={(event) => event.stopPropagation()}
        />
      </div>
    </header>
  )
}
