import { loadSettings } from './services/settingsManager'

const { theme, accent } = loadSettings()
document.documentElement.dataset.theme = theme
document.documentElement.dataset.accent = accent

const splash = document.getElementById('startup-placeholder')
const auxiliaryWindow = /^#\/?(?:image-viewer|settings|pomodoro)/.test(window.location.hash)
if (auxiliaryWindow) splash?.setAttribute('hidden', '')

let started = false
let fallback: number | undefined
function startRenderer(): void {
  if (started) return
  started = true
  window.clearTimeout(fallback)
  void import('./main').catch((error) => {
    console.error('[Notes MD] Falha ao iniciar a interface:', error)
    splash?.removeAttribute('hidden')
    splash?.querySelector('.startup-loading-ring')?.remove()
    const message = splash?.querySelector('[data-startup-message]')
    if (message) message.textContent = 'Não foi possível carregar a interface.'
    const retry = splash?.querySelector('button')
    if (retry) {
      retry.hidden = false
      retry.addEventListener('click', () => window.location.reload(), { once: true })
    }
  })
}

if (auxiliaryWindow) {
  startRenderer()
} else {
  // Let the static splash paint before evaluating the editor bundle.
  requestAnimationFrame(() => requestAnimationFrame(startRenderer))
  fallback = window.setTimeout(startRenderer, 150)
}
