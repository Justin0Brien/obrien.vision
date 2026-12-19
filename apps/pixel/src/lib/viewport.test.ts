import { describe, expect, it } from 'vitest'
import { constrainCrosshair, constrainView, isOverImage, pointForSource, sourceAtCentre, sourceAtPoint, zoomAt } from './viewport'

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
  it('picks any part of a fitted image without moving it', () => {
    const view = { x: 0, y: 0, scale: 0.5 }
    expect(sourceAtPoint(view, 600, 400, { x: -120, y: 80 })).toEqual({ x: 60, y: 360 })
    expect(isOverImage({ x: 0, y: 110 }, view, 600, 400)).toBe(false)
    expect(isOverImage({ x: 149, y: 99 }, view, 600, 400)).toBe(true)
  })
  it('clamps a dragged crosshair to pixel centres at image edges, including a 1px image', () => {
    const view = { x: 10, y: -20, scale: 2 }
    const crosshair = constrainCrosshair({ x: -10000, y: 10000 }, view, 100, 80)
    expect(sourceAtPoint(view, 100, 80, crosshair)).toEqual({ x: 0, y: 79 })
    expect(constrainCrosshair({ x: 100, y: 100 }, view, 1, 1)).toEqual({ x: 10, y: -20 })
  })
  it('keeps an off-centre crosshair over the image when panning to either edge', () => {
    const crosshair = { x: 150, y: -50 }
    for (const direction of [-1, 1]) {
      const view = constrainView({ x: direction * 10000, y: direction * 10000, scale: 3 }, 100, 80, crosshair)
      expect(sourceAtPoint(view, 100, 80, crosshair)).toEqual(direction === 1 ? { x: 0, y: 0 } : { x: 99, y: 79 })
    }
  })
  it('preserves the selected source pixel through zoom, Fit and resize', () => {
    const source = { x: 497, y: 11 }
    const original = { x: 20, y: -30, scale: 0.75 }
    const crosshair = pointForSource(original, 601, 401, source)
    const zoomed = zoomAt(original, 4, crosshair)
    expect(sourceAtPoint(zoomed, 601, 401, crosshair)).toEqual(source)
    for (const scale of [0.1, 0.3333, 1.25]) {
      const fitted = { x: 0, y: 0, scale }
      const selection = pointForSource(fitted, 601, 401, source)
      expect(sourceAtPoint(fitted, 601, 401, selection)).toEqual(source)
    }
  })
})
