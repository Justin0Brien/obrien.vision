import { searchRecipes } from './mixing'
import type { MixingRequest } from './mixing'

self.onmessage = (event: MessageEvent<{ id: number; request: MixingRequest }>) => {
  const { id, request } = event.data
  try { self.postMessage({ id, result: searchRecipes(request) }) }
  catch { self.postMessage({ id, error: 'The mixing guide could not be calculated. Try a smaller kit or another colour.' }) }
}
