import { useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react'

export function useAnchoredMenuPosition(
  open: boolean,
  triggerRef: RefObject<HTMLElement>
): CSSProperties {
  const [position, setPosition] = useState<CSSProperties>({})

  useLayoutEffect(() => {
    const trigger = triggerRef.current
    if (!open || !trigger) return

    const updatePosition = (): void => {
      const rect = trigger.getBoundingClientRect()
      const width = Math.min(Math.max(224, rect.width), window.innerWidth - 16)
      const availableBelow = window.innerHeight - rect.bottom - 8
      const availableAbove = rect.top - 8
      const above = availableBelow < 220 && availableAbove > availableBelow
      setPosition({
        left: Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)),
        ...(above ? { bottom: window.innerHeight - rect.top + 4 } : { top: rect.bottom + 4 }),
        width,
        maxHeight: Math.max(80, Math.min(384, (above ? availableAbove : availableBelow) - 4))
      })
    }

    updatePosition()
    const observer = new ResizeObserver(updatePosition)
    observer.observe(trigger)
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [open, triggerRef])

  return position
}
