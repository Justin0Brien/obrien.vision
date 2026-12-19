export type View = { x: number; y: number; scale: number }
export type Point = { x: number; y: number }

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

export function zoomAt(view: View, scale: number, point: Point): View {
  const ratio = scale / view.scale
  return { scale, x: point.x - (point.x - view.x) * ratio, y: point.y - (point.y - view.y) * ratio }
}

export function constrainView(view: View, width: number, height: number, crosshair: Point = { x: 0, y: 0 }): View {
  // Keep the selected crosshair over a valid source pixel while panning.
  return {
    ...view,
    x: clamp(view.x, crosshair.x - (width / 2 - 0.5) * view.scale, crosshair.x + (width / 2 - 0.5) * view.scale),
    y: clamp(view.y, crosshair.y - (height / 2 - 0.5) * view.scale, crosshair.y + (height / 2 - 0.5) * view.scale),
  }
}

export function sourceAtPoint(view: View, width: number, height: number, point: Point): Point {
  return { x: clamp(Math.floor(width / 2 + (point.x - view.x) / view.scale), 0, width - 1),
    y: clamp(Math.floor(height / 2 + (point.y - view.y) / view.scale), 0, height - 1) }
}

export function sourceAtCentre(view: View, width: number, height: number): Point {
  return sourceAtPoint(view, width, height, { x: 0, y: 0 })
}

export function pointForSource(view: View, width: number, height: number, source: Point): Point {
  return { x: view.x + (source.x + 0.5 - width / 2) * view.scale,
    y: view.y + (source.y + 0.5 - height / 2) * view.scale }
}

export function constrainCrosshair(point: Point, view: View, width: number, height: number): Point {
  return { x: clamp(point.x, view.x - (width / 2 - 0.5) * view.scale, view.x + (width / 2 - 0.5) * view.scale),
    y: clamp(point.y, view.y - (height / 2 - 0.5) * view.scale, view.y + (height / 2 - 0.5) * view.scale) }
}

export function isOverImage(point: Point, view: View, width: number, height: number): boolean {
  return Math.abs(point.x - view.x) < width * view.scale / 2 && Math.abs(point.y - view.y) < height * view.scale / 2
}
