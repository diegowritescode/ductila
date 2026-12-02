/* Binary min-heap of events ordered by (time, sequence). The sequence makes ties deterministic. */

export interface Event<T> {
  t: number;
  seq: number;
  type: number;
  a: T | null;
  /** Extra integer payload: attempt number for retries, source index for arrivals. */
  n: number;
  /** Extra payload: edge index for retries. */
  e: number;
}

function before<T>(x: Event<T>, y: Event<T>): boolean {
  return x.t < y.t || (x.t === y.t && x.seq < y.seq);
}

export class EventHeap<T> {
  private items: Event<T>[] = [];

  get size(): number {
    return this.items.length;
  }

  push(ev: Event<T>): void {
    const a = this.items;
    let i = a.length;
    a.push(ev);
    while (i > 0) {
      const p = (i - 1) >> 1;
      const parent = a[p]!;
      if (before(parent, ev)) break;
      a[i] = parent;
      i = p;
    }
    a[i] = ev;
  }

  pop(): Event<T> {
    const a = this.items;
    const top = a[0]!;
    const last = a.pop()!;
    const n = a.length;
    if (n > 0) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= n) break;
        if (c + 1 < n && before(a[c + 1]!, a[c]!)) c++;
        const child = a[c]!;
        if (before(last, child)) break;
        a[i] = child;
        i = c;
      }
      a[i] = last;
    }
    return top;
  }
}
