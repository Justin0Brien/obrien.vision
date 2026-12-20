import type { Material } from './art'

export const MEDIA = {
  pencil: { name: 'Coloured pencils', singular: 'pencil', mode: 'layer', action: 'Layer', hint: 'Build light layers in the suggested proportions. Paper tooth, pressure and burnishing change the result.' },
  'water-soluble': { name: 'Water-soluble pencils & crayons', singular: 'water-soluble colour', mode: 'wash', action: 'Wash', hint: 'Combine colours, then activate with water. Paper showing through represents a lighter wash, not a measured water ratio. Inktense becomes permanent when dry.' },
  watercolour: { name: 'Watercolour', singular: 'paint', mode: 'wash', action: 'Mix a wash', hint: 'Mix the colours, then dilute to let the paper show through. Wash strength is a starting guide, not a measured paint-to-water ratio.' },
  oil: { name: 'Oil paint', singular: 'paint', mode: 'physical', action: 'Mix', hint: 'Use relative parts of paint. Add a white from your kit for lighter values. Tinting strength and the paint’s binder change the result.' },
  acrylic: { name: 'Acrylic paint', singular: 'paint', mode: 'physical', action: 'Mix', hint: 'Use relative parts of paint. Add a white from your kit for lighter values; acrylics can change colour as they dry.' },
  gouache: { name: 'Gouache', singular: 'paint', mode: 'physical', action: 'Mix', hint: 'Use relative parts of paint. A white from your kit lightens the mixture; opacity and drying affect the final shade.' },
  'acrylic-gouache': { name: 'Acrylic gouache', singular: 'paint', mode: 'physical', action: 'Mix', hint: 'Mix while wet in relative parts. Dry acrylic gouache cannot be reactivated with water.' },
  pastel: { name: 'Soft pastels & pastel pencils', singular: 'pastel', mode: 'layer', action: 'Layer', hint: 'Apply light layers in the suggested proportions, then blend gently. Paper tooth and pastel hardness affect coverage.' },
  'hard-pastel': { name: 'Hard pastels', singular: 'pastel', mode: 'layer', action: 'Layer', hint: 'Build light layers before blending. Relative passes are approximate; paper tooth affects coverage.' },
  'oil-pastel': { name: 'Oil pastels', singular: 'pastel', mode: 'layer', action: 'Layer', hint: 'Layer, then blend in the suggested proportions. Opacity and pressure change the result.' },
  marker: { name: 'Alcohol markers', singular: 'marker', mode: 'glaze', action: 'Overlay', hint: 'Overlay light passes on the selected paper. These transparent inks cannot lighten dark paper. Solvent, drying and layer order change the result.' },
  'water-marker': { name: 'Water-based markers', singular: 'marker', mode: 'glaze', action: 'Overlay', hint: 'Overlay light passes or blend while wet. Transparent inks rely on the paper for lighter values.' },
  'acrylic-marker': { name: 'Acrylic markers', singular: 'marker', mode: 'layer', action: 'Layer', hint: 'Layer on the surface or blend while wet if the maker permits it. Opaque dry layers can cover earlier ones.' },
  miniature: { name: 'Miniature paints', singular: 'paint', mode: 'physical', action: 'Mix', hint: 'Mix relative parts of compatible acrylic paints. Metallics, varnishes and special finishes are excluded.' },
  thread: { name: 'Embroidery floss', singular: 'thread', mode: 'none', action: 'Match', hint: 'Choose the nearest thread reference. A pigment mixing recipe does not describe embroidery floss.' },
  reference: { name: 'Colour reference systems', singular: 'reference', mode: 'none', action: 'Match', hint: 'Reference chips are colour descriptions, not mixable materials. Screen values are approximate.' },
} as const
export type Medium = keyof typeof MEDIA
export type MixingMode = typeof MEDIA[Medium]['mode']
export function describeMaterial(m: Pick<Material, 'brand' | 'range' | 'name' | 'code' | 'codeType'>): string {
  return `${m.brand} ${m.range} — ${m.codeType === 'catalogue' ? '' : `${m.code} `}${m.name}`
}

export const PAPERS = {
  white: { name: 'White', hex: '#FFFFFF' },
  cream: { name: 'Warm cream', hex: '#F4E8CD' },
  tan: { name: 'Toned tan', hex: '#B89570' },
  grey: { name: 'Mid-grey', hex: '#808080' },
  black: { name: 'Black', hex: '#171717' },
} as const
export type Paper = keyof typeof PAPERS
