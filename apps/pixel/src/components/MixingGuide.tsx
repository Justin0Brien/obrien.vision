import { Bookmark, ChevronDown, Copy, FlaskConical, Info } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { MEDIA, PAPERS } from '../lib/art'
import type { Material, Medium, Paper } from '../lib/art'
import { matchLabel } from '../lib/colour'
import { recipeText } from '../lib/mixing'
import type { MixingResult } from '../lib/mixing'

type Props = {
  target: string
  materials: Material[]
  medium: Medium
  paper: Paper
  maxComponents: 2 | 3
  onPaper: (paper: Paper) => void
  onComponents: (count: 2 | 3) => void
  onCopy: (text: string) => Promise<boolean>
  onSave: (recipe: string) => void
}

export default function MixingGuide({ target, materials, medium, paper, maxComponents, onPaper, onComponents, onCopy, onSave }: Props) {
  const [open, setOpen] = useState(false)
  const [sort, setSort] = useState('closest')
  const [reply, setReply] = useState<{ key: object; result?: MixingResult; error?: string } | null>(null)
  const request = useMemo(() => ({ target, materials, medium, paper, maxComponents }), [target, materials, medium, paper, maxComponents])
  const mode = MEDIA[medium].mode

  useEffect(() => {
    if (!open || mode === 'none' || !materials.length) return
    let worker: Worker | undefined
    // Terminate superseded searches so a fast-moving crosshair never queues
    // seconds of stale work or shows a recipe for an earlier sampled pixel.
    const timer = setTimeout(() => {
      try {
        worker = new Worker(new URL('../lib/mixing.worker.ts', import.meta.url), { type: 'module' })
        worker.onmessage = event => setReply({ key: request, result: event.data.result, error: event.data.error })
        worker.onerror = () => setReply({ key: request, error: 'The mixing guide could not be loaded. Reload Pixel and try again.' })
        worker.postMessage({ id: 1, request })
      } catch { setReply({ key: request, error: 'This browser could not start the mixing guide.' }) }
    }, 160)
    return () => { clearTimeout(timer); worker?.terminate() }
  }, [request, open, mode, materials.length])

  const result = reply?.key === request ? reply.result : undefined
  const error = reply?.key === request ? reply.error : undefined
  const recipes = result ? [...result.recipes].sort((a, b) => sort === 'simple' ? a.ingredients.length - b.ingredients.length || a.distance - b.distance : a.distance - b.distance).slice(0, 3) : []

  if (mode === 'none') return <p className="medium-note"><Info size={15} />{MEDIA[medium].hint}</p>
  return <section className={`mixing-guide ${open ? 'is-open' : ''}`} aria-label="Colour mixing guide">
    <button className="mixing-toggle" onClick={() => setOpen(v => !v)} aria-expanded={open} aria-controls="mixing-content"><FlaskConical size={18} /><span><strong>How to {mode === 'physical' ? 'mix' : mode === 'wash' ? 'mix a wash of' : 'layer'} this colour</strong><small>{maxComponents} colours or fewer · from your active kit</small></span><ChevronDown size={16} /></button>
    {open && <div id="mixing-content" className="mixing-content">
      <div className="mixing-controls">
        {mode !== 'physical' && <label>Paper<span className="select-wrap"><select aria-label="Paper colour" value={paper} onChange={e => onPaper(e.target.value as Paper)}>{Object.entries(PAPERS).map(([id, p]) => <option key={id} value={id}>{p.name}</option>)}</select><ChevronDown size={12} /></span></label>}
        <label>Recipe size<span className="select-wrap"><select aria-label="Maximum colours in a recipe" value={maxComponents} onChange={e => onComponents(Number(e.target.value) as 2 | 3)}><option value={2}>Up to 2 colours</option><option value={3}>Up to 3 colours</option></select><ChevronDown size={12} /></span></label>
        <label>Order<span className="select-wrap"><select aria-label="Sort mixing recipes" value={sort} onChange={e => setSort(e.target.value)}><option value="closest">Closest match</option><option value="simple">Fewest colours</option></select><ChevronDown size={12} /></span></label>
      </div>
      <p className="mixing-hint">{MEDIA[medium].hint}</p>
      {!materials.length ? <p className="mixing-state">Add colours to your kit to see recipes.</p> : error ? <p role="alert" className="mixing-state">{error}</p> : !result ? <p className="mixing-state" role="status">Finding a simple recipe for {target}…</p> : <>
        {recipes[0] && recipes[0].distance >= 8 && <p className="gamut-note"><Info size={15} />No close recipe found in this palette. This colour may be outside its range. These are the nearest estimates.</p>}
        {result.single && recipes[0] && result.single.distance < recipes[0].distance && <p className="single-note">The closest single colour is nearer (ΔE {result.single.distance.toFixed(1)}). A mixture may not improve it.</p>}
        <div className="recipe-list">{recipes.map((recipe, index) => <article className="recipe-card" key={`${request.target}-${index}`}>
          <div className="recipe-heading"><strong>{MEDIA[medium].action} {recipe.ingredients.length === 1 ? 'one colour' : `${recipe.ingredients.length} colours`}</strong><span>{matchLabel(recipe.distance)} · ΔE {recipe.distance.toFixed(1)}</span></div>
          <div className="recipe-comparison"><div><span style={{ backgroundColor: target }} /><small>Sampled {target}</small></div><div><span style={{ backgroundColor: recipe.hex }} /><small>Predicted {recipe.hex}</small></div></div>
          <div className="recipe-ratio" role="img" aria-label={`Ratio ${recipe.ingredients.map(i => i.parts).join(' to ')}`}>{recipe.ingredients.map(i => <span key={i.material.id} style={{ backgroundColor: i.material.hex, flex: i.parts }} />)}</div>
          <ol className="recipe-ingredients">{recipe.ingredients.map(i => <li key={i.material.id}><span className="ingredient-dot" style={{ backgroundColor: i.material.hex }} /><strong>{i.parts}<small>{i.parts === 1 ? 'part' : 'parts'}</small></strong><span>{i.material.name}<small>{i.material.brand} · {i.material.range}{i.material.codeType !== 'catalogue' && ` · ${i.material.code}`}</small></span></li>)}</ol>
          {mode !== 'physical' && <p className="recipe-paper"><i style={{ backgroundColor: PAPERS[paper].hex }} />{PAPERS[paper].name} paper · {Math.round(recipe.coverage * 100)}% {mode === 'wash' ? 'wash strength' : mode === 'glaze' ? 'layer strength' : 'coverage'}{recipe.coverage < 1 && mode === 'layer' && ` · let about ${Math.round((1 - recipe.coverage) * 100)}% paper show`}</p>}
          <div className="recipe-actions"><button onClick={() => void onCopy(recipeText(recipe, medium, paper))}><Copy size={13} />Copy recipe</button><button onClick={() => onSave(recipeText(recipe, medium, paper))}><Bookmark size={13} />Save with colour</button></div>
        </article>)}</div>
        {!recipes.length && <p className="mixing-state">Choose at least two different colours for a paint mixture.</p>}
        <p className="model-note">{mode === 'physical' ? 'Spectral pigment mixing' : 'Estimated optical layering'} · {result.shortlisted} candidate colours · {result.evaluated.toLocaleString()} estimates checked. {materials.length > result.shortlisted && 'A varied shortlist keeps the search responsive. '}Digital swatches cannot predict every pigment interaction. Test on your surface first.</p>
      </>}
    </div>}
  </section>
}
