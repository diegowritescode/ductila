import { describe, expect, it } from "vitest";
import { LABEL_GAP, declutter } from "../lib/declutter.ts";

describe("the maquette's labels", () => {
  it("stay on their anchors when none covers another", () => {
    expect(declutter([{ x: 100, y: 200, w: 80, h: 20 }, { x: 300, y: 200, w: 80, h: 20 }, { x: 100, y: 150, w: 80, h: 20 }])).toEqual([200, 200, 150]);
  });

  it("move the one behind up when two overlap; the one in front keeps its place", () => {
    // The router in front, a dyno behind it and to the right, as in Heroku's maquette.
    const router = { x: 100, y: 210, w: 120, h: 20 }, dyno = { x: 150, y: 200, w: 100, h: 20 };
    expect(declutter([dyno, router])).toEqual([210 - 20 - LABEL_GAP, 210]);
    expect(declutter([router, dyno])).toEqual([210, 210 - 20 - LABEL_GAP]);
  });

  it("move a label past every one it would cover on the way up", () => {
    const labels = [{ x: 0, y: 100, w: 50, h: 20 }, { x: 0, y: 80, w: 50, h: 20 }, { x: 0, y: 95, w: 50, h: 20 }];
    const [a, b, c] = declutter(labels);
    expect(a).toBe(100);
    // The middle one moves above the front one, then the back one above both.
    expect(c).toBe(100 - 20 - LABEL_GAP);
    expect(b).toBe(c! - 20 - LABEL_GAP);
  });

  it("leave a label with no size where it is, and do not move others for it", () => {
    expect(declutter([{ x: 0, y: 100, w: 0, h: 0 }, { x: 0, y: 100, w: 50, h: 20 }])).toEqual([100, 100]);
  });
});
