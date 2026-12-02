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
    <div className="startup-screen">
      <div className="startup-brand">
        <div
          role="progressbar"
          aria-label="Inicialização do Notes MD"
          aria-valuenow={progress}
          aria-valuetext={stage.message}
          className="startup-loading-ring"
          style={{ '--startup-progress': `${progress}%` } as CSSProperties}
        />
        <img src={appLogo} alt="Notes MD" className="app-logo startup-logo" draggable={false} />
        <div role="status" className="startup-log">
          <p>{previousStage?.message}</p>
          <p>{stage.message}</p>
        </div>
      </div>
    </div>
  )
}
