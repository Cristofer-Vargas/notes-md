import type { CSSProperties, ReactElement } from 'react'
import appLogo from '../../assets/logo.png'

const STARTUP_STAGES = {
  opening: { message: 'Preparando o Notes MD…', progress: 12 },
  loadingVault: { message: 'Carregando o cofre…', progress: 34 },
  loadingDefaultVault: { message: 'Abrindo o cofre padrão…', progress: 46 },
  indexing: { message: 'Organizando notas e conexões…', progress: 76 },
  ready: { message: 'Espaço de trabalho pronto', progress: 100 },
  failed: { message: 'Falha ao carregar o cofre', progress: null }
} as const

export interface StartupLog {
  current: keyof typeof STARTUP_STAGES
  previous?: keyof typeof STARTUP_STAGES
}

export function StartupLoadingScreen({ current, previous }: StartupLog): ReactElement {
  const stage = STARTUP_STAGES[current]
  const previousStage = previous ? STARTUP_STAGES[previous] : undefined
  const progress = stage.progress ?? previousStage?.progress ?? 0

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-surface-bg select-none">
      <div className="relative grid h-28 w-28 place-items-center">
        <div
          role="progressbar"
          aria-label="Inicialização do Notes MD"
          aria-valuenow={progress}
          aria-valuetext={stage.message}
          className="startup-loading-ring absolute inset-0 rounded-full"
          style={{ '--startup-progress': `${progress}%` } as CSSProperties}
        />
        <img src={appLogo} alt="Notes MD" className="app-logo relative h-12 w-12 object-contain" draggable={false} />
        <div role="status" className="absolute left-1/2 top-full mt-5 grid w-[min(25rem,calc(100vw-3rem))] -translate-x-1/2 gap-1 text-center">
          <p className="h-4 truncate text-xs text-content-muted">{previousStage?.message}</p>
          <p className="truncate text-sm font-medium text-content-primary">{stage.message}</p>
        </div>
      </div>
    </div>
  )
}
