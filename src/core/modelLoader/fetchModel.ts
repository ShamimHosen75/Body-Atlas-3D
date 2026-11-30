import { ByteLruCache } from './cache';

export const modelCache = new ByteLruCache(48 * 1024 * 1024);

export class ModelUnavailableError extends Error {
  constructor(public url: string, public status?: number) {
    super(status ? `The model file could not be found (${status}).` : 'The model file could not be downloaded.');
  }
}

const BASE = import.meta.env.BASE_URL;
export const resolveAsset = (path: string) => `${BASE}${path.replace(/^\.?\//, '')}`;

/**
 * Downloads a model with real byte progress, honouring an AbortSignal, and caches the bytes.
 */
export async function fetchModel(path: string, signal: AbortSignal, onProgress?: (loaded: number, total: number) => void): Promise<ArrayBuffer> {
  const url = resolveAsset(path);
  const cached = modelCache.get(url);
  if (cached) {
    onProgress?.(cached.byteLength, cached.byteLength);
    return cached;
  }
  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new ModelUnavailableError(url);
  }
  if (!response.ok) throw new ModelUnavailableError(url, response.status);
  const type = response.headers.get('content-type') ?? '';
  // SPA hosts answer unknown paths with index.html; treat that as missing, not as a model.
  if (type.includes('text/html')) throw new ModelUnavailableError(url, 404);
  const total = Number(response.headers.get('content-length')) || 0;
  if (!response.body) {
    const buf = await response.arrayBuffer();
    onProgress?.(buf.byteLength, buf.byteLength);
    modelCache.set(url, buf);
    return buf;
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.byteLength;
    onProgress?.(loaded, Math.max(total, loaded));
  }
  const out = new Uint8Array(loaded);
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.byteLength;
  }
  modelCache.set(url, out.buffer);
  return out.buffer;
}
