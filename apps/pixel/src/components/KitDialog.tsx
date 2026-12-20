import { ChevronDown, Download, Plus, Search, Trash2, Upload } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import Modal from './Modal'
import { MEDIA, parsePaletteCsv, validateCatalogue } from '../lib/art'
import type { ArtCatalogue, ArtPreferences, Material } from '../lib/art'

type Props = {
  catalogues: ArtCatalogue[]
  materials: Material[]
  preferences: ArtPreferences
  onChange: (p: ArtPreferences) => void
  onImport: (c: ArtCatalogue) => void
  onRemove: (id: string) => void
  onClose: () => void
}

export default function KitDialog({ catalogues, materials, preferences: p, onChange, onImport, onRemove, onClose }: Props) {
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState<'colours' | 'ranges' | 'import'>('colours')
  const [importBrand, setImportBrand] = useState('My swatches')
  const [importName, setImportName] = useState('Personal palette')
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const ranges = catalogues.filter(c => c.medium === p.medium)
  const owned = useMemo(() => new Set(p.owned), [p.owned])
  const active = materials.filter(m => m.medium === p.medium && (!p.ranges.length || p.ranges.includes(m.catalogueId)) && !m.specialEffect)
  const tokens = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  const filtered = active.filter(m => tokens.every(t => `${m.brand} ${m.range} ${m.code} ${m.name} ${m.productCode ?? ''}`.toLowerCase().includes(t)))
  const count = active.filter(m => owned.has(m.id)).length
  const setSizes = p.ranges.length === 1 ? [...new Set(active.flatMap(m => m.setSizes ?? []))].sort((a, b) => a - b) : []

  function changeOwned(ids: string[], add: boolean) {
    const next = new Set(p.owned)
    ids.forEach(id => add ? next.add(id) : next.delete(id))
    onChange({ ...p, owned: [...next] })
  }

  async function importFile(file: File) {
    setError('')
    if (file.size > 2 * 1024 * 1024) { setError('Use a palette file smaller than 2 MB.'); return }
    try {
      const text = await file.text()
      let value: unknown
      if (/\.csv$/i.test(file.name)) {
        const rows = parsePaletteCsv(text)
        value = { brand: importBrand, name: importName, medium: p.medium, colours: rows.map(r => ({ ...r,
          pigments: r.pigments ? r.pigments.split(/[;\s]+/).filter(Boolean) : undefined,
          lightfastness: r.lightfastness || undefined, opacity: r.opacity || undefined,
          setSizes: r.setsizes ? r.setsizes.split(/[;\s]+/).map(Number) : undefined,
          specialEffect: r.specialeffect?.toLowerCase() === 'true',
        })) }
      } else value = JSON.parse(text)
      const catalogue = validateCatalogue(value)
      onImport(catalogue); setTab('colours'); setQuery('')
    } catch (e) { setError(e instanceof SyntaxError ? 'This file is not valid JSON. Choose a palette JSON file or a CSV with code, name and hex columns.' : e instanceof Error ? e.message : 'The palette could not be imported.') }
  }

  function downloadExample() {
    const example = { brand: 'My brand', name: 'Studio palette', medium: p.medium, provenance: { method: 'My swatch sheet, photographed in daylight' }, colours: [
      { code: '01', name: 'Warm yellow', hex: '#EBC52B' }, { code: '02', name: 'Ultramarine', hex: '#304786', pigments: ['PB29'] },
    ] }
    const url = URL.createObjectURL(new Blob([JSON.stringify(example, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a'); a.href = url; a.download = 'pixel-palette-example.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return <Modal title="My kit" onClose={onClose} className="kit-modal">
    <p className="modal-description">Choose the {MEDIA[p.medium].name.toLowerCase()} you have. Matches and recipes can use only these colours. Saved on this device.</p>
    <div className="kit-summary"><strong>{count.toLocaleString()} colours in this kit</strong><label><input type="checkbox" checked={p.onlyOwned} onChange={e => onChange({ ...p, onlyOwned: e.target.checked })} />Use only my kit</label></div>
    <div className="kit-tabs" role="group" aria-label="Kit sections">{(['colours', 'ranges', 'import'] as const).map(t => <button key={t} className={tab === t ? 'active' : ''} aria-pressed={tab === t} onClick={() => setTab(t)}>{t === 'colours' ? 'My colours' : t === 'ranges' ? 'Choose ranges' : 'Import palette'}</button>)}</div>
    {tab === 'ranges' && <div className="kit-ranges"><button className="text-button" onClick={() => onChange({ ...p, ranges: [] })}>Use all {ranges.length} ranges</button><p className="kit-caption">Select one or more compatible ranges. Choose at least one.</p>{ranges.map(c => {
      const selected = !p.ranges.length || p.ranges.includes(c.id)
      return <div className="kit-range" key={c.id}><label><input type="checkbox" checked={selected} disabled={selected && (p.ranges.length === 1 || ranges.length === 1)} onChange={e => {
        const current = p.ranges.length ? p.ranges : ranges.map(r => r.id)
        onChange({ ...p, ranges: e.target.checked ? [...current, c.id] : current.filter(id => id !== c.id) })
      }} /><span><strong>{c.brand} · {c.name}</strong><small>{c.colours.length} references{c.custom ? ' · Imported' : ''}</small></span></label>{c.custom && <button className="icon-button" onClick={() => onRemove(c.id)} aria-label={`Remove imported ${c.name}`}><Trash2 size={16} /></button>}</div>
    })}{!ranges.length && <p className="mixing-state">Import your palette to start matching this medium.</p>}</div>}
    {tab === 'colours' && <>
      {setSizes.length > 0 && <label className="kit-set">Add a manufacturer set<span className="select-wrap"><select aria-label="Add a standard colour set" value="" onChange={e => { if (e.target.value) changeOwned(active.filter(m => m.setSizes?.includes(Number(e.target.value))).map(m => m.id), true) }}><option value="">Choose a tin size…</option>{setSizes.map(size => <option key={size} value={size}>{size}-colour set</option>)}</select><ChevronDown size={13} /></span></label>}
      <label className="kit-search"><Search size={16} /><input aria-label="Search kit colours" type="search" placeholder="Find a brand, colour or code…" value={query} onChange={e => setQuery(e.target.value)} /></label>
      <div className="kit-bulk"><button onClick={() => changeOwned(filtered.map(m => m.id), true)} disabled={!filtered.length}><Plus size={13} />Add {query ? 'filtered' : 'all'} colours ({filtered.length})</button><button onClick={() => changeOwned(filtered.map(m => m.id), false)} disabled={!filtered.some(m => owned.has(m.id))}>Remove {query ? 'filtered' : 'all'}</button></div>
      <div className="kit-colour-list">{filtered.slice(0, 160).map(m => <label key={m.id}><input type="checkbox" aria-label={`Own ${m.brand} ${m.range} ${m.code} ${m.name}`} checked={owned.has(m.id)} onChange={e => changeOwned([m.id], e.target.checked)} /><i style={{ backgroundColor: m.hex }} /><span><strong>{m.name}</strong><small>{m.brand} · {m.range}{m.codeType !== 'catalogue' && ` · ${m.code}`}</small></span></label>)}{!filtered.length && <p className="mixing-state">{active.length ? 'No colours match this search.' : 'No colours yet. Import a palette, or choose another range.'}</p>}</div>
      {filtered.length > 160 && <p className="kit-caption">Showing 160 of {filtered.length.toLocaleString()} colours. Search to find an individual colour; Add all includes every filtered colour.</p>}
    </>}
    {tab === 'import' && <div className="kit-import"><p>Add a brand we haven’t bundled, or your own calibrated swatches. JSON palettes include their medium; CSV files use the current medium and the names below.</p><div className="import-fields"><label>Brand<input value={importBrand} maxLength={150} onChange={e => setImportBrand(e.target.value)} /></label><label>Range name<input value={importName} maxLength={150} onChange={e => setImportName(e.target.value)} /></label></div><p className="kit-caption">CSV columns: <code>code,name,hex</code>. Optional: pigments (separate with semicolons), opacity, lightfastness, setSizes, specialEffect. Hex values use #RRGGBB. Up to 5,000 colours per palette.</p><input className="sr-only" ref={input} type="file" accept=".json,.csv,application/json,text/csv" aria-label="Choose a colour palette file" onChange={e => { const file = e.target.files?.[0]; if (file) void importFile(file); e.target.value = '' }} /><div className="kit-import-actions"><button className="primary-button" onClick={() => input.current?.click()}><Upload size={15} />Import JSON or CSV</button><button className="text-button" onClick={downloadExample}><Download size={14} />Example palette</button></div>{error && <p role="alert" className="kit-error">{error}</p>}</div>}
    <button className="primary-button kit-done" onClick={onClose}>Back to matching<ChevronDown size={15} /></button>
  </Modal>
}
