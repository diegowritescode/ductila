/*
 * Where the maquette's labels go so that none covers another. Each label stands centred over its anchor, with
 * its bottom edge on it. The labels lower on the screen, in front, keep their place; one behind that would cover
 * a label already placed moves up until it is clear. Plain numbers, so it can be tested without a browser.
 */

export interface LabelBox {
  /** The anchor on the screen: the label's bottom centre, in pixels. */
  x: number;
  y: number;
  /** The label's size, in pixels. */
  w: number;
  h: number;
}

/** Space left between two labels moved apart, in pixels. */
export const LABEL_GAP = 2;

/** The bottom edge of each label, in the order given: its anchor's `y`, or higher when it had to move. */
export function declutter(labels: readonly LabelBox[]): number[] {
  const out = labels.map((l) => l.y);
  const placed: { left: number; right: number; top: number; bottom: number }[] = [];
  // Front to back; at the same height, left to right, so the result does not depend on the order given.
  const order = labels.map((_, i) => i).sort((a, b) => labels[b]!.y - labels[a]!.y || labels[a]!.x - labels[b]!.x || a - b);
  for (const i of order) {
    const l = labels[i]!;
    if (l.w <= 0 || l.h <= 0) continue;
    const left = l.x - l.w / 2, right = l.x + l.w / 2;
    let y = l.y;
    // Each move puts the label above one already placed, so `y` only goes up and the loop ends.
    for (let moved = true; moved; ) {
      moved = false;
      for (const p of placed) {
        if (left < p.right && right > p.left && y - l.h < p.bottom && y > p.top) {
          y = p.top - LABEL_GAP;
          moved = true;
        }
      }
    }
    placed.push({ left, right, top: y - l.h, bottom: y });
    out[i] = y;
  }
  return out;
}
