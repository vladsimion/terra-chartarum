/**
 * Label packing for AdaptiveTimeline's wide layout.
 *
 * Each label sits in a lane above or below the axis, joined to its dot by a
 * stem. A packing is clean when no two labels overlap and no stem runs through
 * a label on its way out. The second rule is why a label may also hang to one
 * side of its stem, like a flag: three close events cannot all straddle their
 * stems without one stem crossing another event's text.
 *
 * Worked out once, at build time, for the narrowest band the wide layout can
 * have. Dots move apart as the band grows and labels do not, so a packing that
 * is clean at that width is clean at every wider one.
 */
export interface LabelBox {
  /** Position of the dot along the band, 0 to 1. */
  p: number;
  /** Estimated label width, px. */
  width: number;
}

export interface Placement {
  side: 'above' | 'below';
  lane: number;
  /** Share of the label's width that lies left of its stem, 0 to 1. */
  anchor: number;
}

export const BAND_PX = 720;
const GAP_PX = 10;
/** Clear space between a stem and the text it passes. */
const STEM_GAP_PX = 4;
const MAX_LANES = 6;
/** Search steps per lane count; a timeline that needs more gets another lane. */
const MAX_STEPS = 20000;

interface Placed extends Placement {
  x: number;
  left: number;
  right: number;
}

function place(box: LabelBox, side: Placement['side'], lane: number, anchor: number): Placed {
  const x = box.p * BAND_PX;
  const left = x - anchor * box.width;
  return { side, lane, anchor, x, left, right: left + box.width };
}

function clash(a: Placed, b: Placed): boolean {
  if (a.side !== b.side) return false;
  if (a.lane === b.lane) return a.left < b.right + GAP_PX && b.left < a.right + GAP_PX;
  const [inner, outer] = a.lane < b.lane ? [a, b] : [b, a];
  return outer.x > inner.left - STEM_GAP_PX && outer.x < inner.right + STEM_GAP_PX;
}

/** Anchors that keep the label inside the band: the default, then either flag. */
function anchors({ p, width }: LabelBox): number[] {
  const x = p * BAND_PX;
  return [p, 0, 1].filter(
    (a, i, all) =>
      all.indexOf(a) === i && x - a * width >= -0.01 && x + (1 - a) * width <= BAND_PX + 0.01,
  );
}

function search(boxes: LabelBox[], lanes: number): Placed[] | null {
  let steps = 0;
  const placed: Placed[] = [];
  const visit = (i: number): boolean => {
    if (i === boxes.length) return true;
    for (let lane = 0; lane < lanes; lane += 1) {
      for (const side of ['above', 'below'] as const) {
        for (const anchor of anchors(boxes[i]!)) {
          if (++steps > MAX_STEPS) return false;
          const next = place(boxes[i]!, side, lane, anchor);
          if (placed.some((other) => clash(next, other))) continue;
          placed.push(next);
          if (visit(i + 1)) return true;
          placed.pop();
        }
      }
    }
    return false;
  };
  return visit(0) ? placed : null;
}

/** A clean packing in the fewest lanes, for boxes in date order. */
export function packLabels(boxes: LabelBox[]): Placement[] {
  const sized = boxes.map((box) => ({ ...box, width: Math.min(box.width, BAND_PX) }));
  for (let lanes = 1; lanes <= MAX_LANES; lanes += 1) {
    const found = search(sized, lanes);
    if (found) return found.map(({ side, lane, anchor }) => ({ side, lane, anchor }));
  }
  throw new Error(
    `AdaptiveTimeline: no room for ${boxes.length} labels without one covering another; shorten a label or drop an event`,
  );
}
