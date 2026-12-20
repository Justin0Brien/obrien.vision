declare module 'spectral.js' {
  export class Color {
    constructor(value: string | number[])
    R: number[]
    sRGB: number[]
    KS: number[]
    luminance: number
    toGamut(options?: { method?: 'map' | 'clip' }): Color
    toString(options?: { format?: string }): string
  }
  export function mix(...colours: [Color, number][]): Color
}
