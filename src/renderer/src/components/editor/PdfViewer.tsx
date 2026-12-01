import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type RefObject } from 'react'
import { Minus, Plus } from 'lucide-react'
import { AnnotationMode, getDocument, PDFWorker, type PDFDocumentLoadingTask, type PDFDocumentProxy, type RenderTask } from 'pdfjs-dist/legacy/build/pdf.mjs'
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import type { VaultFileEntry } from '../../../../preload/index.d'
import { IconButton } from '../ui'
import { loadNoteViewState, saveNoteViewState } from '../../services/vaultSession'

const MIN_ZOOM = 0.25
const MAX_ZOOM = 4
const ZOOM_STEP = 1.25
const PAGE_PADDING = 16
const MAX_CANVAS_PIXELS = 8_000_000

const supportFiles = import.meta.glob<string>(
  '../../../../../node_modules/pdfjs-dist/{cmaps/*.bcmap,standard_fonts/*.{pfb,ttf},wasm/*.wasm}',
  { eager: true, query: '?url', import: 'default' }
)
const supportUrls = new Map(Object.entries(supportFiles).map(([path, url]) => [path.split('/').pop(), url]))

// PDF.js calls this in the renderer, where bundled resources can be read in dev and from file URLs.
class PdfSupportFiles {
  fetch({ filename }: { filename: string }): Promise<Uint8Array> {
    const url = supportUrls.get(filename)
    if (!url) return Promise.reject(new Error('Recurso de PDF indisponível.'))
    return new Promise((resolve, reject) => {
      const request = new XMLHttpRequest()
      request.open('GET', url)
      request.responseType = 'arraybuffer'
      request.onload = () => {
        if (request.response && (request.status === 0 || request.status === 200)) {
          resolve(new Uint8Array(request.response))
        } else {
          reject(new Error('Não foi possível carregar um recurso do PDF.'))
        }
      }
      request.onerror = () => reject(new Error('Não foi possível carregar um recurso do PDF.'))
      request.send()
    })
  }
}

interface PageSize {
  width: number
  height: number
}

function PdfPage({ pdf, number, zoom, initialSize, scrollArea }: {
  pdf: PDFDocumentProxy
  number: number
  zoom: number
  initialSize: PageSize
  scrollArea: RefObject<HTMLDivElement>
}): JSX.Element {
  const frame = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState(initialSize)
  const [nearby, setNearby] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!frame.current || !scrollArea.current) return
    const observer = new IntersectionObserver(([entry]) => setNearby(entry.isIntersecting), {
      root: scrollArea.current,
      rootMargin: '480px 0px'
    })
    observer.observe(frame.current)
    return () => observer.disconnect()
  }, [scrollArea])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!nearby || !canvas) return

    let cancelled = false
    let task: RenderTask | undefined
    void pdf.getPage(number).then(async (page) => {
      if (cancelled) return
      const viewport = page.getViewport({ scale: zoom })
      setSize({ width: viewport.width / zoom, height: viewport.height / zoom })
      const pixelRatio = Math.min(
        window.devicePixelRatio || 1,
        Math.sqrt(MAX_CANVAS_PIXELS / (viewport.width * viewport.height)),
        8192 / Math.max(viewport.width, viewport.height)
      )
      canvas.width = Math.max(1, Math.floor(viewport.width * pixelRatio))
      canvas.height = Math.max(1, Math.floor(viewport.height * pixelRatio))
      task = page.render({
        canvas,
        viewport,
        annotationMode: AnnotationMode.ENABLE,
        transform: [canvas.width / viewport.width, 0, 0, canvas.height / viewport.height, 0, 0]
      })
      await task.promise
    }).catch(() => {
      if (!cancelled) setFailed(true)
    })

    return () => {
      cancelled = true
      task?.cancel()
      canvas.width = 0
      canvas.height = 0
    }
  }, [nearby, number, pdf, zoom])

  return (
    <div
      ref={frame}
      className="relative mx-auto shrink-0 bg-white shadow-md"
      style={{ width: size.width * zoom, height: size.height * zoom }}
    >
      {nearby && !failed && <canvas ref={canvasRef} role="img" aria-label={`Página ${number}`} className="absolute inset-0 h-full w-full" />}
      {failed && <p className="absolute inset-0 grid place-items-center text-sm text-black">Não foi possível exibir a página {number}.</p>}
    </div>
  )
}

