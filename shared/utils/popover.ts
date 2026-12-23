export interface PopoverRect {
  top: number
  left: number
  width: number
  height: number
  bottom: number
  right: number
}

export interface PopoverPlacement {
  top: number
  left: number
  placement: 'top' | 'bottom'
}

interface PopoverOptions {
  gap?: number
  padding?: number
}

function clamp(value: number, minimum: number, maximum: number): number {
  if (maximum < minimum) {
    return minimum
  }
  return Math.min(Math.max(value, minimum), maximum)
}

/**
 * Places a preview card near its anchor, flipping above/below and clamping to
 * the viewport so it is never cut off at the edges.
 */
export function computePopoverPosition(
  anchor: PopoverRect,
  card: { width: number; height: number },
  viewport: { width: number; height: number },
  options: PopoverOptions = {},
): PopoverPlacement {
  const gap = options.gap ?? 14
  const padding = options.padding ?? 12

  const spaceBelow = viewport.height - anchor.bottom - gap - padding
  const spaceAbove = anchor.top - gap - padding
  const placement: 'top' | 'bottom' = spaceBelow >= card.height || spaceBelow >= spaceAbove ? 'bottom' : 'top'

  const rawTop = placement === 'bottom'
    ? anchor.bottom + gap
    : anchor.top - gap - card.height

  const top = clamp(rawTop, padding, viewport.height - card.height - padding)
  const centeredLeft = anchor.left + (anchor.width / 2) - (card.width / 2)
  const left = clamp(centeredLeft, padding, viewport.width - card.width - padding)

  return { top, left, placement }
}
