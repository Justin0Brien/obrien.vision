import { describe, expect, it } from 'vitest'
import { samplePixels } from './sampling'

describe('image sampling', () => {
  const image = { width: 3, height: 3, data: new Uint8ClampedArray([
    255, 0, 0, 255, 0, 255, 0, 255, 255, 0, 0, 255,
    0, 0, 255, 255, 0, 0, 0, 255, 255, 255, 255, 255,
    255, 0, 0, 255, 0, 0, 0, 255, 255, 0, 0, 255,
  ]) }
  it('reads the source pixel, independent of display scale', () => {
    expect(samplePixels(image, 1.9, 0.3, 0)).toEqual({ rgb: [0, 255, 0], x: 1, y: 0, count: 1 })
  })
  it('uses a circle rather than the bounding square', () => {
    expect(samplePixels(image, 1, 1, 1)).toEqual({ rgb: [51, 102, 102], x: 1, y: 1, count: 5 })
  })
  it('clips the average at image edges and rejects out-of-image coordinates', () => {
    expect(samplePixels(image, 0, 0, 1)).toEqual({ rgb: [85, 85, 85], x: 0, y: 0, count: 3 })
    expect(samplePixels(image, -1, 0, 0)).toBeNull()
    expect(samplePixels(image, 3, 0, 0)).toBeNull()
  })
  it('composites transparent areas on white paper', () => {
    const transparent = { width: 2, height: 1, data: new Uint8ClampedArray([255, 0, 0, 0, 255, 0, 0, 128]) }
    expect(samplePixels(transparent, 0, 0, 0)?.rgb).toEqual([255, 255, 255])
    expect(samplePixels(transparent, 1, 0, 0)?.rgb).toEqual([255, 127, 127])
  })
})
