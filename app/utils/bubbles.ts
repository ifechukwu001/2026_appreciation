export interface BubbleSlot {
  /** Horizontal position when motion is off, as a percentage of the viewport width. */
  x: number
  y: number
  sizeMin: number
  sizeVw: number
  sizeMax: number
  /** Seconds for one right-to-left crossing. Deliberately slow. */
  duration: number
  /** Starting point on the crossing loop (0 = just entering from the right). */
  phase: number
  swayX: number
  swayY: number
  swayDuration: number
  opacity: number
  tone: 0 | 1 | 2
}

/** Small deterministic PRNG so server and client produce the same scatter. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0

  return () => {
    state = (state + 0x6D2B79F5) >>> 0
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296
  }
}

const round = (value: number, places = 2): number => Number(value.toFixed(places))

/**
 * Builds an intentionally irregular, non-grid scatter for the current bubbles.
 * Positions, sizes, speeds, phases, wander and opacity all vary independently.
 * Featured bubbles are larger and a little more present, but still drift freely.
 */
export function createBubbleSlots(
  bubbles: ReadonlyArray<{ featured: boolean }>,
  seed: number,
): BubbleSlot[] {
  const random = mulberry32(seed || 1)

  return bubbles.map((bubble) => {
    const featured = bubble.featured
    const baseSize = featured
      ? 3.6 + random() * 1.1
      : 1.9 + Math.pow(random(), 1.6) * 2.3

    const sizeMin = round(baseSize)
    const sizeVw = round(baseSize * 1.35)
    const sizeMax = round(baseSize * 1.22)
    const duration = featured ? 88 + random() * 56 : 70 + random() * 74
    const swayXDirection = random() < 0.5 ? -1 : 1
    const swayYDirection = random() < 0.5 ? -1 : 1
    const swayX = (6 + random() * 14) * swayXDirection
    const swayY = (8 + random() * 16) * swayYDirection
    const swayDuration = 11 + random() * 12
    const opacity = featured ? 0.64 + random() * 0.18 : 0.34 + random() * 0.32
    const tone = Math.floor(random() * 3) as 0 | 1 | 2

    return {
      x: round(2 + random() * 86),
      y: round(3 + random() * 86),
      sizeMin,
      sizeVw,
      sizeMax,
      duration: round(duration),
      phase: round(0.04 + random() * 0.72, 3),
      swayX: round(swayX),
      swayY: round(swayY),
      swayDuration: round(swayDuration),
      opacity: round(opacity),
      tone,
    }
  })
}

export function bubbleSlotStyle(slot: BubbleSlot, index: number): Record<string, string> {
  return {
    '--bubble-left': `${slot.x}%`,
    '--bubble-top': `${slot.y}%`,
    '--bubble-size': `clamp(${slot.sizeMin}rem, ${slot.sizeVw}vw, ${slot.sizeMax}rem)`,
    '--bubble-duration': `${slot.duration}s`,
    '--bubble-delay': `${-(slot.duration * slot.phase).toFixed(2)}s`,
    '--bubble-sway-x': `${slot.swayX}px`,
    '--bubble-sway-y': `${slot.swayY}px`,
    '--bubble-sway-duration': `${slot.swayDuration}s`,
    '--bubble-sway-delay': `${-(slot.swayDuration * slot.phase).toFixed(2)}s`,
    '--bubble-opacity': `${slot.opacity}`,
    '--bubble-index': `${index}`,
  }
}
