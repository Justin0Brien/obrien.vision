import { describe, expect, it } from 'vitest'
import { colourFamily, colourName, deltaE, hexToRgb, matchPencils, NAMING_LIBRARIES, pencils, rgbToHex, rgbToHsl, rgbToLab } from './colour'
import type { Lab } from './colour'

describe('CIEDE2000', () => {
  // Published reference data: Sharma, Wu & Dalal (2005), supplementary Table 1.
  const pairs: [Lab, Lab, number][] = [
    [[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425],
    [[50, 3.1571, -77.2803], [50, 0, -82.7485], 2.8615],
    [[50, 2.8361, -74.02], [50, 0, -82.7485], 3.4412],
    [[50, -1.3802, -84.2814], [50, 0, -82.7485], 1],
    [[50, 0, 0], [50, -1, 2], 2.3669],
    [[50, 2.49, -0.001], [50, -2.49, 0.001], 7.1792],
    [[50, 2.49, -0.001], [50, -2.49, 0.0011], 7.2195],
    [[50, 2.5, 0], [50, 0, -2.5], 4.3065],
    [[50, 2.5, 0], [73, 25, -18], 27.1492],
  ]
  it.each(pairs)('agrees with a published reference pair', (a, b, expected) => {
    expect(deltaE(a, b)).toBeCloseTo(expected, 4)
    expect(deltaE(b, a)).toBeCloseTo(expected, 4)
    expect(deltaE(a, a)).toBe(0)
  })
})

describe('colour references', () => {
  it('converts sRGB reference primaries correctly', () => {
    expect(rgbToLab([0, 0, 0])).toEqual([0, 0, 0])
    const white = rgbToLab([255, 255, 255])
    expect(white[0]).toBeCloseTo(100, 3)
    expect(white[1]).toBeCloseTo(0, 3)
    const red = rgbToLab([255, 0, 0])
    expect(red[0]).toBeCloseTo(53.2408, 3)
    expect(red[1]).toBeCloseTo(80.0925, 3)
    expect(red[2]).toBeCloseTo(67.2032, 3)
    expect(rgbToHsl([255, 0, 0])).toEqual([0, 100, 50])
    expect(rgbToHsl([128, 128, 128])).toEqual([0, 0, 50])
    expect(rgbToHex(hexToRgb('#21A4FE'))).toBe('#21A4FE')
  })
  it('has complete unique references with valid colour values and sources', () => {
    expect(pencils).toHaveLength(360)
    expect(new Set(pencils.map(p => `${p.series}:${p.code}`)).size).toBe(360)
    expect(pencils.filter(p => p.series === 'luminance')).toHaveLength(100)
    expect(pencils.filter(p => p.series === 'pablo')).toHaveLength(120)
    expect(pencils.filter(p => p.series === 'polychromos')).toHaveLength(140)
    expect(pencils.filter(p => p.source === 'digital-reference')).toHaveLength(20)
    for (const p of pencils) {
      expect(p.hex).toMatch(/^#[0-9a-f]{6}$/)
      expect(p.name.length).toBeGreaterThan(2)
      expect(p.lab.every(Number.isFinite)).toBe(true)
    }
  })
  it('ranks an exact swatch first and respects a selected pencil range', () => {
    for (const series of ['luminance', 'pablo', 'polychromos'] as const) {
      const reference = pencils.find(p => p.series === series && !p.metallic)!
      const matches = matchPencils(hexToRgb(reference.hex), series)
      expect(matches[0].distance).toBeCloseTo(0, 8)
      expect(matches.every(p => p.series === series && !p.metallic)).toBe(true)
      expect(matches.every((p, i) => i === 0 || p.distance >= matches[i - 1].distance)).toBe(true)
    }
    expect(matchPencils([160, 150, 130]).every(p => !p.metallic)).toBe(true)
    expect(colourName([0, 0, 0])).toBe('Black')
    expect(colourName([255, 255, 255])).toBe('White')
  })
  it('uses distinct, attributed naming libraries for the same sampled colour', () => {
    expect(Object.values(NAMING_LIBRARIES).map(library => library.count)).toEqual([1566, 949, 148])
    expect(colourName(hexToRgb('#863c3c'))).toBe('Lotus')
    expect(colourName(hexToRgb('#863c3c'), 'xkcd')).not.toBe('Lotus')
    expect(colourName(hexToRgb('#863c3c'), 'css')).not.toBe('Lotus')
    expect(colourName(hexToRgb('#acc2d9'), 'xkcd')).toBe('Cloudy blue')
    expect(colourName(hexToRgb('#663399'), 'css')).toBe('Rebecca Purple')
    for (const library of ['ntc', 'xkcd', 'css'] as const) {
      expect(colourName([0, 0, 0], library)).toBe('Black')
      expect(colourName([255, 255, 255], library)).toBe('White')
    }
  })
  it.each([
    ['#863c3c', 'Red'], ['#ff0000', 'Red'], ['#ffc0cb', 'Pink'],
    ['#8b4513', 'Brown'], ['#ffa500', 'Orange'], ['#ffff00', 'Yellow'],
    ['#008000', 'Green'], ['#008080', 'Teal'], ['#0000ff', 'Blue'],
    ['#800080', 'Purple'], ['#808080', 'Grey'], ['#000000', 'Black'], ['#ffffff', 'White'],
    ['#090a0b', 'Black'], ['#fdfdfc', 'White'], ['#82807f', 'Grey'],
  ])('describes %s as the %s family independently of the specific name', (hex, family) => {
    expect(colourFamily(hexToRgb(hex))).toBe(family)
  })
})
