import { describe, expect, it } from 'vitest'
import { constrainView, sourceAtCentre, zoomAt } from './viewport'

describe('touch viewport geometry', () => {
  it('keeps the same image point beneath the fingers when pinching', () => {
    const original = { x: 50, y: -30, scale: 0.5 }
    const fingers = { x: 100, y: 120 }
    const next = zoomAt(original, 2, fingers)
    expect((fingers.x - next.x) / next.scale).toBe((fingers.x - original.x) / original.scale)
    expect((fingers.y - next.y) / next.scale).toBe((fingers.y - original.y) / original.scale)
  })
  it('never pans the centre crosshair beyond the image', () => {
    const v = constrainView({ x: 10000, y: -10000, scale: 3 }, 100, 80)
    expect(sourceAtCentre(v, 100, 80)).toEqual({ x: 0, y: 79 })
  })
  it('maps an odd image centre and one-pixel movement correctly', () => {
    expect(sourceAtCentre({ x: 0, y: 0, scale: 1 }, 5, 3)).toEqual({ x: 2, y: 1 })
    expect(sourceAtCentre({ x: -0.5, y: 0, scale: 0.5 }, 5, 3)).toEqual({ x: 3, y: 1 })
  })
})
