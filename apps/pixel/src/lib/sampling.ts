import type { RGB } from './colour'

export type PixelBuffer = { width: number; height: number; data: Uint8ClampedArray }
export type Sample = { rgb: RGB; count: number; x: number; y: number }

// An arithmetic sRGB mean within a true circle in source-image pixels.
// Transparent pixels are composited on white, matching the viewer's paper.
export function samplePixels(image: PixelBuffer, x: number, y: number, radius: number): Sample | null {
  x = Math.floor(x); y = Math.floor(y)
  radius = Math.max(0, Math.floor(radius))
  if (x < 0 || y < 0 || x >= image.width || y >= image.height) return null
  const total = [0, 0, 0]
  let count = 0
  for (let sy = Math.max(0, y - radius); sy <= Math.min(image.height - 1, y + radius); sy++) {
    for (let sx = Math.max(0, x - radius); sx <= Math.min(image.width - 1, x + radius); sx++) {
      if ((sx - x) ** 2 + (sy - y) ** 2 > radius ** 2) continue
      const i = (sy * image.width + sx) * 4
      const alpha = image.data[i + 3] / 255
      for (let c = 0; c < 3; c++) total[c] += image.data[i + c] * alpha + 255 * (1 - alpha)
      count++
    }
  }
  return { rgb: total.map(v => Math.round(v / count)) as unknown as RGB, count, x, y }
}

// Only read the small patch we need; avoid copying a whole photograph per move.
export function sampleCanvas(canvas: HTMLCanvasElement, x: number, y: number, radius: number): Sample | null {
  x = Math.floor(x); y = Math.floor(y)
  if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return null
  const left = Math.max(0, x - radius), top = Math.max(0, y - radius)
  const width = Math.min(canvas.width - left, x + radius + 1 - left)
  const height = Math.min(canvas.height - top, y + radius + 1 - top)
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  const result = samplePixels(context.getImageData(left, top, width, height), x - left, y - top, radius)
  return result ? { ...result, x, y } : null
}
