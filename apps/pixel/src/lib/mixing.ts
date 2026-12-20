import { Color, mix } from 'spectral.js'
import { deltaE, hexToRgb, rgbToLab } from './colour'
import type { Lab } from './colour'
import { describeMaterial, MEDIA, PAPERS } from './art-media'
import type { Material, Medium, MixingMode, Paper } from './art'

export type Ingredient = { material: Material; parts: number }
export type Recipe = { ingredients: Ingredient[]; hex: string; distance: number; coverage: number }
export type MixingRequest = { target: string; materials: Material[]; medium: Medium; paper: Paper; maxComponents: 2 | 3 }
export type MixingResult = { recipes: Recipe[]; single: { material: Material; distance: number } | null; evaluated: number; shortlisted: number }

// Spectral.js reconstructs approximate reflectance from digital swatches. It
// cannot recover measured pigment spectra, actual tinting strength or opacity.
const spectra = new Map<string, Color>()
function spectral(hex: string): Color {
  let colour = spectra.get(hex)
  if (!colour) { colour = new Color(hex); spectra.set(hex, colour) }
  return colour
}

export function predictMixture(ingredients: Ingredient[], mode: MixingMode, paper: Paper = 'white', coverage = 1): string {
  if (mode === 'none' || !ingredients.length) throw new Error('This medium does not support pigment mixing.')
  if (ingredients.some(i => !Number.isFinite(i.parts) || i.parts <= 0) || coverage <= 0 || coverage > 1) throw new Error('Mixing parts and coverage must be positive.')
  const total = ingredients.reduce((sum, i) => sum + i.parts, 0)
  if (mode === 'physical') {
    if (ingredients.length === 1) return ingredients[0].material.hex.toUpperCase()
    return mix(...ingredients.map(i => [spectral(i.material.hex), i.parts] as [Color, number])).toString().toUpperCase()
  }
  if (ingredients.length === 1 && coverage === 1 && (mode === 'layer' || paper === 'white')) return ingredients[0].material.hex.toUpperCase()
  const substrate = spectral(PAPERS[paper].hex).R
  // Optical layering: geometric reflectance combines relative layer passes.
  // Pencil/pastel particles can cover the substrate; transparent washes/inks
  // multiply the substrate's reflectance and cannot lighten black paper.
  const reflectance = substrate.map((p, band) => {
    const pigment = Math.exp(ingredients.reduce((sum, i) => sum + Math.log(Math.max(1e-8, spectral(i.material.hex).R[band])) * i.parts / total, 0))
    return mode === 'layer' ? p * (1 - coverage) + pigment * coverage : p * pigment ** coverage
  })
  return new Color(reflectance).toString().toUpperCase()
}

function shortlist(materials: Material[], lab: Lab): Material[] {
  const ranked = materials.map(m => ({ material: m, distance: deltaE(lab, m.lab) })).sort((a, b) => a.distance - b.distance)
  if (ranked.length <= 28) return ranked.map(r => r.material)
  const selected = ranked.slice(0, 12).map(r => r.material)
  // Preserve light/dark modifiers and spread the remaining candidates through
  // Lab. Taking only the nearest singles would miss yellow + blue → green.
  for (const extreme of [materials.reduce((a, b) => a.lab[0] > b.lab[0] ? a : b), materials.reduce((a, b) => a.lab[0] < b.lab[0] ? a : b)]) {
    if (!selected.some(s => s.id === extreme.id)) selected.push(extreme)
  }
  while (selected.length < 28) {
    let best: Material | undefined, spread = -1
    for (const m of materials) {
      if (selected.some(s => s.id === m.id)) continue
      const d = Math.min(...selected.map(s => (s.lab[0] - m.lab[0]) ** 2 + (s.lab[1] - m.lab[1]) ** 2 + (s.lab[2] - m.lab[2]) ** 2))
      if (d > spread) { spread = d; best = m }
    }
    if (!best) break
    selected.push(best)
  }
  return selected
}

const RATIOS = [[1, 1], [2, 1], [1, 2], [3, 1], [1, 3], [4, 1], [1, 4], [8, 1], [1, 8]] as const
const gcd = (a: number, b: number): number => b ? gcd(b, a % b) : a
function normalise(ingredients: Ingredient[]): Ingredient[] {
  const divisor = ingredients.map(i => i.parts).reduce(gcd)
  return ingredients.map(i => ({ ...i, parts: i.parts / divisor })).sort((a, b) => b.parts - a.parts || a.material.id.localeCompare(b.material.id))
}

