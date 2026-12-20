import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, Bookmark, Check, ChevronDown, ChevronUp, CircleHelp, Copy, Download, ImagePlus, Info, Link, MousePointer2, Palette, Pipette, Plus, ShieldCheck, SlidersHorizontal, Trash2, Upload, X } from 'lucide-react'
import Viewer from './components/Viewer'
import MaterialCard from './components/MaterialCard'
import MixingGuide from './components/MixingGuide'
import KitDialog from './components/KitDialog'
import Modal from './components/Modal'
import { colourFamily, colourName, hexToRgb, inkFor, NAMING_LIBRARIES, rgbToHex, rgbToHsl } from './lib/colour'
import type { NamingLibrary } from './lib/colour'
import { ART_PREFERENCES_KEY, CATALOGUES, CUSTOM_CATALOGUES_KEY, describeMaterial, MATERIALS, matchMaterials, materialsFrom, MEDIA, readCustomCatalogues, readPreferences } from './lib/art'
import type { ArtCatalogue, Medium, Paper } from './lib/art'
import type { Sample } from './lib/sampling'
import { openDemo, openImage } from './lib/image'
import type { LoadedImage } from './lib/image'

type SavedColour = { id: string; hex: string; name: string; pencils: string[]; library?: NamingLibrary; medium?: Medium; recipe?: string; paper?: Paper }
type Dialog = 'about' | 'palette' | 'import' | 'kit' | null
const PALETTE_KEY = 'pixel.palette.v1'
const NAMING_KEY = 'pixel.naming.v1'

function isNamingLibrary(value: unknown): value is NamingLibrary {
  return value === 'ntc' || value === 'xkcd' || value === 'css'
}

function readNamingLibrary(): NamingLibrary {
  try {
    const value = localStorage.getItem(NAMING_KEY)
    return isNamingLibrary(value) ? value : 'ntc'
  } catch { return 'ntc' }
}

function readPalette(): SavedColour[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(PALETTE_KEY) || '[]')
    if (!Array.isArray(data)) return []
    return data.filter((v): v is SavedColour => v && typeof v.id === 'string' && /^#[\dA-F]{6}$/i.test(v.hex)
      && typeof v.name === 'string' && v.name.length < 150 && Array.isArray(v.pencils) && v.pencils.every((p: unknown) => typeof p === 'string'))
      .slice(0, 40).map(v => ({ ...v, library: isNamingLibrary(v.library) ? v.library : 'ntc',
        medium: v.medium && Object.hasOwn(MEDIA, v.medium) ? v.medium : 'pencil', recipe: typeof v.recipe === 'string' ? v.recipe.slice(0, 5000) : undefined }))
  } catch { return [] }
}

