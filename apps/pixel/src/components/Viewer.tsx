import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowDownLeft, Focus, Hand, ImageIcon, Maximize2, Minimize2, Minus, Plus, RotateCcw } from 'lucide-react'
import type { LoadedImage } from '../lib/image'
import { clamp, constrainCrosshair, constrainView, isOverImage, pointForSource, sourceAtPoint, zoomAt } from '../lib/viewport'
import type { Point, View } from '../lib/viewport'
import { sampleCanvas } from '../lib/sampling'
import type { Sample } from '../lib/sampling'

type Props = {
  image: LoadedImage | null
  radius: number
  focus: boolean
  onFocus: () => void
  onSample: (sample: Sample) => void
  onOpen: () => void
  loading: string
}

export default function Viewer({ image, radius, focus, onFocus, onSample, onOpen, loading }: Props) {
  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const pointers = useRef(new Map<number, Point>())
  const frame = useRef(0)
  const initialFit = useRef(1)
  const live = useRef({ view: { x: 0, y: 0, scale: 1 }, crosshair: { x: 0, y: 0 } })
  const [viewport, setViewport] = useState(live.current)
  const { view, crosshair } = viewport
  const [dragging, setDragging] = useState(false)
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 })
  const lastTap = useRef({ time: 0, x: 0, y: 0 })
  const press = useRef({ x: 0, y: 0, time: 0, multi: false, moved: false, crosshair: false })

  const update = useCallback((next: View, selection = live.current.crosshair) => {
    if (!image) return
    const scale = clamp(next.scale, Math.min(initialFit.current, 0.05), Math.max(32, initialFit.current * 16))
    live.current = { view: constrainView({ ...next, scale }, image.canvas.width, image.canvas.height, selection), crosshair: selection }
    if (!frame.current) frame.current = requestAnimationFrame(() => {
      frame.current = 0
      setViewport(live.current)
    })
  }, [image])

  const fit = useCallback((reset = false) => {
    if (!image || !stage.current) return
    const { width, height } = stage.current.getBoundingClientRect()
    const fitScale = Math.min(width / image.canvas.width, height / image.canvas.height)
    const selected = sourceAtPoint(live.current.view, image.canvas.width, image.canvas.height, live.current.crosshair)
    const next = { x: 0, y: 0, scale: fitScale }
    initialFit.current = fitScale
    update(next, reset ? { x: 0, y: 0 } : pointForSource(next, image.canvas.width, image.canvas.height, selected))
  }, [image, update])

  useEffect(() => {
    const element = stage.current!
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (!width || !height) return
      setDimensions({ width, height })
      if (image) {
        const nextFit = Math.min(width / image.canvas.width, height / image.canvas.height)
        const { view: current, crosshair: selection } = live.current
        const wasFit = Math.abs(current.scale - initialFit.current) < 0.001
        initialFit.current = nextFit
        if (wasFit) {
          const source = sourceAtPoint(current, image.canvas.width, image.canvas.height, selection)
          const next = { x: 0, y: 0, scale: nextFit }
          update(next, pointForSource(next, image.canvas.width, image.canvas.height, source))
        } else {
          const inset = Math.min(32, width / 4, height / 4)
          const nextSelection = { x: clamp(selection.x, -width / 2 + inset, width / 2 - inset), y: clamp(selection.y, -height / 2 + inset, height / 2 - inset) }
          update({ ...current, x: current.x + nextSelection.x - selection.x, y: current.y + nextSelection.y - selection.y }, nextSelection)
        }
      }
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [image, update])

  useEffect(() => {
    if (!image || !canvas.current) return
    const target = canvas.current
    target.width = image.canvas.width; target.height = image.canvas.height
    target.getContext('2d')!.drawImage(image.canvas, 0, 0)
    pointers.current.clear()
    lastTap.current.time = 0
    setDragging(false)
    fit(true)
  }, [image, fit])

  useEffect(() => {
    if (!image) return
    const point = sourceAtPoint(view, image.canvas.width, image.canvas.height, crosshair)
    const sample = sampleCanvas(image.canvas, point.x, point.y, radius)
    if (sample) onSample(sample)
  }, [image, view, crosshair, radius, onSample])

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const zoom = useCallback((factor: number, point = live.current.crosshair) => {
    const current = live.current.view
    const scale = clamp(current.scale * factor, Math.min(initialFit.current, 0.05), Math.max(32, initialFit.current * 16))
    update(zoomAt(current, scale, point))
  }, [update])

  useEffect(() => {
    const element = stage.current!
    const wheel = (event: WheelEvent) => {
      if (!image || (event.target as HTMLElement).closest('button')) return
      event.preventDefault()
      const rect = element.getBoundingClientRect()
      // Zoom towards the mouse; the crosshair stays in place.
      zoom(Math.exp(-event.deltaY * (event.ctrlKey ? 0.012 : 0.002)), {
        x: event.clientX - rect.left - rect.width / 2,
        y: event.clientY - rect.top - rect.height / 2,
      })
    }
    element.addEventListener('wheel', wheel, { passive: false })
    return () => element.removeEventListener('wheel', wheel)
  }, [image, zoom])

  const pointFromEvent = (event: React.PointerEvent): Point => {
    const rect = stage.current!.getBoundingClientRect()
    return { x: event.clientX - rect.left - rect.width / 2, y: event.clientY - rect.top - rect.height / 2 }
  }

  function pick(point: Point, draggingCrosshair = false) {
    if (!image) return
    const current = live.current.view
    if (!draggingCrosshair && !isOverImage(point, current, image.canvas.width, image.canvas.height)) return
    const rect = stage.current!.getBoundingClientRect()
    const visible = { x: clamp(point.x, -rect.width / 2 + 1, rect.width / 2 - 1), y: clamp(point.y, -rect.height / 2 + 1, rect.height / 2 - 1) }
    update(current, constrainCrosshair(visible, current, image.canvas.width, image.canvas.height))
  }

  function pointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (!image || loading || event.button > 0 || (event.target as HTMLElement).closest('button,a')) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const point = pointFromEvent(event)
    pointers.current.set(event.pointerId, point)
    if (pointers.current.size === 1) press.current = { ...point, time: Date.now(), multi: false, moved: false,
      crosshair: Math.hypot(point.x - live.current.crosshair.x, point.y - live.current.crosshair.y) <= 30 }
    else { press.current.multi = true; lastTap.current.time = 0 }
    setDragging(true)
  }

  function pointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const previous = pointers.current.get(event.pointerId)
    if (!previous) return
    const before = [...pointers.current.values()]
    const next = pointFromEvent(event)
    pointers.current.set(event.pointerId, next)
    const after = [...pointers.current.values()]
    if (Math.hypot(next.x - press.current.x, next.y - press.current.y) >= 5) {
      press.current.moved = true
      lastTap.current.time = 0
    }
    if (before.length === 1) {
      if (!press.current.moved) return
      if (press.current.crosshair && !press.current.multi) pick(next, true)
      else {
        const current = live.current.view
        update({ ...current, x: current.x + next.x - previous.x, y: current.y + next.y - previous.y })
      }
    } else if (before.length === 2) {
      const midpoint = (points: Point[]) => ({ x: (points[0].x + points[1].x) / 2, y: (points[0].y + points[1].y) / 2 })
      const distance = (points: Point[]) => Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y)
      const oldMid = midpoint(before), newMid = midpoint(after)
      const ratio = distance(after) / Math.max(1, distance(before))
      const current = live.current.view
      const nextScale = clamp(current.scale * ratio, Math.min(initialFit.current, 0.05), Math.max(32, initialFit.current * 16))
      const nextView = zoomAt(current, nextScale, oldMid)
      update({ ...nextView, x: nextView.x + newMid.x - oldMid.x, y: nextView.y + newMid.y - oldMid.y })
    }
  }

  function pointerUp(event: React.PointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(event.pointerId)) return
    const point = pointFromEvent(event)
    if (event.type === 'pointerup' && !press.current.multi && !press.current.moved && Date.now() - press.current.time < 300
      && Math.hypot(point.x - press.current.x, point.y - press.current.y) < 5) {
      pick(point)
      const last = lastTap.current
      if (Date.now() - last.time < 350 && Math.hypot(point.x - last.x, point.y - last.y) < 35) {
        if (live.current.view.scale > initialFit.current * 1.4) fit()
        else zoom(2.5, point)
        lastTap.current.time = 0
      } else lastTap.current = { ...point, time: Date.now() }
    }
    pointers.current.delete(event.pointerId)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
    if (!pointers.current.size) setDragging(false)
  }

  const diameter = (radius * 2 + 1) * view.scale
  const resized = image && (image.canvas.width !== image.originalWidth || image.canvas.height !== image.originalHeight)
  const point = image ? sourceAtPoint(view, image.canvas.width, image.canvas.height, crosshair) : null
  const selectionTransform = { transform: `translate(${crosshair.x}px, ${crosshair.y}px)` }

  return <div
    ref={stage}
    className={`viewer ${dragging ? 'is-dragging' : ''} ${dragging && press.current.crosshair && !press.current.multi ? 'is-moving-crosshair' : ''}`}
    data-testid="viewer"
    aria-label="Image explorer. Tap or click to place the crosshair, or drag the crosshair to pick a colour. Drag elsewhere to move the image. Pinch or scroll to zoom. Arrow keys move by one image pixel."
    role="region"
    tabIndex={0}
    onPointerDown={pointerDown}
    onPointerMove={pointerMove}
    onPointerUp={pointerUp}
    onPointerCancel={pointerUp}
    onLostPointerCapture={event => { pointers.current.delete(event.pointerId); if (!pointers.current.size) setDragging(false) }}
    onKeyDown={event => {
      if ((event.target as HTMLElement).closest('button')) return
      const current = live.current.view
      const step = current.scale * (event.shiftKey ? 10 : 1)
      const moves: Record<string, Point> = { ArrowLeft: { x: step, y: 0 }, ArrowRight: { x: -step, y: 0 }, ArrowUp: { x: 0, y: step }, ArrowDown: { x: 0, y: -step } }
      if (moves[event.key]) {
        event.preventDefault()
        update({ ...current, x: current.x + moves[event.key].x, y: current.y + moves[event.key].y })
      } else if (event.key === '+' || event.key === '=') { event.preventDefault(); zoom(1.25) }
      else if (event.key === '-') { event.preventDefault(); zoom(0.8) }
      else if (event.key === '0') fit()
    }}
  >
    {image && <canvas ref={canvas} className="image-canvas" aria-label={image.name} style={{
      transform: `translate(${view.x - image.canvas.width * view.scale / 2}px, ${view.y - image.canvas.height * view.scale / 2}px) scale(${view.scale})`,
      imageRendering: view.scale >= 6 ? 'pixelated' : 'auto',
    }} />}
    <div className="viewer-topline">
      <span className="image-tag" title={image?.note}><ImageIcon size={14} />{image?.demo ? 'A LITTLE INSPIRATION TO BEGIN' : resized ? 'OPTIMISED IMAGE' : image ? 'YOUR IMAGE, UP CLOSE' : 'YOUR COLOUR EXPLORER'}</span>
      <button className="glass-button" onClick={onFocus} title={focus ? 'Exit focus view (Esc)' : 'Focus view'} aria-label={focus ? 'Exit focus view' : 'Enter focus view'}>{focus ? <Minimize2 size={18} /> : <Maximize2 size={18} />}</button>
    </div>
    {image && <>
      <div className="crosshair" style={selectionTransform} aria-hidden="true">
        <span className="crosshair-target" title="Drag to move the crosshair" />
        {radius > 0 && <span className="sample-ring" style={{ width: diameter, height: diameter }} />}
        <span className="crosshair-ring" /><i className="cross-top" /><i className="cross-right" /><i className="cross-bottom" /><i className="cross-left" /><span className="cross-dot" />
      </div>
      {!dragging && <div className="gesture-hint"><Hand size={14} /><span>Tap to pick<span className="hint-divider">·</span>Drag image to explore</span></div>}
      <div className="viewer-bottomline">
        <div className="image-caption"><span>{image.demo ? 'A moment in the Dolomites' : image.name}</span><small>{image.demo ? 'See a little differently.' : `${image.canvas.width.toLocaleString()} × ${image.canvas.height.toLocaleString()}${resized ? ' · optimised' : ''}`}</small></div>
        <div className="zoom-tools" aria-label="Image zoom controls">
          <button onClick={() => zoom(0.8)} aria-label="Zoom out" title="Zoom out (−)"><Minus size={17} /></button>
          <button className="zoom-level" onClick={() => zoom(1 / live.current.view.scale)} title="View at actual size" aria-label={`Zoom ${Math.round(view.scale * 100)} percent. Show actual size.`}>{Math.round(view.scale * 100)}<span>%</span></button>
          <button onClick={() => zoom(1.25)} aria-label="Zoom in" title="Zoom in (+)"><Plus size={17} /></button>
          <span className="tool-divider" />
          <button onClick={() => fit()} aria-label="Fit image" title="Fit image (0)"><Focus size={18} /></button>
          <button className="reset-tool" onClick={() => fit(true)} aria-label="Reset image position" title="Reset image"><RotateCcw size={16} /></button>
        </div>
      </div>
      <span className="pixel-coordinate" style={selectionTransform}>{point ? `${point.x + 1}, ${point.y + 1}` : ''}<span>px</span></span>
    </>}
    {!image && !loading && <div className="empty-state"><div className="empty-icon"><Focus size={32} strokeWidth={1.2} /></div><h1>There’s a colour<br />in every detail.</h1><p>Open an image. Find your shade.<br />Discover the pencil to bring it to life.</p><button className="primary-button" onClick={onOpen}><Plus size={18} />Open an image</button><small>Or drop an image anywhere</small><ArrowDownLeft className="empty-arrow" size={45} strokeWidth={1} /></div>}
    {loading && <div className="loading-overlay" role="status"><span className="spinner" /><span>{loading}</span><small>Everything happens on your device.</small></div>}
    {dimensions.width === 0 && <span className="sr-only">Preparing image viewer</span>}
  </div>
}
