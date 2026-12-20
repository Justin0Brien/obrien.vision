import names from '../data/colour-names.json'
import xkcdNames from '../data/xkcd-colour-names.json'
import cssNames from '../data/css-colour-names.json'
import catalogue from '../data/pencils.json'

export type RGB = readonly [number, number, number]
export type Lab = readonly [number, number, number]
export type Series = 'luminance' | 'polychromos' | 'pablo'
export type NamingLibrary = 'ntc' | 'xkcd' | 'css'
export const NAMING_LIBRARIES: Record<NamingLibrary, { name: string; count: number }> = {
  ntc: { name: 'Name that Color', count: names.length },
  xkcd: { name: 'xkcd survey', count: xkcdNames.length },
  css: { name: 'CSS web colours', count: cssNames.length },
}
export type Pencil = {
  series: Series
  code: string
  name: string
  hex: string
  source: string
  metallic?: boolean
}
export type Match = Pencil & { distance: number }

export const SERIES: Record<Series, { name: string; brand: string; count: number }> = {
  luminance: { name: 'Luminance', brand: 'Caran d’Ache', count: 100 },
  polychromos: { name: 'Polychromos', brand: 'Faber-Castell', count: 140 },
  pablo: { name: 'Pablo', brand: 'Caran d’Ache', count: 120 },
}

