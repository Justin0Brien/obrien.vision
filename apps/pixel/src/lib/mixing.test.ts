import { describe, expect, it } from 'vitest'
import { hexToRgb, rgbToLab } from './colour'
import { PAPERS } from './art'
import type { Material, Medium } from './art'
import { predictMixture, recipeText, searchRecipes } from './mixing'

function material(code: string, hex: string, medium: Medium = 'acrylic'): Material {
  return { id: `test:${code}`, catalogueId: 'test', brand: 'Test', range: 'Studio', medium, code, name: code, hex, lab: rgbToLab(hexToRgb(hex)) }
}
const blue = material('Blue', '#002185'), yellow = material('Yellow', '#FCD200'), white = material('White', '#FAFAF5')

describe('physical and optical colour predictions', () => {
  it('matches Spectral.js’s independently published yellow/blue example', () => {
    const prediction = predictMixture([{ material: blue, parts: 1 }, { material: yellow, parts: 1 }], 'physical')
    expect(prediction).toBe('#3D933E')
    const [r, g, b] = hexToRgb(prediction)
    expect(g).toBeGreaterThan(r)
    expect(g).toBeGreaterThan(b)
  })
  it('preserves single-colour endpoints and is independent of physical mixing order', () => {
    expect(predictMixture([{ material: blue, parts: 1 }], 'physical')).toBe(blue.hex)
    const a = [{ material: blue, parts: 3 }, { material: yellow, parts: 1 }]
    expect(predictMixture(a, 'physical')).toBe(predictMixture([...a].reverse(), 'physical'))
    expect(predictMixture(a, 'physical', 'black')).toBe(predictMixture(a, 'physical', 'white'))
  })
  it('uses the paper for light washes and does not let transparent colour lighten dark paper', () => {
    const colours = [{ material: blue, parts: 1 }, { material: yellow, parts: 1 }]
    const lightness = (hex: string) => rgbToLab(hexToRgb(hex))[0]
    expect(lightness(predictMixture(colours, 'wash', 'white', .1))).toBeGreaterThan(lightness(predictMixture(colours, 'wash', 'white', 1)))
    expect(lightness(predictMixture(colours, 'wash', 'black', .5))).toBeLessThanOrEqual(lightness(PAPERS.black.hex) + .5)
    expect(lightness(predictMixture(colours, 'glaze', 'black', .5))).toBeLessThanOrEqual(lightness(PAPERS.black.hex) + .5)
    expect(predictMixture(colours, 'layer', 'tan', .5)).not.toBe(predictMixture(colours, 'layer', 'white', .5))
    expect(() => predictMixture(colours, 'none')).toThrow()
    expect(() => predictMixture([{ material: blue, parts: 0 }], 'physical')).toThrow()
  })
})

describe('inverse recipe search', () => {
  it('recovers a known practical pair and only uses colours in the active medium and kit', () => {
    const result = searchRecipes({ target: '#3D933E', materials: [blue, yellow, white, material('Other medium', '#3D933E', 'oil'), { ...white, id: 'metallic', specialEffect: true }], medium: 'acrylic', paper: 'white', maxComponents: 2 })
    expect(result.recipes[0].distance).toBeLessThan(.01)
    expect(result.recipes[0].ingredients.map(i => i.parts)).toEqual([1, 1])
    for (const r of result.recipes) {
      expect(r.ingredients.length).toBeLessThanOrEqual(2)
      expect(r.ingredients.every(i => ['test:Blue', 'test:Yellow', 'test:White'].includes(i.material.id))).toBe(true)
      expect(r.ingredients.every(i => Number.isInteger(i.parts) && i.parts > 0)).toBe(true)
    }
    expect(recipeText(result.recipes[0], 'acrylic', 'white')).toContain('CIEDE2000 ΔE')
    expect(recipeText(result.recipes[0], 'acrylic', 'white')).not.toContain('paper')
  })
  it('can use a third modifier without worsening the best two-colour estimate', () => {
    const materials = [blue, yellow, white, material('Red', '#C12230')]
    const target = predictMixture([{ material: blue, parts: 2 }, { material: yellow, parts: 2 }, { material: white, parts: 1 }], 'physical')
    const request = { target, materials, medium: 'acrylic' as const, paper: 'white' as const }
    const pairs = searchRecipes({ ...request, maxComponents: 2 })
    const triples = searchRecipes({ ...request, maxComponents: 3 })
    expect(triples.recipes[0].distance).toBeLessThanOrEqual(pairs.recipes[0].distance)
    expect(triples.recipes[0].ingredients).toHaveLength(3)
    expect(triples.recipes.some(r => r.ingredients.length === 2)).toBe(true)
  })
  it('handles an empty kit, a single paint, and media that cannot be mixed', () => {
    expect(searchRecipes({ target: '#3D933E', materials: [], medium: 'acrylic', paper: 'white', maxComponents: 3 }).recipes).toEqual([])
    expect(searchRecipes({ target: blue.hex, materials: [blue], medium: 'acrylic', paper: 'white', maxComponents: 3 }).single?.distance).toBe(0)
    const thread = material('Thread', '#DD9933', 'thread')
    expect(searchRecipes({ target: thread.hex, materials: [thread], medium: 'thread', paper: 'white', maxComponents: 3 })).toMatchObject({ recipes: [], evaluated: 0 })
  })
})
