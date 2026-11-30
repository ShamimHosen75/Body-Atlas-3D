/**
 * Byte-budgeted LRU cache for downloaded model files. Only raw bytes are cached (not GPU
 * resources), so switching back to a recent specimen skips the download while GPU memory is
 * still released on every switch.
 */
export class ByteLruCache {
  private map = new Map<string, ArrayBuffer>();
  private bytes = 0;

  constructor(private budget: number) {}

  get(key: string): ArrayBuffer | undefined {
    const hit = this.map.get(key);
    if (!hit) return undefined;
    this.map.delete(key);
    this.map.set(key, hit);
    return hit;
  }

  set(key: string, value: ArrayBuffer) {
    if (value.byteLength > this.budget) return;
    const old = this.map.get(key);
    if (old) {
      this.bytes -= old.byteLength;
      this.map.delete(key);
    }
    this.map.set(key, value);
    this.bytes += value.byteLength;
    for (const [k, v] of this.map) {
      if (this.bytes <= this.budget) break;
      this.map.delete(k);
      this.bytes -= v.byteLength;
    }
  }

  get size() {
    return this.bytes;
  }

  keys() {
    return [...this.map.keys()];
  }
}
