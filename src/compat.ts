// Compatibility layer for Node.js 0.8+
import type Stream from 'stream';

// Yield to I/O: setImmediate (Node 0.10+) or setTimeout fallback (Node 0.8)
export const defer: (fn: () => void) => void = typeof setImmediate === 'function' ? setImmediate : (fn) => setTimeout(fn, 0);

export type DestroyableReadable = Stream.Readable & { destroyed?: boolean; destroy?: () => DestroyableReadable };

// Node 4-7 streams have no destroy(): add one that stops reading and unpipes, so destroying an entry stream (or pump's teardown) stops the reads
export function addDestroy(stream: Stream.Readable): void {
  const s = stream as DestroyableReadable;
  if (typeof s.destroy !== 'function') {
    s.destroy = function () {
      if (this.destroyed) return this;
      this.destroyed = true;
      this.unpipe();
      this.emit('close');
      return this;
    };
  }
}