export function searchRecipes(request: MixingRequest): MixingResult {
  const { target, medium, paper, maxComponents } = request
  const mode = MEDIA[medium].mode
  // A request can never mix incompatible media, special finishes, or materials
  // outside the caller's active kit. Paper never stands in for white paint.
  const available = request.materials.filter(m => m.medium === medium && !m.specialEffect)
  const lab = rgbToLab(hexToRgb(target))
  const singles = available.map(material => ({ material, distance: deltaE(lab, material.lab) })).sort((a, b) => a.distance - b.distance)
  const result: MixingResult = { recipes: [], single: singles[0] ?? null, evaluated: 0, shortlisted: 0 }
  if (mode === 'none' || !available.length) return result
  const candidates = shortlist(available, lab)
  result.shortlisted = candidates.length
  const coverages = mode === 'physical' ? [1] : [1, .75, .5, .25, .1]
  const buckets = new Map<number, Recipe[]>([[1, []], [2, []], [3, []]])
  function consider(ingredients: Ingredient[]) {
    const best = buckets.get(ingredients.length)!
    for (const coverage of coverages) {
      const hex = predictMixture(ingredients, mode, paper, coverage)
      const distance = deltaE(lab, rgbToLab(hexToRgb(hex)))
      result.evaluated++
      // Keep a bounded shortlist; independent component sets are chosen below.
      if (best.length < 90 || distance < best[best.length - 1].distance) {
        best.push({ ingredients, hex, distance, coverage })
        best.sort((a, b) => a.distance - b.distance || a.ingredients.length - b.ingredients.length)
        if (best.length > 90) best.pop()
      }
    }
  }
  // One-colour dilution/pressure is useful too, and is labelled accordingly.
  if (mode !== 'physical') for (const material of candidates) consider([{ material, parts: 1 }])
  for (let a = 0; a < candidates.length; a++) {
    for (let b = a + 1; b < candidates.length; b++) {
      if (candidates[a].hex === candidates[b].hex) continue
      for (const [pa, pb] of RATIOS) consider([{ material: candidates[a], parts: pa }, { material: candidates[b], parts: pb }])
    }
  }
  if (maxComponents === 3) {
    const pairs = buckets.get(2)!.slice(0, 12)
    for (const pair of pairs) for (const modifier of candidates) {
      if (pair.ingredients.some(i => i.material.id === modifier.id)) continue
      for (const amount of [1, 2]) consider([...pair.ingredients.map(i => ({ ...i, parts: i.parts * 2 })), { material: modifier, parts: amount }])
    }
  }
  const seen = new Set<string>()
  const best = [...buckets.values()].flat().sort((a, b) => a.distance - b.distance).filter(r => {
    const key = r.ingredients.map(i => i.material.id).sort().join('|')
    if (seen.has(key)) return false
    seen.add(key)
    r.ingredients = normalise(r.ingredients)
    return true
  })
  // Keep simpler alternatives even when three-component mixes dominate the
  // closest results; the UI's "fewest colours" ordering must have real options.
  result.recipes = [1, 2, 3].flatMap(count => best.filter(r => r.ingredients.length === count).slice(0, 4))
    .sort((a, b) => a.distance - b.distance)
  return result
}

export function recipeText(recipe: Recipe, medium: Medium, paper: Paper): string {
  const mode = MEDIA[medium].mode
  const parts = recipe.ingredients.map(i => `${i.parts} ${i.parts === 1 ? 'part' : 'parts'} ${describeMaterial(i.material)}`).join(' + ')
  const substrate = mode === 'physical' ? '' : `; ${PAPERS[paper].name.toLowerCase()} paper; ${Math.round(recipe.coverage * 100)}% ${mode === 'wash' ? 'wash strength' : mode === 'glaze' ? 'layer strength' : 'coverage'}`
  return `${MEDIA[medium].action}: ${parts}${substrate}. Predicted ${recipe.hex}; CIEDE2000 ΔE ${recipe.distance.toFixed(1)}. Approximate: test a swatch first.`
}
