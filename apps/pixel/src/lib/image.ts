export type LoadedImage = {
  canvas: HTMLCanvasElement
  name: string
  originalWidth: number
  originalHeight: number
  note?: string
  demo?: boolean
}

const MAX_PIXELS = 12_000_000
const MAX_SIDE = 8192

function makeCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width; canvas.height = height
  return canvas
}

function rasterise(source: CanvasImageSource, width: number, height: number, name: string): LoadedImage {
  if (!width || !height) throw new Error('This image has no readable dimensions.')
  const ratio = Math.min(1, Math.sqrt(MAX_PIXELS / (width * height)), MAX_SIDE / Math.max(width, height))
  const canvas = makeCanvas(Math.max(1, Math.round(width * ratio)), Math.max(1, Math.round(height * ratio)))
  const context = canvas.getContext('2d', { colorSpace: 'srgb', willReadFrequently: true })
  if (!context) throw new Error('Your browser could not create an image canvas. Close another tab and try again.')
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(source, 0, 0, canvas.width, canvas.height)
  // Check the canvas is readable before replacing the user's current image.
  context.getImageData(0, 0, 1, 1)
  return { canvas, name, originalWidth: width, originalHeight: height,
    ...(ratio < 1 ? { note: `Optimised from ${width.toLocaleString()} × ${height.toLocaleString()} to ${canvas.width.toLocaleString()} × ${canvas.height.toLocaleString()} pixels for smooth viewing. Samples use the optimised image.` } : {}) }
}

async function nativeDecode(blob: Blob, name: string): Promise<LoadedImage> {
  const url = URL.createObjectURL(blob)
  const image = new Image()
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    image.src = url
    await Promise.race([
      image.decode(),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('Image decoding timed out.')), 30000) }),
    ])
    return rasterise(image, image.naturalWidth, image.naturalHeight, name)
  } finally {
    clearTimeout(timer)
    URL.revokeObjectURL(url)
    image.src = ''
  }
}

async function decodeTiff(buffer: ArrayBuffer, name: string): Promise<LoadedImage> {
  const worker = new Worker(new URL('./tiff.worker.ts', import.meta.url), { type: 'module' })
  try {
    return await new Promise<LoadedImage>((resolve, reject) => {
      const timeout = setTimeout(() => { worker.terminate(); reject(new Error('This TIFF took too long to open. Try exporting it as a PNG.')) }, 30000)
      worker.onerror = () => { clearTimeout(timeout); reject(new Error('This TIFF could not be read. Try exporting it as a PNG.')) }
      worker.onmessage = event => {
        clearTimeout(timeout)
        if (event.data.error) { reject(new Error(event.data.error)); return }
        try {
          const { width, height, orientation } = event.data
          const raw = makeCanvas(width, height)
          raw.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(event.data.pixels), width, height), 0, 0)
          const swapped = orientation >= 5 && orientation <= 8
          const oriented = makeCanvas(swapped ? height : width, swapped ? width : height)
          const context = oriented.getContext('2d')!
          const transforms: Record<number, number[]> = {
            2: [-1, 0, 0, 1, width, 0], 3: [-1, 0, 0, -1, width, height],
            4: [1, 0, 0, -1, 0, height], 5: [0, 1, 1, 0, 0, 0],
            6: [0, 1, -1, 0, height, 0], 7: [0, -1, -1, 0, height, width],
            8: [0, -1, 1, 0, 0, width],
          }
          const t = transforms[orientation]
          if (t) context.setTransform(t[0], t[1], t[2], t[3], t[4], t[5])
          context.drawImage(raw, 0, 0)
          const result = rasterise(oriented, oriented.width, oriented.height, name)
          raw.width = raw.height = oriented.width = oriented.height = 1
          result.note = [result.note, 'TIFF: first page shown. Embedded print profiles are not applied; export an sRGB PNG for colour-critical work.'].filter(Boolean).join(' ')
          resolve(result)
        } catch { reject(new Error('This TIFF could not be displayed. Try an sRGB PNG export.')) }
      }
      worker.postMessage(buffer, [buffer])
    })
  } finally { worker.terminate() }
}

export async function openImage(file: File, onProgress: (message: string) => void): Promise<LoadedImage> {
  if (!file.size) throw new Error('That file is empty. Please choose another image.')
  if (file.size > 100 * 1024 * 1024) throw new Error('That file is larger than 100 MB. Choose a smaller copy to keep Pixel responsive.')
  // Several camera RAW containers share TIFF's signature. They need a proper
  // photographic rendering pipeline, rather than a TIFF sensor-data preview.
  if (/\.(dng|cr2|cr3|nef|nrw|arw|srf|sr2|orf|raf|rw2|rwl|pef|ptx|raw|3fr|fff|iiq|x3f)$/i.test(file.name)) {
    throw new Error('RAW photos need to be developed first. Export an sRGB JPEG or PNG from Photos or your photo editor, then open that image in Pixel.')
  }
  const header = new Uint8Array(await file.slice(0, 32).arrayBuffer())
  const brand = new TextDecoder().decode(header.slice(8, 12))
  const isHeic = /^(heic|heix|hevc|hevx|mif1|msf1)$/.test(brand) || /\.hei[cf]$/i.test(file.name)
  const isTiff = (header[0] === 73 && header[1] === 73 && header[2] === 42)
    || (header[0] === 77 && header[1] === 77 && header[3] === 42) || /\.tiff?$/i.test(file.name)
  onProgress('Opening your image…')
  // Prefer the browser's colour-managed and orientation-aware decoder.
  try { return await nativeDecode(file, file.name || 'Pasted image') } catch { /* Try the local format decoder. */ }
  if (isHeic) {
    onProgress('Opening your HEIC photo…')
    try {
      const { heicTo } = await import('heic-to/next')
      const bitmap = await new Promise<ImageBitmap>((resolve, reject) => {
        let expired = false
        const timer = setTimeout(() => { expired = true; reject(new Error('HEIC decoding timed out.')) }, 45000)
        heicTo({ blob: file, type: 'bitmap' }).then(result => {
          clearTimeout(timer)
          if (expired) result.close()
          else resolve(result)
        }, reason => { clearTimeout(timer); reject(reason) })
      })
      try {
        const result = rasterise(bitmap, bitmap.width, bitmap.height, file.name)
        result.note = [result.note, 'HEIC converted locally to sRGB. HDR and wide-gamut colours may appear different.'].filter(Boolean).join(' ')
        return result
      } finally { bitmap.close() }
    } catch { throw new Error('This HEIC photo could not be decoded. Export it from Photos as a JPEG or PNG and open that copy.') }
  }
  if (isTiff) {
    onProgress('Opening your TIFF image…')
    return decodeTiff(await file.arrayBuffer(), file.name)
  }
  throw new Error('This file could not be opened. Use JPEG, PNG, WebP, AVIF, GIF, SVG, BMP, HEIC or TIFF. For RAW, PSD or other specialist formats, export a JPEG or PNG first.')
}

export async function openDemo(): Promise<LoadedImage> {
  const response = await fetch(`${import.meta.env.BASE_URL}sample.jpg`)
  if (!response.ok) throw new Error('The example image could not be loaded. Open one of your own images to begin.')
  return { ...await nativeDecode(await response.blob(), 'A moment in the Dolomites'), demo: true }
}
