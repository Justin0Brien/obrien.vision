import * as UTIF from 'utif2'

self.onmessage = (event: MessageEvent<ArrayBuffer>) => {
  try {
    const buffer = event.data
    const ifd = UTIF.decode(buffer)[0]
    if (!ifd) throw new Error('This TIFF contains no readable image.')
    const width = ifd.t256?.[0] ?? 0, height = ifd.t257?.[0] ?? 0
    if (!width || !height || width * height > 40_000_000 || Math.max(width, height) > 20000) {
      throw new Error('This TIFF is too large. Export a smaller image, up to 40 megapixels, and try again.')
    }
    UTIF.decodeImage(buffer, ifd)
    const pixels = UTIF.toRGBA8(ifd)
    self.postMessage({ pixels, width: ifd.width, height: ifd.height, orientation: ifd.t274?.[0] ?? 1 }, { transfer: [pixels.buffer] })
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : 'This TIFF could not be decoded.' })
  }
}