export default function App() {
  const [image, setImage] = useState<LoadedImage | null>(null)
  const [sample, setSample] = useState<Sample | null>(null)
  const [radius, setRadius] = useState(0)
  const [preferences, setPreferences] = useState(readPreferences)
  const [customCatalogues, setCustomCatalogues] = useState(readCustomCatalogues)
  const [namingLibrary, setNamingLibrary] = useState<NamingLibrary>(readNamingLibrary)
  const [loading, setLoading] = useState('Preparing a little inspiration…')
  const [error, setError] = useState('')
  const [focus, setFocus] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [moreMatches, setMoreMatches] = useState(false)
  const [dialog, setDialog] = useState<Dialog>(null)
  const [saved, setSaved] = useState<SavedColour[]>(readPalette)
  const [toast, setToast] = useState('')
  const [dropping, setDropping] = useState(false)
  const [imageUrl, setImageUrl] = useState('')
  const [urlLoading, setUrlLoading] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const urlRequest = useRef<AbortController | null>(null)
  const loadSequence = useRef(0)
  const dragDepth = useRef(0)
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const notify = useCallback((message: string) => {
    setToast(message)
    clearTimeout(noticeTimer.current)
    noticeTimer.current = setTimeout(() => setToast(''), 3500)
  }, [])

  useEffect(() => () => { clearTimeout(noticeTimer.current); urlRequest.current?.abort() }, [])

  const closeDialog = useCallback(() => {
    if (urlRequest.current) {
      ++loadSequence.current
      urlRequest.current.abort()
      setLoading(''); setUrlLoading(false)
    }
    setDialog(null)
  }, [])

  useEffect(() => {
    const sequence = ++loadSequence.current
    openDemo().then(result => { if (sequence === loadSequence.current) setImage(result) })
      .catch(reason => { if (sequence === loadSequence.current) setError(reason.message) })
      .finally(() => { if (sequence === loadSequence.current) setLoading('') })
    return () => { ++loadSequence.current }
  }, [])

  useEffect(() => {
    try { localStorage.setItem(PALETTE_KEY, JSON.stringify(saved)) }
    catch { if (saved.length) notify('This browser can’t keep your palette after you close it. Export a copy to save it.') }
  }, [saved, notify])

  useEffect(() => {
    try { localStorage.setItem(NAMING_KEY, namingLibrary) } catch { /* The current choice still works without storage. */ }
  }, [namingLibrary])

  useEffect(() => {
    try { localStorage.setItem(ART_PREFERENCES_KEY, JSON.stringify(preferences)) }
    catch { notify('Your kit works for this visit, but this browser could not save it. Allow local storage to keep it.') }
  }, [preferences, notify])

  const catalogues = useMemo(() => [...CATALOGUES, ...customCatalogues], [customCatalogues])
  const allMaterials = useMemo(() => [...MATERIALS, ...materialsFrom(customCatalogues)], [customCatalogues])
  const medium = preferences.medium
  const ranges = useMemo(() => catalogues.filter(c => c.medium === medium), [catalogues, medium])
  const rangeIds = useMemo(() => preferences.ranges.filter(id => ranges.some(c => c.id === id)), [preferences.ranges, ranges])
  const activeMaterials = useMemo(() => {
    const owned = new Set(preferences.owned)
    return allMaterials.filter(m => m.medium === medium && !m.specialEffect && (!rangeIds.length || rangeIds.includes(m.catalogueId)) && (!preferences.onlyOwned || owned.has(m.id)))
  }, [allMaterials, medium, rangeIds, preferences.onlyOwned, preferences.owned])

  function importCatalogue(catalogue: ArtCatalogue) {
    const next = [...customCatalogues, catalogue]
    if (next.length > 20) { notify('You can keep 20 personal palettes. Remove one before importing another.'); return }
    try { localStorage.setItem(CUSTOM_CATALOGUES_KEY, JSON.stringify(next)) }
    catch { notify('This browser could not save the palette. Free some browser storage, then import it again.'); return }
    setCustomCatalogues(next)
    setPreferences(p => ({ ...p, medium: catalogue.medium, ranges: [catalogue.id], owned: [...new Set([...p.owned, ...catalogue.colours.filter(c => !c.specialEffect).map(c => `${catalogue.id}:${c.code}`)])] }))
    notify(`${catalogue.name}: ${catalogue.colours.length} colours imported`)
  }

  function removeCatalogue(id: string) {
    const next = customCatalogues.filter(c => c.id !== id)
    try { localStorage.setItem(CUSTOM_CATALOGUES_KEY, JSON.stringify(next)) }
    catch { notify('This browser could not update your imported palettes. Try freeing some browser storage.'); return }
    setCustomCatalogues(next)
    setPreferences(p => ({ ...p, ranges: p.ranges.filter(r => r !== id), owned: p.owned.filter(c => !c.startsWith(`${id}:`)) }))
  }

  const loadFile = useCallback(async (file: File, reservedSequence?: number) => {
    if (reservedSequence === undefined) urlRequest.current?.abort()
    const sequence = reservedSequence ?? ++loadSequence.current
    if (sequence !== loadSequence.current) return
    setLoading('Opening your image…'); setError(''); setDialog(null)
    try {
      const result = await openImage(file, message => { if (sequence === loadSequence.current) setLoading(message) })
      if (sequence === loadSequence.current) {
        setImage(result); setExpanded(false)
        const resized = result.canvas.width !== result.originalWidth || result.canvas.height !== result.originalHeight
        notify(resized ? `Image optimised to ${result.canvas.width.toLocaleString()} × ${result.canvas.height.toLocaleString()}. Samples use this size.` : 'Image ready. Tap anywhere to pick a colour; drag to explore.')
      }
    } catch (reason) {
      if (sequence === loadSequence.current) setError(reason instanceof Error ? reason.message : 'This image could not be opened. Please try another file.')
    } finally { if (sequence === loadSequence.current) setLoading('') }
  }, [notify])

  const openFilePicker = useCallback(() => input.current?.click(), [])
  const rgb = sample?.rgb ?? [111, 124, 104]
  const hex = rgbToHex(rgb)
  const name = useMemo(() => colourName(hexToRgb(hex), namingLibrary), [hex, namingLibrary])
  const family = useMemo(() => colourFamily(hexToRgb(hex)), [hex])
  const hsl = rgbToHsl(rgb)
  const matches = useMemo(() => matchMaterials(hexToRgb(hex), activeMaterials), [hex, activeMaterials])
  const displayedMatches = matches.slice(0, moreMatches ? 9 : 3)
  const alreadySaved = saved.some(c => c.hex === hex)

  const copy = useCallback(async (text: string): Promise<boolean> => {
    try { await navigator.clipboard.writeText(text); notify('Copied to clipboard'); return true }
    catch {
      // Local-network HTTP has no modern clipboard API. Keep the native,
      // user-initiated copy action available there through the legacy fallback.
      const active = document.activeElement as HTMLElement | null
      const field = document.createElement('textarea')
      field.value = text; field.readOnly = true
      field.style.cssText = 'position:fixed;top:0;left:-9999px'
      document.body.append(field); field.select()
      let copied = false
      try { copied = document.execCommand('copy') } catch { /* Browser blocked copying. */ }
      field.remove(); active?.focus({ preventScroll: true })
      notify(copied ? 'Copied to clipboard' : `Copy unavailable in this browser. Colour: ${hex}`)
      return copied
    }
  }, [notify, hex])

  const saveColour = useCallback((recipe?: string) => {
    if (!sample) return
    const existing = saved.find(c => c.hex === hex)
    if (existing && !recipe) { notify('That colour is already in your palette.'); return }
    if (!existing && saved.length >= 40) { notify('Your palette has 40 colours. Export it or remove a swatch to make room.'); return }
    const pencilNames = matches.slice(0, 3).map(describeMaterial)
    const colour: SavedColour = { id: existing?.id ?? crypto.randomUUID?.() ?? String(Date.now()), hex, name: existing?.name ?? name, library: existing?.library ?? namingLibrary, pencils: pencilNames, medium, recipe, paper: preferences.paper }
    setSaved(previous => existing ? previous.map(c => c.id === existing.id ? colour : c) : [...previous, colour])
    notify(recipe ? `${name} saved with its recipe` : `${name} added to your palette`)
  }, [sample, saved, hex, name, namingLibrary, notify, matches, medium, preferences.paper])

  useEffect(() => {
    const paste = (event: ClipboardEvent) => {
      if ((event.target as HTMLElement).closest('input,textarea')) return
      const item = [...(event.clipboardData?.items ?? [])].find(item => item.type.startsWith('image/'))
      const file = item?.getAsFile()
      if (file) { event.preventDefault(); void loadFile(file) }
    }
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !dialog) setFocus(false)
      if ((event.target as HTMLElement).closest('input,textarea,select,dialog')) return
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'o') { event.preventDefault(); openFilePicker() }
      else if (!event.metaKey && !event.ctrlKey && event.key.toLowerCase() === 's') { event.preventDefault(); saveColour() }
      else if (!event.metaKey && !event.ctrlKey && event.key.toLowerCase() === 'f') setFocus(value => !value)
    }
    window.addEventListener('paste', paste)
    window.addEventListener('keydown', keydown)
    return () => { window.removeEventListener('paste', paste); window.removeEventListener('keydown', keydown) }
  }, [loadFile, openFilePicker, saveColour, dialog])

  function exportPalette() {
    const quote = (value: string) => `"${(/^[=+@\-\t\r]/.test(value) ? "'" : '') + value.replaceAll('"', '""')}"`
    const rows = [['Colour name', 'Hex', 'Red', 'Green', 'Blue', 'Match 1', 'Match 2', 'Match 3', 'Colour family', 'Naming library', 'Medium', 'Recipe', 'Paper'],
      ...saved.map(c => [c.name, c.hex, ...hexToRgb(c.hex).map(String), ...Array.from({ length: 3 }, (_, i) => c.pencils[i] ?? ''),
        colourFamily(hexToRgb(c.hex)), NAMING_LIBRARIES[c.library ?? 'ntc'].name, MEDIA[c.medium ?? 'pencil'].name, c.recipe ?? '', c.paper ?? ''])]
    const blob = new Blob(['\uFEFF' + rows.map(row => row.map(quote).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a'); link.href = url; link.download = 'pixel-palette.csv'; link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    notify('Palette exported with matches and saved recipes')
  }

  async function loadFromUrl(event: React.FormEvent) {
    event.preventDefault(); setUrlLoading(true); setError('')
    urlRequest.current?.abort()
    const request = new AbortController()
    urlRequest.current = request
    const sequence = ++loadSequence.current
    const timeout = setTimeout(() => request.abort(), 20000)
    try {
      const url = new URL(imageUrl.trim())
      if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Enter an image address beginning with https:// or http://.')
      const response = await fetch(url, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer', signal: request.signal })
      if (!response.ok) throw new Error('The image address did not respond. Check the link and try again.')
      const blob = await response.blob()
      if (blob.size > 100 * 1024 * 1024) throw new Error('That image is larger than 100 MB. Download a smaller copy.')
      const filename = decodeURIComponent(url.pathname.split('/').pop() || 'Image from link')
      await loadFile(new File([blob], filename, { type: blob.type }), sequence)
      setImageUrl('')
    } catch (reason) {
      if (sequence !== loadSequence.current) return
      if (request.signal.aborted) { setError('The image link took too long to respond. Try again, or save the image to your device first.'); setDialog(null); return }
      setError(reason instanceof TypeError ? 'This website doesn’t allow Pixel to read its image. Save the image to your device, then use Open image.' : reason instanceof Error ? reason.message : 'The image could not be loaded. Save it to your device and open the file.')
      setDialog(null)
    } finally { clearTimeout(timeout); if (urlRequest.current === request) { setUrlLoading(false); urlRequest.current = null } }
  }

  return <div className={`app ${focus ? 'focus-mode' : ''} ${expanded ? 'inspector-expanded' : ''}`}
    onDragEnter={event => { if (event.dataTransfer.types.includes('Files')) { event.preventDefault(); dragDepth.current++; setDropping(true) } }}
    onDragOver={event => { if (event.dataTransfer.types.includes('Files')) { event.preventDefault(); event.dataTransfer.dropEffect = 'copy' } }}
    onDragLeave={event => { event.preventDefault(); if (--dragDepth.current <= 0) { dragDepth.current = 0; setDropping(false) } }}
    onDrop={event => {
      event.preventDefault(); setDropping(false); dragDepth.current = 0
      const files = [...event.dataTransfer.files]
      const file = files.find(f => f.type.startsWith('image/') || /\.(heic|heif|tif|tiff)$/i.test(f.name)) ?? files[0]
      if (file) void loadFile(file)
    }}>
    <input ref={input} className="sr-only" type="file" tabIndex={-1} aria-label="Choose an image" accept="image/*,.heic,.heif,.tif,.tiff,.avif,.bmp,.svg" onChange={event => { const file = event.target.files?.[0]; if (file) void loadFile(file); event.target.value = '' }} />
    <header className="app-header">
      <a className="wordmark" href="./" aria-label="Pixel home" onClick={event => { event.preventDefault(); setFocus(false); setDialog('about') }}><span className="pixel-mark" aria-hidden="true"><i /><i /><i /><i /></span>pixel<span className="wordmark-dot">.</span></a>
      <span className="brand-tagline">A colour companion.</span>
      <nav className="header-actions" aria-label="Main navigation">
        <span className="privacy-label"><span />Made for your eyes only</span>
        <button className="about-button" onClick={() => setDialog('about')} aria-label="About Pixel and colour sources"><CircleHelp size={18} /><span>How it works</span></button>
        <div className="open-button-group"><button className="primary-button" onClick={openFilePicker}><ImagePlus size={17} /><span>Open image</span></button><button className="open-options" aria-label="More ways to open an image" onClick={() => setDialog('import')}><ChevronDown size={14} /></button></div>
      </nav>
    </header>

    <main className="workspace">
      <section className="image-workspace" aria-label="Image workspace">
        <Viewer image={image} radius={radius} focus={focus} onFocus={() => setFocus(value => !value)} onSample={setSample} onOpen={openFilePicker} loading={loading} />
        <div className="workspace-footnote"><span><MousePointer2 size={13} />A new perspective is just a pinch away.</span><span>Local images. Limitless inspiration.</span></div>
      </section>

      <aside className="inspector" aria-label="Colour inspector">
        <button className="sheet-handle" aria-label={expanded ? 'Collapse colour details' : 'Expand colour details'} aria-expanded={expanded} onClick={() => setExpanded(value => !value)}><span /></button>
        <div className="inspector-scroll">
          <section className="colour-section">
            <div className="section-eyebrow"><span><Pipette size={14} />UNDER THE CROSSHAIR</span><span className="live-label"><i />Live</span></div>
            <div className="colour-heading"><h1>{sample ? name : 'Find your colour'}</h1><button className={`save-button ${alreadySaved ? 'is-saved' : ''}`} onClick={() => saveColour()} disabled={!sample} aria-label={alreadySaved ? 'Colour saved' : 'Save colour to palette'} title={alreadySaved ? 'In your palette' : 'Save colour (S)'}>{alreadySaved ? <Check size={18} /> : <Bookmark size={18} />}</button></div>
            <div className="colour-context"><span className="colour-family">{sample ? `${family} family` : 'Colour family'}</span><div className="select-wrap"><label className="sr-only" htmlFor="naming-library">Colour naming library</label><select id="naming-library" title="Choose a library for the nearest colour name" value={namingLibrary} onChange={event => setNamingLibrary(event.target.value as NamingLibrary)}>{(Object.keys(NAMING_LIBRARIES) as NamingLibrary[]).map(id => <option key={id} value={id}>{NAMING_LIBRARIES[id].name}</option>)}</select><ChevronDown size={13} /></div></div>
            <div className="colour-swatch" style={{ backgroundColor: sample ? hex : '#e4e5df', color: inkFor(rgb) }}><span className="swatch-grain" /><span className="swatch-label">{sample ? 'A little piece of your image.' : 'Every detail has a story.'}</span><button onClick={() => void copy(hex)} disabled={!sample} className="swatch-hex" aria-label={`Copy hex ${hex}`} title="Copy hex colour">{sample ? hex : '—'}<Copy size={13} /></button></div>
            <div className="colour-values"><button onClick={() => void copy(`rgb(${rgb.join(', ')})`)} disabled={!sample} title="Copy RGB values"><span>RGB</span><strong>{sample ? rgb.join(' · ') : '—'}</strong></button><button onClick={() => void copy(`hsl(${hsl[0]}, ${hsl[1]}%, ${hsl[2]}%)`)} disabled={!sample} title="Copy HSL values"><span>HSL</span><strong>{sample ? `${hsl[0]}° · ${hsl[1]}% · ${hsl[2]}%` : '—'}</strong></button></div>
            <div className="sample-control"><label htmlFor="sample-radius"><SlidersHorizontal size={14} />Sample area</label><div className="select-wrap"><select id="sample-radius" value={radius} onChange={event => setRadius(Number(event.target.value))}><option value={0}>Single pixel</option><option value={2}>5 px average</option><option value={5}>11 px average</option><option value={10}>21 px average</option><option value={20}>41 px average</option></select><ChevronDown size={13} /></div></div>
            {radius > 0 && <p className="average-note">A circular average of {sample?.count ?? 0} pixels. Softer detail, a steadier colour.</p>}
          </section>

          <section className="matches-section">
            <div className="matches-title"><div><h2>From pixel to palette<span>.</span></h2><p>Your materials. A new way to see them.</p></div><Palette size={25} strokeWidth={1.1} aria-hidden="true" /></div>
            <div className="material-selectors">
              <label htmlFor="art-medium">Art medium<div className="select-wrap"><select id="art-medium" value={medium} onChange={e => { setPreferences(p => ({ ...p, medium: e.target.value as Medium, ranges: [] })); setMoreMatches(false) }}>{(Object.keys(MEDIA) as Medium[]).map(id => <option key={id} value={id}>{MEDIA[id].name}{!catalogues.some(c => c.medium === id) ? ' · import a palette' : ''}</option>)}</select><ChevronDown size={13} /></div></label>
              <label htmlFor="art-range">Brand & range<div className="select-wrap"><select id="art-range" value={rangeIds.length === 1 ? rangeIds[0] : rangeIds.length ? 'selected' : 'all'} onChange={e => { setPreferences(p => ({ ...p, ranges: e.target.value === 'all' ? [] : [e.target.value] })); setMoreMatches(false) }}><option value="all">All {ranges.length} ranges</option>{rangeIds.length > 1 && <option value="selected">{rangeIds.length} selected ranges</option>}{ranges.map(c => <option key={c.id} value={c.id}>{c.brand} · {c.name} ({c.colours.length})</option>)}</select><ChevronDown size={13} /></div></label>
            </div>
            <div className="kit-toolbar"><label><input type="checkbox" checked={preferences.onlyOwned} onChange={e => setPreferences(p => ({ ...p, onlyOwned: e.target.checked }))} />Only my kit</label><button onClick={() => setDialog('kit')}><SlidersHorizontal size={13} />My kit & palettes</button></div>
            <p className="active-colours">{activeMaterials.length.toLocaleString()} colours available{preferences.onlyOwned ? ' in your kit' : ''} · {MEDIA[medium].name}</p>
            {!activeMaterials.length && <div className="matches-empty"><Palette size={24} strokeWidth={1.3} /><p>{preferences.onlyOwned ? 'Your kit has no colours in this selection.' : 'Add your palette to start matching this medium.'}</p><button className="text-button" onClick={() => setDialog('kit')}>{preferences.onlyOwned ? 'Choose colours in My kit' : 'Import a palette'}<ArrowRight size={14} /></button></div>}
            <div className="pencil-list">{sample ? displayedMatches.map((match, index) => <MaterialCard key={match.id} match={match} index={index} onCopy={copy} />) : activeMaterials.length > 0 && <div className="matches-empty"><Palette size={24} strokeWidth={1.3} /><p>Open an image to discover<br />its closest art materials.</p></div>}</div>
            {sample && matches.length > 3 && <button className="more-matches" onClick={() => setMoreMatches(value => !value)}>{moreMatches ? 'A little less' : 'Explore more matches'}{moreMatches ? <ChevronUp size={14} /> : <ArrowRight size={14} />}</button>}
            {sample && <MixingGuide target={hex} materials={activeMaterials} medium={medium} paper={preferences.paper} maxComponents={preferences.maxComponents}
              onPaper={paper => setPreferences(p => ({ ...p, paper }))} onComponents={maxComponents => setPreferences(p => ({ ...p, maxComponents }))} onCopy={copy} onSave={recipe => saveColour(recipe)} />}
            <button className="matching-note" onClick={() => setDialog('about')}><Info size={13} /><span>A starting point, beautifully approximate.<br /><u>About colour matching</u></span></button>
          </section>
          {image?.note && <p className="image-note"><Info size={14} />{image.note}</p>}
        </div>
        <div className="palette-dock"><div className="palette-dock-title"><button onClick={() => setDialog('palette')}>YOUR PALETTE<span>{saved.length.toString().padStart(2, '0')}</span></button><button className="icon-button" disabled={!saved.length} onClick={exportPalette} aria-label="Export palette" title="Export palette as CSV"><Download size={16} /></button></div><div className="palette-preview">{saved.slice(-7).map(c => <button key={c.id} className="saved-swatch" style={{ backgroundColor: c.hex }} title={`${c.name} ${c.hex}`} aria-label={`View saved colour ${c.name}`} onClick={() => setDialog('palette')} />)}<button className="add-swatch" onClick={() => saveColour()} disabled={!sample || alreadySaved} aria-label="Add colour to palette"><Plus size={16} /></button>{saved.length === 0 && <span>A few colours worth keeping.</span>}{saved.length > 7 && <button className="palette-overflow" onClick={() => setDialog('palette')}>+{saved.length - 7}</button>}</div></div>
        {sample && matches[0] && <button className="mobile-pencil-peek" onClick={() => setExpanded(true)} aria-label={`Closest ${MEDIA[medium].singular}: ${matches[0].range} ${matches[0].name}. Show matches and mixing.`}><span className="peek-swatch" style={{ backgroundColor: matches[0].hex }} /><div><small><Palette size={11} />CLOSEST {MEDIA[medium].singular.toUpperCase()}<span>{matches[0].brand}</span></small><strong>{matches[0].name}</strong></div><ArrowUpRight size={15} /></button>}
        <button className="mobile-details-button" onClick={() => setExpanded(value => !value)}>{expanded ? 'Back to your image' : 'Matches, media & mixing'}{expanded ? <ChevronDown size={15} /> : <ChevronUp size={15} />}</button>
      </aside>
    </main>

    <footer className="app-footer"><span>LOOK CLOSER. CREATE SOMETHING.</span><span><ShieldCheck size={13} />Your images never leave your device.</span><button onClick={() => setDialog('about')}>Crafted for the curious <ArrowUpRight size={12} /></button></footer>

    {focus && sample && <div className="focus-readout"><span className="focus-swatch" style={{ backgroundColor: hex }} /><div><strong>{name}</strong><span>{family} family<i>·</i>{hex}<i>·</i>{matches[0] ? `${matches[0].range} ${matches[0].codeType === 'catalogue' ? matches[0].name : matches[0].code}` : ''}</span></div><button onClick={() => saveColour()} aria-label="Save colour">{alreadySaved ? <Check size={19} /> : <Plus size={19} />}</button><button onClick={() => setFocus(false)} aria-label="Show colour details"><ChevronUp size={19} /></button></div>}
    {error && <div className="error-banner" role="alert"><Info size={18} /><p>{error}</p><button onClick={() => setError('')} aria-label="Dismiss error"><X size={18} /></button></div>}
    <div className={`toast ${toast ? 'visible' : ''}`} role="status" aria-live="polite">{toast && <><Check size={16} />{toast}</>}</div>
    {dropping && <div className="drop-overlay"><Upload size={34} strokeWidth={1.3} /><h2>A fresh perspective.</h2><p>Drop your image to explore its colours.</p></div>}

    {dialog === 'kit' && <KitDialog catalogues={catalogues} materials={allMaterials} preferences={{ ...preferences, ranges: rangeIds }} onChange={setPreferences} onImport={importCatalogue} onRemove={removeCatalogue} onClose={closeDialog} />}

    {dialog === 'about' && <Modal title="A colour companion." onClose={closeDialog} className="about-modal"><div className="about-intro"><span className="pixel-mark" aria-hidden="true"><i /><i /><i /><i /></span><h3>Look closer.<br />Make something.</h3><p>Pixel connects the colours you see with the art materials you create with.</p></div><div className="how-to"><div><span>01</span><p><strong>Bring your inspiration.</strong> Open a photo from your device, drag in a file, or paste an image from your clipboard.</p></div><div><span>02</span><p><strong>Find a little detail.</strong> Tap or click anywhere on the image to place the crosshair. Drag the crosshair to fine-tune it, or drag elsewhere to move the image. Pinch, scroll, or use + and − to zoom. Double-tap to get closer; Fit shows the whole image and keeps your selected colour.</p></div><div><span>03</span><p><strong>Make your mark.</strong> Choose a medium and range, find a single colour or a mixing recipe, and save it to your palette. My kit limits suggestions to the colours you own.</p></div></div><details open><summary>How close is a match?</summary><p>Art materials and recipes are ranked using CIEDE2000 in CIELAB, a measure of how different colours look to the eye. We compare your image’s sRGB colour with digital reference swatches. “Very close” means ΔE below 3; “Close match” below 8; “Similar shade” below 15. These describe digital distance, not a guaranteed match on paper.</p><p>Paper, pressure, layers, lighting, your camera and your screen all affect colour. A pencil is a starting point: try a swatch on your paper first. Metallic and fluorescent colours, colourless blenders and special finishes are excluded from matching because a flat screen colour cannot represent their finish.</p></details><details><summary>The colour library & sources</summary><p>{allMaterials.length.toLocaleString()} references across {catalogues.length} ranges. Choose a medium and range in the inspector. The original 360 pencils remain available alongside expanded pencil, paint, pastel, marker, thread and colour reference catalogues.</p><p>Names and codes follow manufacturer charts. Caran d’Ache swatches are sampled from the dense portion of their printed charts. The original 120 Polychromos swatches come from the manufacturer’s coloured chart. The 20 new Polychromos swatches use approximate digital references from Javier Origin; these are labelled “New colour”. They are not measured pigment values.</p><ul className="source-links"><li><a href="https://www.carandache.com/content_files/uploaded_doc/product/11257/colour_chart_luminance_en.pdf" target="_blank" rel="noreferrer">Luminance — manufacturer chart <ArrowUpRight size={12} /></a></li><li><a href="https://www.carandache.com/content_files/uploaded_doc/product/10466/cartella_colori_pablo_it.pdf" target="_blank" rel="noreferrer">Pablo — manufacturer chart <ArrowUpRight size={12} /></a></li><li><a href="https://www.faber-castell.com/-/media/Faber-Castell-new/PDF/en/Colourchart-Polychromos-Artists-colour-pencils.ashx" target="_blank" rel="noreferrer">Polychromos — current names & codes <ArrowUpRight size={12} /></a></li><li><a href="https://s3-ap-southeast-2.amazonaws.com/wc-prod-pim/Asset_Documents/Faber-Castell%20Polycromos%20Colour%20Chart.pdf" target="_blank" rel="noreferrer">Polychromos — original coloured chart <ArrowUpRight size={12} /></a></li><li><a href="https://javierorigin.com/paletas-lapices-colores/carta/faber-castell-polychromos/" target="_blank" rel="noreferrer">New Polychromos digital references <ArrowUpRight size={12} /></a></li></ul><ul className="source-links">{catalogues.filter(c => !['luminance', 'pablo', 'polychromos'].includes(c.id)).map(c => <li key={c.id}>{c.provenance.url ? <a href={c.provenance.url} target="_blank" rel="noreferrer">{c.brand} · {c.name} ({c.colours.length}) <ArrowUpRight size={12} /></a> : <strong>{c.brand} · {c.name}</strong>}<small className="source-method">{c.provenance.method}</small></li>)}</ul></details><details><summary>Mixing, layering & paper</summary><p>Paint recipes use <a href="https://github.com/rvanwijnen/spectral.js" target="_blank" rel="noreferrer">Spectral.js 3.0 (MIT)</a>, a spectral Kubelka–Munk approximation, and practical ratios of two or three colours. A varied shortlist of up to 28 active colours is searched; a third colour can refine the best pairs. The result is an estimate, not proof that a colour is physically achievable or outside a measured gamut.</p><p>Pencils and pastels use estimated optical layering with coverage over your selected paper. Transparent watercolours and markers filter the paper colour and cannot lighten dark paper; wash or layer strength is not an exact water or stroke ratio. White paint only appears when it is available in your active kit. Pigment strength, drying, opacity, paper and pressure can change the result. Test a physical swatch first.</p><p>Save with colour keeps a recipe alongside a sampled swatch, including paper, proportions and predicted colour. CSV exports include those saved recipes. Embroidery floss and reference systems offer single-colour matching.</p></details><details><summary>Colour names & families</summary><p>The menu beside the colour family chooses the naming library: <a href="https://chir.ag/projects/ntc/" target="_blank" rel="noreferrer">Name that Color by Chirag Mehta</a> has 1,566 evocative names (the original default, including “Lotus”), the <a href="https://xkcd.com/color/rgb/" target="_blank" rel="noreferrer">xkcd colour survey</a> has 949 everyday, sometimes playful names, and <a href="https://www.w3.org/TR/css-color-4/#named-colors" target="_blank" rel="noreferrer">CSS web colours</a> has 148 standard colour keywords, displayed with spaces for readability.</p><p>Each library supplies a different nearest name for the same sampled RGB colour. Pixel compares references using CIEDE2000; a name is an approximate description, not an exact match. Changing the library keeps your sampled colour and material matches. Your choice is remembered on this device.</p><p>The family beneath the name, such as Red, Green, Brown or Grey, describes the sampled colour independently of the library. Pixel estimates these broad groups from hue, lightness and chroma; boundaries are approximate. “Lotus”, for example, belongs to the Red family. These are descriptive groups, not membership of a manufacturer’s paint or pencil palette.</p><p>Name that Color is used under <a href="https://creativecommons.org/licenses/by/2.5/" target="_blank" rel="noreferrer">CC BY 2.5</a>; the <a href="https://xkcd.com/color/rgb.txt" target="_blank" rel="noreferrer">xkcd data</a> is <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noreferrer">CC0</a>. Names, their source library and the colour family are included when you save or export a colour. Previously saved names stay as you saved them.</p></details><details><summary>Image formats & your privacy</summary><p>JPEG, PNG, WebP, AVIF, GIF (a still frame), SVG, BMP, HEIC/HEIF, and TIFF (first page). Format support depends on your browser; local decoders help with HEIC and TIFF. For RAW, PSD and specialist formats, export a JPEG or PNG first. iPhone Photos may supply a JPEG automatically.</p><p>Images are processed on your device and are never uploaded or stored by Pixel. Transparent areas are viewed on white. Very large images are optimised to at most 12 megapixels and 8,192 pixels per side; you’ll see a note when this happens. Samples then refer to the optimised image. Circular averages use arithmetic sRGB values and are clipped at image edges.</p><p>Your naming preference, selected medium and ranges, owned kit, imported palettes, paper choice and saved colours or recipes are kept in this browser. Export your palette as CSV to keep a copy. Opening an image URL contacts that image’s host directly; the host must allow cross-origin access.</p><p>Example photograph: <a href="https://unsplash.com/photos/body-of-water-near-mountain-during-daytime-ESkw2ayO2As" target="_blank" rel="noreferrer">Luca Bravo / Unsplash</a>. Pencil names and trademarks belong to their respective owners. Pixel is independent and is not endorsed by the manufacturers.</p></details><div className="keyboard-note"><span>ON YOUR KEYBOARD</span><p><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd> Move one image pixel <i>·</i> <kbd>0</kbd> Fit <i>·</i> <kbd>S</kbd> Save <i>·</i> <kbd>F</kbd> Focus</p></div></Modal>}

    {dialog === 'import' && <Modal title="Bring your inspiration." onClose={closeDialog}><p className="modal-description">From your photo library, files, or a corner of the internet.</p><button className="import-device" onClick={() => { setDialog(null); openFilePicker() }}><span><ImagePlus size={24} /></span><div><strong>Choose an image</strong><small>Photo library, camera, or files</small></div><ArrowRight size={18} /></button><div className="import-divider"><span />or use an image link<span /></div><form onSubmit={event => void loadFromUrl(event)} className="url-form"><label htmlFor="image-url"><Link size={14} />Image address</label><input id="image-url" type="url" value={imageUrl} onChange={event => setImageUrl(event.target.value)} placeholder="https://example.com/image.jpg" required disabled={urlLoading} /><p>Use a direct image link. Some websites require you to save the image to your device first.</p><button type="submit" className="primary-button" disabled={urlLoading || !imageUrl.trim()}>{urlLoading ? 'Opening image…' : 'Open image link'}<ArrowRight size={16} /></button></form><p className="import-paste"><Copy size={15} />You can also paste an image anywhere with ⌘V or Ctrl+V.</p></Modal>}

    {dialog === 'palette' && <Modal title="A few colours worth keeping." onClose={closeDialog} className="palette-modal"><p className="modal-description">Little discoveries, saved on this device. {saved.length}/40 colours.</p>{saved.length ? <><div className="saved-list">{saved.map(c => <article key={c.id}><span style={{ backgroundColor: c.hex }} /><div><h3>{c.name}</h3><small className="saved-colour-context">{colourFamily(hexToRgb(c.hex))} family · {NAMING_LIBRARIES[c.library ?? 'ntc'].name}</small><button onClick={() => void copy(c.hex)}>{c.hex}<Copy size={12} /></button><p>{c.pencils[0]}</p>{c.recipe && <p className="saved-recipe">{c.recipe}</p>}</div><button className="icon-button" onClick={() => setSaved(previous => previous.filter(item => item.id !== c.id))} aria-label={`Remove ${c.name}`}><Trash2 size={16} /></button></article>)}</div><button className="primary-button export-button" onClick={exportPalette}><Download size={16} />Export palette, matches & recipes</button></> : <div className="palette-empty"><Palette size={36} strokeWidth={1} /><h3>Your next idea starts with a colour.</h3><p>Tap the bookmark beside a colour name<br />to keep it here with its closest materials.</p><button className="text-button" onClick={() => setDialog(null)}>Back to exploring<ArrowRight size={15} /></button></div>}</Modal>}
  </div>
}
