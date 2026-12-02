type Axis = 'x' | 'y'

export function moveInOrder<T>(items: T[], from: number, to: number): T[] {
  if (from < 0 || from >= items.length || from === to) return items
  const next = [...items]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

function motionEnabled(): boolean {
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function setDragPreview(event: React.DragEvent<HTMLElement>): void {
  const source = event.currentTarget
  const rect = source.getBoundingClientRect()
  const preview = source.cloneNode(true) as HTMLElement
  preview.classList.add('workspace-drag-preview')
  preview.setAttribute('aria-hidden', 'true')
  preview.inert = true
  Object.assign(preview.style, {
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`
  })
  document.body.append(preview)
  event.dataTransfer.setDragImage(preview, event.clientX - rect.left, event.clientY - rect.top)
  requestAnimationFrame(() => preview.remove())
}

export function createDragReorder(axis: Axis) {
  let items: HTMLElement[] = []
  let from = -1
  let to = -1
  const shifts = new Map<HTMLElement, { offset: number; animation?: Animation }>()
  const position = (element: HTMLElement) => axis === 'x' ? element.offsetLeft : element.offsetTop
  const size = (element: HTMLElement) => axis === 'x' ? element.offsetWidth : element.offsetHeight
  const translate = (offset: number) => axis === 'x' ? `${offset}px 0px` : `0px ${offset}px`

  function shift(element: HTMLElement, offset: number): void {
    const previous = shifts.get(element)
    if ((previous?.offset ?? 0) === offset) return
    const start = getComputedStyle(element).translate
    previous?.animation?.cancel()
    element.style.translate = offset ? translate(offset) : ''
    const animation = motionEnabled()
      ? element.animate([{ translate: start }, { translate: translate(offset) }], {
          duration: 140,
          easing: 'ease-out'
        })
      : undefined
    shifts.set(element, { offset, animation })
  }

  function reset(): void {
    for (const [element, { animation }] of shifts) {
      animation?.cancel()
      element.style.removeProperty('translate')
    }
    items[from]?.removeAttribute('data-drag-placeholder')
    shifts.clear()
    items = []
    from = -1
    to = -1
  }

  function preview(elements: HTMLElement[], source: HTMLElement, cursor: number): void {
    const sourceIndex = elements.indexOf(source)
    if (sourceIndex < 0 || elements.length < 2) return
    if (items[from] !== source) reset()
    const sourceRect = source.getBoundingClientRect()
    const coordinate = cursor - (axis === 'x' ? sourceRect.left : sourceRect.top) + position(source)
    let target = sourceIndex
    for (const [index, element] of elements.entries()) {
      const midpoint = position(element) + size(element) / 2
      if (index < sourceIndex && coordinate < midpoint) {
        target = index
        break
      }
      if (index > sourceIndex && coordinate > midpoint) target = index
    }
    if (items[from] === source && target === to) return
    items = elements
    from = sourceIndex
    to = target
    source.toggleAttribute('data-drag-placeholder', from !== to)
    const extent = items[from + 1]
      ? position(items[from + 1]) - position(source)
      : position(source) - position(items[from - 1]) - size(items[from - 1]) + size(source)
    for (const [index, element] of items.entries()) {
      const offset = index >= to && index < from ? extent : index <= to && index > from ? -extent : 0
      shift(element, offset)
    }
  }

  function finish(commit: (from: number, to: number) => void): boolean {
    if (from < 0) return false
    const source = items[from]
    const original = from
    const destination = to
    const starts = motionEnabled() ? items.map((item) => [item, item.getBoundingClientRect()] as const) : []
    reset()
    if (original === destination) return true
    commit(original, destination)
    requestAnimationFrame(() => {
      for (const [item, start] of starts) {
        if (!item.isConnected) continue
        const end = item.getBoundingClientRect()
        const offset = axis === 'x' ? start.left - end.left : start.top - end.top
        item.animate(
          item === source ? [{ opacity: 0.65, scale: 0.97 }, { opacity: 1, scale: 1 }]
            : [{ translate: translate(offset) }, { translate: '0px 0px' }],
          { duration: 160, easing: 'ease-out' }
        )
      }
    })
    return true
  }

  return { preview, finish, reset }
}
