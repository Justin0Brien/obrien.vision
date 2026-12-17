export type View = { x: number; y: number; scale: number }
export type Point = { x: number; y: number }

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

export function zoomAt(view: View, scale: number, point: Point): View {
  const ratio = scale / view.scale
  return { scale, x: point.x - (point.x - view.x) * ratio, y: point.y - (point.y - view.y) * ratio }
}

export function constrainView(view: View, width: number, height: number): View {
  // Keep the centre crosshair over the image, including when zoomed out.
  return {
    ...view,
    x: clamp(view.x, -(width / 2 - 0.5) * view.scale, (width / 2 - 0.5) * view.scale),
    y: clamp(view.y, -(height / 2 - 0.5) * view.scale, (height / 2 - 0.5) * view.scale),
  }
}

export function sourceAtCentre(view: View, width: number, height: number): Point {
  return { x: clamp(Math.floor(width / 2 - view.x / view.scale), 0, width - 1),
    y: clamp(Math.floor(height / 2 - view.y / view.scale), 0, height - 1) }
}
