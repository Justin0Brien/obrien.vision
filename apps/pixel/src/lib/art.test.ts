import { describe, expect, it } from 'vitest'
import { CATALOGUES, DEFAULT_PREFERENCES, MATERIALS, matchMaterials, parsePaletteCsv, parsePreferences, validateCatalogue } from './art'
import { hexToRgb } from './colour'

describe('art references', () => {
  it('ships attributed, unique, valid catalogues and keeps manufacturer identifiers', () => {
    expect(new Set(CATALOGUES.map(c => c.id)).size).toBe(CATALOGUES.length)
    expect(new Set(MATERIALS.map(c => c.id)).size).toBe(MATERIALS.length)
    for (const c of CATALOGUES) {
      expect(() => validateCatalogue({ ...c, id: 'custom-validation' })).not.toThrow()
      expect(c.provenance.url).toMatch(/^https:\/\//)
      expect(c.provenance.method.length).toBeGreaterThan(15)
      expect(c.colours.length).toBeGreaterThan(0)
      for (const m of c.colours) {
        expect(m.hex).toMatch(/^#[\da-f]{6}$/i)
        expect(m.code.trim()).not.toBe('')
        expect(m.name.trim()).not.toBe('')
      }
    }
    expect(CATALOGUES.find(c => c.id === 'prismacolor-premier')?.colours).toHaveLength(150)
    expect(CATALOGUES.find(c => c.id === 'holbein-artists')?.colours).toHaveLength(150)
    expect(CATALOGUES.find(c => c.id === 'derwent-chromaflow')?.colours).toHaveLength(150)
    expect(CATALOGUES.find(c => c.id === 'copic-sketch')?.colours).toHaveLength(358)
    expect(MATERIALS.find(m => m.catalogueId === 'derwent-coloursoft' && m.code === 'C030')?.productCode).toBe('0700955')
    // The source CSV's hex column for this entry was converted to scientific
    // notation. Reconstructing it from its explicit RGB channels avoids loss.
    expect(MATERIALS.find(m => m.catalogueId === 'dmc-cotton' && m.code === '221')?.hex).toBe('#883E43')
    expect(MATERIALS.find(m => m.catalogueId === 'copic-sketch' && m.code === 'BV000')?.specialEffect).not.toBe(true)
  })

  it('ranks only active materials and excludes special finishes and blenders', () => {
    const kit = MATERIALS.filter(m => m.catalogueId === 'copic-sketch').slice(0, 8)
    const matches = matchMaterials(hexToRgb(kit[0].hex), kit)
    expect(matches.every(m => kit.some(k => k.id === m.id) && !m.specialEffect)).toBe(true)
    expect(matches[0].distance).toBeCloseTo(0, 8)
    expect(matchMaterials([120, 80, 60], [])).toEqual([])
    expect(matchMaterials([255, 255, 255], MATERIALS).some(m => m.catalogueId === 'copic-sketch' && m.code === '0')).toBe(false)
  })

  it('only offers set-size memberships when a source chart accounts for the complete set', () => {
    for (const c of CATALOGUES) {
      const sizes = new Set(c.colours.flatMap(m => m.setSizes ?? []))
      for (const size of sizes) expect(c.colours.filter(m => m.setSizes?.includes(size))).toHaveLength(size)
    }
  })
})

describe('personal palettes and preferences', () => {
  const palette = { id: 'custom-example', brand: 'Studio', name: 'Paints', medium: 'acrylic', colours: [{ code: '01', name: 'Ultramarine', hex: '#304786', pigments: ['PB29'] }] }
  it('imports a validated palette with pigment metadata and safely rejects malformed data', () => {
    expect(validateCatalogue(palette).colours[0].pigments).toEqual(['PB29'])
    expect(() => validateCatalogue({ ...palette, colours: [{ code: '01', name: 'Bad', hex: '#nothex' }] })).toThrow(/Colour 1/)
    expect(() => validateCatalogue({ ...palette, medium: 'unknown' })).toThrow(/supported medium/)
    expect(() => validateCatalogue({ ...palette, colours: [...palette.colours, ...palette.colours] })).toThrow(/more than once/)
    expect(() => validateCatalogue({ ...palette, colours: [] })).toThrow(/between 1 and 5,000/)
    expect(validateCatalogue({ ...palette, provenance: { url: 'javascript:alert(1)' } }).provenance.url).toBeUndefined()
    expect(validateCatalogue({ ...palette, id: '__proto__' }).id).toMatch(/^custom-/)
  })

  it('reads quoted CSV, BOM, escaped quotes, CRLF and optional columns', () => {
    expect(parsePaletteCsv('\uFEFFcode,name,hex,pigments\r\n01,"Blue, warm",#304786,PB29\r\n02,"Titanium ""white""",#FAFAF0,PW6')).toEqual([
      { code: '01', name: 'Blue, warm', hex: '#304786', pigments: 'PB29' },
      { code: '02', name: 'Titanium "white"', hex: '#FAFAF0', pigments: 'PW6' },
    ])
    expect(() => parsePaletteCsv('code,name,hex\n01,"unfinished,#304786')).toThrow(/closing quote/)
    expect(() => parsePaletteCsv('name,rgb\nBlue,123')).toThrow(/headings/)
  })

  it('recovers safely from corrupt stored preferences while keeping a valid empty kit', () => {
    expect(parsePreferences(null)).toEqual(DEFAULT_PREFERENCES)
    expect(parsePreferences({ medium: '__proto__', paper: 'constructor', maxComponents: 15, owned: [1, 'test', 'test'] })).toEqual({ ...DEFAULT_PREFERENCES, owned: ['test'] })
    expect(parsePreferences({ medium: 'watercolour', onlyOwned: true, owned: [], paper: 'tan', maxComponents: 2 })).toEqual({ ...DEFAULT_PREFERENCES, medium: 'watercolour', onlyOwned: true, paper: 'tan', maxComponents: 2 })
  })
})
