import originalPencils from '../data/pencils.json'
import { deltaE, hexToRgb, rgbToLab } from './colour'
import type { Lab, RGB } from './colour'

import { MEDIA, PAPERS } from './art-media'
import type { Medium, Paper } from './art-media'
export { MEDIA, PAPERS, describeMaterial } from './art-media'
export type { Medium, Paper, MixingMode } from './art-media'

export type ArtColour = {
  code: string
  name: string
  hex: string
  productCode?: string
  codeType?: 'catalogue'
  pigments?: string[]
  opacity?: string
  lightfastness?: string
  setSizes?: number[]
  specialEffect?: boolean
}
export type ArtCatalogue = {
  id: string
  brand: string
  name: string
  medium: Medium
  provenance: { url?: string; method: string; accessed?: string }
  colours: ArtColour[]
  custom?: boolean
}
export type Material = ArtColour & { id: string; catalogueId: string; brand: string; range: string; medium: Medium; lab: Lab }
export type MaterialMatch = Material & { distance: number }

const originals: ArtCatalogue[] = [
  ['luminance', 'Caran d’Ache', 'Luminance', 'https://www.carandache.com/content_files/uploaded_doc/product/11257/colour_chart_luminance_en.pdf'],
  ['polychromos', 'Faber-Castell', 'Polychromos', 'https://www.faber-castell.com/-/media/Faber-Castell-new/PDF/en/Colourchart-Polychromos-Artists-colour-pencils.ashx'],
  ['pablo', 'Caran d’Ache', 'Pablo', 'https://www.carandache.com/content_files/uploaded_doc/product/10466/cartella_colori_pablo_it.pdf'],
].map(([id, brand, name, url]) => ({
  id, brand, name, medium: 'pencil', provenance: { url, method: 'Manufacturer chart digital swatches; the 20 new Polychromos swatches are Javier Origin digital approximations.' },
  colours: originalPencils.filter(p => p.series === id).map(p => ({ code: p.code, name: p.name, hex: p.hex, specialEffect: 'metallic' in p && Boolean(p.metallic) })),
}))
const files = import.meta.glob<ArtCatalogue>('../data/art/*.json', { eager: true, import: 'default' })
export const CATALOGUES: ArtCatalogue[] = [...originals, ...Object.values(files)].sort((a, b) => `${a.brand} ${a.name}`.localeCompare(`${b.brand} ${b.name}`))

export function materialsFrom(catalogues: ArtCatalogue[]): Material[] {
  return catalogues.flatMap(c => c.colours.map(colour => ({ ...colour, id: `${c.id}:${colour.code}`, catalogueId: c.id, brand: c.brand, range: c.name, medium: c.medium, lab: rgbToLab(hexToRgb(colour.hex)) })))
}
export const MATERIALS = materialsFrom(CATALOGUES)

export function matchMaterials(rgb: RGB, materials: Material[]): MaterialMatch[] {
  const lab = rgbToLab(rgb)
  return materials.filter(m => !m.specialEffect).map(m => ({ ...m, distance: deltaE(lab, m.lab) }))
    .sort((a, b) => a.distance - b.distance || a.id.localeCompare(b.id))
}

export type ArtPreferences = { medium: Medium; ranges: string[]; owned: string[]; onlyOwned: boolean; paper: Paper; maxComponents: 2 | 3 }
export const ART_PREFERENCES_KEY = 'pixel.art-preferences.v1'
export const CUSTOM_CATALOGUES_KEY = 'pixel.art-catalogues.v1'
export const DEFAULT_PREFERENCES: ArtPreferences = { medium: 'pencil', ranges: [], owned: [], onlyOwned: false, paper: 'white', maxComponents: 3 }

export function isMedium(value: unknown): value is Medium { return typeof value === 'string' && Object.hasOwn(MEDIA, value) }

export function parsePreferences(value: unknown): ArtPreferences {
  if (!value || typeof value !== 'object') return { ...DEFAULT_PREFERENCES }
  const p = value as Record<string, unknown>
  const strings = (v: unknown) => Array.isArray(v) ? [...new Set(v.filter((s): s is string => typeof s === 'string' && s.length < 250))].slice(0, 20000) : []
  return { medium: isMedium(p.medium) ? p.medium : 'pencil', ranges: strings(p.ranges), owned: strings(p.owned), onlyOwned: p.onlyOwned === true,
    paper: typeof p.paper === 'string' && Object.hasOwn(PAPERS, p.paper) ? p.paper as Paper : 'white', maxComponents: p.maxComponents === 2 ? 2 : 3 }
}