export default function PdfViewer({ vaultPath, file, hasRightSplitDivider = false }: {
  vaultPath: string
  file: VaultFileEntry
  hasRightSplitDivider?: boolean
}): JSX.Element {
  const scrollArea = useRef<HTMLDivElement>(null)
  const drag = useRef<{ pointerId: number; x: number; y: number; left: number; top: number } | null>(null)
  const zoomAnchor = useRef<{ x: number; y: number; viewportX: number; viewportY: number } | null>(null)
  const zoomValue = useRef(1)
  const scrollSaveTimeoutRef = useRef<number | null>(null)
  const [dragging, setDragging] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [document, setDocument] = useState<{ pdf: PDFDocumentProxy; size: PageSize } | null>(null)
  const [error, setError] = useState('')

  const persistScrollPosition = useCallback((): void => {
    const area = scrollArea.current
    if (!area || !document) return
    saveNoteViewState(vaultPath, file.relativePath, { scrollTop: area.scrollTop, scrollLeft: area.scrollLeft })
  }, [document, file.relativePath, vaultPath])

  const scheduleScrollPositionSave = useCallback((): void => {
    if (scrollSaveTimeoutRef.current !== null) window.clearTimeout(scrollSaveTimeoutRef.current)
    scrollSaveTimeoutRef.current = window.setTimeout(() => {
      scrollSaveTimeoutRef.current = null
      persistScrollPosition()
    }, 300)
  }, [persistScrollPosition])

  useEffect(() => {
    const flushScrollPosition = (): void => {
      if (scrollSaveTimeoutRef.current !== null) window.clearTimeout(scrollSaveTimeoutRef.current)
      scrollSaveTimeoutRef.current = null
      persistScrollPosition()
    }

    window.addEventListener('beforeunload', flushScrollPosition)
    window.addEventListener('pagehide', flushScrollPosition)
    return () => {
      window.removeEventListener('beforeunload', flushScrollPosition)
      window.removeEventListener('pagehide', flushScrollPosition)
      flushScrollPosition()
    }
  }, [persistScrollPosition])

  useEffect(() => {
    let cancelled = false
    let thread: Worker | undefined
    let worker: PDFWorker | undefined
    let task: PDFDocumentLoadingTask | undefined
    setDocument(null)
    setError('')

    const load = async (): Promise<void> => {
      try {
        const data = await window.electronAPI.readVaultPdf(vaultPath, file.relativePath)
        if (cancelled) return
        // An explicit port also works when the packaged renderer runs from a file URL.
        thread = new Worker(workerUrl, { type: 'module' })
        worker = PDFWorker.create({ port: thread })
        task = getDocument({
          data: new Uint8Array(data),
          worker,
          useWorkerFetch: false,
          BinaryDataFactory: PdfSupportFiles
        })
        const pdf = await task.promise
        if (cancelled) return
        const page = await pdf.getPage(1)
        if (cancelled) return
        const { width, height } = page.getViewport({ scale: 1 })
        const available = (scrollArea.current?.clientWidth ?? width) - PAGE_PADDING * 2
        const fittedZoom = Math.max(MIN_ZOOM, Math.min(1, available / width))
        const savedZoom = loadNoteViewState(vaultPath, file.relativePath)?.pdfZoom
        const initialZoom = typeof savedZoom === 'number' && Number.isFinite(savedZoom)
          ? Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, savedZoom))
          : fittedZoom
        zoomValue.current = initialZoom
        setZoom(initialZoom)
        setDocument({ pdf, size: { width, height } })
      } catch (cause) {
        if (cancelled) return
        setError(cause instanceof Error && cause.name === 'PasswordException'
          ? 'Este PDF está protegido por senha.'
          : 'Não foi possível abrir este PDF.')
      }
    }
    void load()

    return () => {
      cancelled = true
      const release = (): void => {
        worker?.destroy()
        thread?.terminate()
      }
      if (task) void task.destroy().then(release, release)
      else release()
    }
  }, [vaultPath, file.relativePath, file.updatedAt])

  useLayoutEffect(() => {
    const area = scrollArea.current
    if (!area || !document) return
    const savedViewState = loadNoteViewState(vaultPath, file.relativePath)
    const maximumScrollTop = Math.max(0, area.scrollHeight - area.clientHeight)
    const maximumScrollLeft = Math.max(0, area.scrollWidth - area.clientWidth)
    const savedScrollTop = savedViewState?.scrollTop ?? 0
    const savedScrollLeft = savedViewState?.scrollLeft ?? 0
    const hasLegacyZoom = savedViewState?.pdfZoom !== undefined
    area.scrollTop = !hasLegacyZoom && savedScrollTop > maximumScrollTop ? 0 : Math.min(savedScrollTop, maximumScrollTop)
    area.scrollLeft = !hasLegacyZoom && savedScrollLeft > maximumScrollLeft ? 0 : Math.min(savedScrollLeft, maximumScrollLeft)
  }, [document, file.relativePath, vaultPath])

  useLayoutEffect(() => {
    const area = scrollArea.current
    const anchor = zoomAnchor.current
    if (!area || !anchor) return
    area.scrollLeft = anchor.x * area.scrollWidth - anchor.viewportX
    area.scrollTop = anchor.y * area.scrollHeight - anchor.viewportY
    zoomAnchor.current = null
  }, [zoom])

  const changeZoom = (factor: number, pointer?: { x: number; y: number }): void => {
    const area = scrollArea.current
    const currentZoom = zoomValue.current
    const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, currentZoom * factor))
    if (!document || !area || nextZoom === currentZoom) return
    const rect = area.getBoundingClientRect()
    const viewportX = pointer ? pointer.x - rect.left : area.clientWidth / 2
    const viewportY = pointer ? pointer.y - rect.top : area.clientHeight / 2
    zoomAnchor.current = {
      x: (area.scrollLeft + viewportX) / area.scrollWidth,
      y: (area.scrollTop + viewportY) / area.scrollHeight,
      viewportX,
      viewportY
    }
    zoomValue.current = nextZoom
    saveNoteViewState(vaultPath, file.relativePath, { pdfZoom: nextZoom })
    setZoom(nextZoom)
  }

  useEffect(() => {
    const area = scrollArea.current
    if (!area) return

    const handleWheel = (event: WheelEvent): void => {
      if (!event.ctrlKey || !document || event.deltaY === 0) return
      event.preventDefault()
      changeZoom(Math.pow(ZOOM_STEP, -event.deltaY / 120), { x: event.clientX, y: event.clientY })
    }

    area.addEventListener('wheel', handleWheel, { passive: false })
    return () => area.removeEventListener('wheel', handleWheel)
  }, [document])

  const startDrag = (event: PointerEvent<HTMLDivElement>): void => {
    const area = scrollArea.current
    if (event.button !== 0 || !area) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, left: area.scrollLeft, top: area.scrollTop }
    setDragging(true)
  }

  const moveDrag = (event: PointerEvent<HTMLDivElement>): void => {
    const area = scrollArea.current
    const origin = drag.current
    if (!area || !origin || origin.pointerId !== event.pointerId) return
    area.scrollLeft = origin.left + origin.x - event.clientX
    area.scrollTop = origin.top + origin.y - event.clientY
  }

  const endDrag = (event: PointerEvent<HTMLDivElement>): void => {
    if (drag.current?.pointerId !== event.pointerId) return
    drag.current = null
    setDragging(false)
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col bg-surface-canvas" aria-label={`Visualizador de PDF: ${file.name}`}>
      <div className={`flex shrink-0 items-center justify-end gap-1 border-b border-surface-border bg-surface-bg py-1 ${hasRightSplitDivider ? 'pl-2 pr-4' : 'px-2'}`}>
        <IconButton size="sm" tooltip="Diminuir zoom" icon={<Minus className="h-4 w-4" />} disabled={!document || zoom <= MIN_ZOOM} onClick={() => changeZoom(1 / ZOOM_STEP)} />
        <output className="min-w-12 text-center text-xs tabular-nums text-content-secondary" aria-label="Zoom" title="Use Ctrl + roda do mouse para ajustar o zoom">{document ? `${Math.round(zoom * 100)}%` : '—'}</output>
        <IconButton size="sm" tooltip="Aumentar zoom" icon={<Plus className="h-4 w-4" />} disabled={!document || zoom >= MAX_ZOOM} onClick={() => changeZoom(ZOOM_STEP)} />
      </div>
      <div ref={scrollArea} onScroll={scheduleScrollPositionSave} tabIndex={0} aria-label="Páginas do PDF" className="min-h-0 flex-1 overflow-auto focus-visible:outline-accent">
        {document ? (
          <div
            className={`flex w-max min-w-full min-h-full select-none flex-col gap-4 ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
            style={{ padding: PAGE_PADDING }}
            onPointerDown={startDrag}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onLostPointerCapture={endDrag}
          >
            {Array.from({ length: document.pdf.numPages }, (_, index) => (
              <PdfPage key={index} pdf={document.pdf} number={index + 1} zoom={zoom} initialSize={document.size} scrollArea={scrollArea} />
            ))}
          </div>
        ) : (
          <div className="grid h-full place-items-center p-4 text-center text-sm text-content-secondary" role={error ? 'alert' : 'status'}>
            {error || 'Carregando PDF…'}
          </div>
        )}
      </div>
    </section>
  )
}