export function hexToRgb(hex: string): RGB {
  const value = Number.parseInt(hex.replace('#', ''), 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

export function rgbToHex(rgb: RGB): string {
  return '#' + rgb.map(c => Math.round(c).toString(16).padStart(2, '0')).join('').toUpperCase()
}

export function rgbToHsl(rgb: RGB): RGB {
  const [r, g, b] = rgb.map(v => v / 255)
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  const delta = max - min, lightness = (max + min) / 2
  let hue = 0, saturation = 0
  if (delta) {
    saturation = delta / (1 - Math.abs(2 * lightness - 1))
    hue = max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4
  }
  return [Math.round((hue * 60 + 360) % 360), Math.round(saturation * 100), Math.round(lightness * 100)]
}

// IEC sRGB → CIE XYZ → CIELAB, D65 reference white, 2° observer.
export function rgbToLab(rgb: RGB): Lab {
  const [r, g, b] = rgb.map(v => {
    v /= 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  const f = (v: number) => v > 216 / 24389 ? Math.cbrt(v) : (24389 / 27 * v + 16) / 116
  const x = f((r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047)
  const y = f(r * 0.2126729 + g * 0.7151522 + b * 0.072175)
  const z = f((r * 0.0193339 + g * 0.119192 + b * 0.9503041) / 1.08883)
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}

// CIEDE2000 with kL = kC = kH = 1. Verified against Sharma's reference pairs.
export function deltaE(a: Lab, b: Lab): number {
  const [l1, a1, b1] = a, [l2, a2, b2] = b
  const rad = Math.PI / 180
  const c1 = Math.hypot(a1, b1), c2 = Math.hypot(a2, b2)
  const cMean7 = ((c1 + c2) / 2) ** 7
  const g = 0.5 * (1 - Math.sqrt(cMean7 / (cMean7 + 25 ** 7)))
  const ap1 = (1 + g) * a1, ap2 = (1 + g) * a2
  const cp1 = Math.hypot(ap1, b1), cp2 = Math.hypot(ap2, b2)
  const hue = (x: number, y: number) => x === 0 && y === 0 ? 0 : (Math.atan2(y, x) / rad + 360) % 360
  const hp1 = hue(ap1, b1), hp2 = hue(ap2, b2)
  const dl = l2 - l1, dc = cp2 - cp1
  let dh = hp2 - hp1
  if (cp1 * cp2 === 0) dh = 0
  else if (dh > 180) dh -= 360
  else if (dh < -180) dh += 360
  const dH = 2 * Math.sqrt(cp1 * cp2) * Math.sin(dh * rad / 2)
  const lMean = (l1 + l2) / 2, cMean = (cp1 + cp2) / 2
  let hMean = hp1 + hp2
  if (cp1 * cp2 !== 0) {
    hMean = Math.abs(hp1 - hp2) <= 180 ? hMean / 2 : (hMean + (hMean < 360 ? 360 : -360)) / 2
  }
  const t = 1 - 0.17 * Math.cos((hMean - 30) * rad) + 0.24 * Math.cos(2 * hMean * rad)
    + 0.32 * Math.cos((3 * hMean + 6) * rad) - 0.20 * Math.cos((4 * hMean - 63) * rad)
  const sl = 1 + 0.015 * (lMean - 50) ** 2 / Math.sqrt(20 + (lMean - 50) ** 2)
  const sc = 1 + 0.045 * cMean, sh = 1 + 0.015 * cMean * t
  const rt = -2 * Math.sqrt(cMean ** 7 / (cMean ** 7 + 25 ** 7))
    * Math.sin(60 * Math.exp(-(((hMean - 275) / 25) ** 2)) * rad)
  return Math.sqrt((dl / sl) ** 2 + (dc / sc) ** 2 + (dH / sh) ** 2 + rt * (dc / sc) * (dH / sh))
}

const namedColours = /* @__PURE__ */ Object.fromEntries(Object.entries({ ntc: names, xkcd: xkcdNames, css: cssNames })
  .map(([id, entries]) => [id, entries.map(n => ({ ...n, lab: rgbToLab(hexToRgb(n.hex)) }))])) as Record<NamingLibrary, { name: string; hex: string; lab: Lab }[]>
export const pencils = /* @__PURE__ */ (catalogue as Pencil[]).map(p => ({ ...p, lab: rgbToLab(hexToRgb(p.hex)) }))

export function colourName(rgb: RGB, library: NamingLibrary = 'ntc'): string {
  const lab = rgbToLab(rgb)
  const references = namedColours[library]
  let closest = references[0], distance = Infinity
  for (const colour of references) {
    const d = deltaE(lab, colour.lab)
    if (d < distance) { closest = colour; distance = d }
  }
  return closest.name
}

// Broad, deliberately approximate families based on the sampled colour itself,
// independent of the naming library. Neutral guards avoid assigning a hue to grey.
export function colourFamily(rgb: RGB): string {
  const [h, s, l] = rgbToHsl(rgb)
  const [lightness, a, b] = rgbToLab(rgb)
  const chroma = Math.hypot(a, b)
  if (lightness < 12 && chroma < 12) return 'Black'
  if (lightness > 95 && chroma < 7) return 'White'
  if (chroma < 8) return 'Grey'
  if (h >= 345 || h < 15) return l >= 65 ? 'Pink' : 'Red'
  if (h < 65 && lightness < 65 && (h < 45 || s < 65)) return 'Brown'
  if (h < 45) return 'Orange'
  if (h < 70) return 'Yellow'
  if (h < 165) return 'Green'
  if (h < 195) return 'Teal'
  if (h < 260) return 'Blue'
  if (h < 290 || (h < 335 && l < 55)) return 'Purple'
  return 'Pink'
}

export function matchPencils(rgb: RGB, series: Series | 'all' = 'all'): Match[] {
  const lab = rgbToLab(rgb)
  return pencils
    .filter(p => !p.metallic && (series === 'all' || p.series === series))
    .map(p => ({ ...p, distance: deltaE(lab, p.lab) }))
    .sort((a, b) => a.distance - b.distance)
}

export function matchLabel(distance: number): string {
  if (distance < 3) return 'Very close'
  if (distance < 8) return 'Close match'
  if (distance < 15) return 'Similar shade'
  return 'Nearest available'
}

export function inkFor(rgb: RGB): string {
  const [r, g, b] = rgb.map(c => c / 255).map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  const luminance = r * 0.2126 + g * 0.7152 + b * 0.0722
  // Black or white keeps even mid-tone swatches above 4.5:1 contrast.
  return luminance > 0.179 ? '#000000' : '#ffffff'
}