export function readPreferences(): ArtPreferences {
  try { return parsePreferences(JSON.parse(localStorage.getItem(ART_PREFERENCES_KEY) || 'null')) } catch { return { ...DEFAULT_PREFERENCES } }
}

export function validateCatalogue(value: unknown): ArtCatalogue {
  if (!value || typeof value !== 'object') throw new Error('Choose a palette containing a brand, range name, medium and colours.')
  const p = value as Record<string, unknown>
  const short = (v: unknown, max = 150): v is string => typeof v === 'string' && v.trim().length > 0 && v.length <= max
  if (!short(p.brand) || !short(p.name) || !isMedium(p.medium)) throw new Error('The palette needs a brand, range name and a supported medium.')
  if (!Array.isArray(p.colours) || p.colours.length < 1 || p.colours.length > 5000) throw new Error('A palette must contain between 1 and 5,000 colours.')
  const codes = new Set<string>()
  const colours: ArtColour[] = p.colours.map((v, i) => {
    if (!v || typeof v !== 'object' || !short(v.code, 100) || !short(v.name) || typeof v.hex !== 'string' || !/^#[\da-f]{6}$/i.test(v.hex)) throw new Error(`Colour ${i + 1} needs a unique code, a name and a six-digit hex value such as #C05030.`)
    const code = v.code.trim()
    if (codes.has(code)) throw new Error(`The code “${code}” appears more than once.`)
    codes.add(code)
    const c: ArtColour = { code, name: v.name.trim(), hex: v.hex.toUpperCase() }
    if (v.specialEffect === true) c.specialEffect = true
    if (v.codeType === 'catalogue') c.codeType = 'catalogue'
    if (short(v.productCode, 100)) c.productCode = v.productCode.trim()
    if (Array.isArray(v.pigments) && v.pigments.length <= 20 && v.pigments.every((s: unknown) => typeof s === 'string' && /^[PN][A-Za-z]{1,3}\d+$/.test(s))) c.pigments = v.pigments
    if (short(v.opacity, 80)) c.opacity = v.opacity.trim()
    if (short(v.lightfastness, 150)) c.lightfastness = v.lightfastness.trim()
    if (Array.isArray(v.setSizes) && v.setSizes.every((s: unknown) => Number.isInteger(s) && Number(s) > 0 && Number(s) <= 5000)) c.setSizes = [...new Set(v.setSizes)] as number[]
    return c
  })
  const provenance = p.provenance && typeof p.provenance === 'object' ? p.provenance as Record<string, unknown> : {}
  const url = typeof provenance.url === 'string' && /^https?:\/\//.test(provenance.url) ? provenance.url.slice(0, 2000) : undefined
  return { id: typeof p.id === 'string' && /^custom-[a-z\d-]+$/i.test(p.id) ? p.id : `custom-${crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`}`, brand: p.brand.trim(), name: p.name.trim(), medium: p.medium,
    provenance: { method: short(provenance.method, 500) ? provenance.method : 'Personal digital swatches, imported on this device', url }, colours, custom: true }
}

export function readCustomCatalogues(): ArtCatalogue[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(CUSTOM_CATALOGUES_KEY) || '[]')
    if (!Array.isArray(value)) return []
    const result: ArtCatalogue[] = []
    for (const p of value.slice(0, 20)) {
      try { const c = validateCatalogue(p); if (!result.some(v => v.id === c.id)) result.push(c) } catch { /* Recover other valid palettes. */ }
    }
    return result
  } catch { return [] }
}

// RFC 4180-style CSV reader: quoted names may contain commas or newlines.
export function parsePaletteCsv(text: string): Record<string, string>[] {
  const rows: string[][] = []
  let row: string[] = [], field = '', quoted = false
  text = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === '"') {
      if (quoted && text[i + 1] === '"') { field += '"'; i++ } else quoted = !quoted
    } else if (c === ',' && !quoted) { row.push(field); field = '' }
    else if ((c === '\n' || c === '\r') && !quoted) {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(field); if (row.some(s => s.trim())) rows.push(row); row = []; field = ''
    } else field += c
  }
  if (quoted) throw new Error('A quoted field in the CSV is missing its closing quote.')
  row.push(field); if (row.some(s => s.trim())) rows.push(row)
  const headers = rows.shift()?.map(s => s.trim().toLowerCase()) ?? []
  if (!['code', 'name', 'hex'].every(s => headers.includes(s))) throw new Error('The CSV needs code, name and hex column headings.')
  return rows.map(r => Object.fromEntries(headers.map((h, i) => [h, r[i]?.trim() ?? ''])))
}
