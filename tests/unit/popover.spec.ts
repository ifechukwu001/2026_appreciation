import { describe, expect, it } from 'vitest'
import { computePopoverPosition } from '#shared/utils/popover'

const anchor = { top: 100, left: 200, width: 100, height: 100, bottom: 200, right: 300 }
const viewport = { width: 800, height: 600 }

describe('computePopoverPosition', () => {
  it('places the card below the bubble when there is room', () => {
    expect(computePopoverPosition(anchor, { width: 300, height: 200 }, viewport)).toEqual({
      top: 214,
      left: 100,
      placement: 'bottom',
    })
  })

  it('flips above the bubble when the space below is too small', () => {
    const lowAnchor = { top: 400, left: 200, width: 100, height: 100, bottom: 500, right: 300 }
    const position = computePopoverPosition(lowAnchor, { width: 300, height: 200 }, viewport)

    expect(position.placement).toBe('top')
    expect(position.top).toBe(186)
    expect(position.left).toBe(100)
  })

  it('clamps against the left edge of the viewport', () => {
    const edgeAnchor = { top: 100, left: 10, width: 50, height: 50, bottom: 150, right: 60 }
    const position = computePopoverPosition(edgeAnchor, { width: 300, height: 200 }, viewport)

    expect(position.left).toBe(12)
    expect(position.top).toBe(164)
  })

  it('clamps against the right edge of the viewport', () => {
    const edgeAnchor = { top: 100, left: 740, width: 40, height: 40, bottom: 140, right: 780 }
    const position = computePopoverPosition(edgeAnchor, { width: 300, height: 200 }, viewport)

    expect(position.left).toBe(488)
    expect(position.left + 300).toBeLessThanOrEqual(800 - 12)
  })

  it('keeps the top edge on screen even if the card is taller than the viewport', () => {
    const position = computePopoverPosition(anchor, { width: 300, height: 700 }, viewport)
    expect(position.top).toBe(12)
  })

  it('supports a custom gap and padding', () => {
    expect(computePopoverPosition(anchor, { width: 300, height: 200 }, viewport, { gap: 20, padding: 8 })).toEqual({
      top: 220,
      left: 100,
      placement: 'bottom',
    })
  })
})
