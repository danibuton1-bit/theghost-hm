import { afterEach, describe, expect, it } from "vitest";
import { applyMap, circleHitsRect, DOORS, HG_SPAWNS, HUNTER_SPAWNS, liftArrive, liftAt, liftExit, MAPS, move, nearestDoor, playerSpawn, PLAYER_R, ROOMS, setDoorOpen, WALLS } from "./game";
import { BED, NEON_ROOM, SHARED_DOOR } from "./bedroom";

afterEach(() => applyMap("rumah"));
describe("maps", () => {
  it("offers exactly 4 maps", () => { expect(MAPS.map((m) => m.id)).toEqual(["rumah", "rumahsakit", "kuburan", "hotel", "homegirl"]); });
  it("hotel floors are separated: walking through the old doorway is blocked", () => {
    applyMap("hotel");
    expect(move(750, 470, 0, 60).y).toBeLessThan(500);
    applyMap("rumah");
    setDoorOpen(nearestDoor(750, 500), true);
    expect(move(750, 470, 0, 60).y).toBeGreaterThan(500);
  });
  it("hotel lift 2 sits exactly 500px (one floor) below lift 1, so the cabin rides one shaft", () => {
    applyMap("hotel"); expect(liftAt(750, 410)?.floor).toBe(1); expect(liftAt(750, 910)?.floor).toBe(2);
    expect(liftExit({ x: 750, y: 910 })).toEqual({ x: 750, y: 860 });
    expect(ROOMS[0]!.name).toContain("Lt.1");
    applyMap("rumah"); expect(liftAt(750, 410)).toBeNull();
  });
});
describe("doors", () => {
  it("start closed and block walking until clicked open", () => {
    applyMap("rumah");
    const i = nearestDoor(500, 250); expect(i).toBeGreaterThanOrEqual(0); expect(DOORS[i]!.v).toBe(true);
    expect(move(470, 250, 60, 0).x).toBeLessThan(500);
    setDoorOpen(i, true);
    expect(move(470, 250, 60, 0).x).toBeGreaterThan(500);
  });
  it("close again after a map reset", () => {
    applyMap("rumah"); const i = nearestDoor(500, 250); setDoorOpen(i, true);
    applyMap("rumah"); expect(move(470, 250, 60, 0).x).toBeLessThan(500);
  });
});
describe("hotel lift with several players", () => {
  it("the whole cabin floor counts, so a friend standing in the corner is in the lift too", () => {
    applyMap("hotel");
    expect(liftAt(750 + 40, 410 + 38)?.floor).toBe(1);
    expect(liftAt(750 - 40, 910 - 38)?.floor).toBe(2);
    expect(liftAt(750, 410 + 70)).toBeNull();
  });
  it("riders keep their own spot in the cabin when they arrive on the other floor", () => {
    expect(liftArrive({ x: 750, y: 410 }, { x: 750, y: 910 }, 730, 420)).toEqual({ x: 730, y: 920 });
    expect(liftArrive({ x: 750, y: 410 }, { x: 750, y: 910 }, 770, 400)).toEqual({ x: 770, y: 900 });
  });
});

describe("Home Girl kitchen", () => {
  it("starts every player on the bedroom's central clear floor looking at the bed", () => {
    applyMap("homegirl");
    expect(HUNTER_SPAWNS).toEqual(HG_SPAWNS.slice(0, HUNTER_SPAWNS.length));
    expect(playerSpawn("homegirl", false, 0)).toMatchObject({ x: 840, y: 305, pitch: -0.15 });
    for (let slot = 0; slot < 4; slot++) {
      const s = playerSpawn("homegirl", false, slot);
      expect(WALLS.some((w) => circleHitsRect(s.x, s.y, PLAYER_R + 4, w))).toBe(false);
      expect(s.x > NEON_ROOM.x && s.x < NEON_ROOM.x + NEON_ROOM.w && s.y > NEON_ROOM.y && s.y < NEON_ROOM.y + NEON_ROOM.h).toBe(true);
      const distance = Math.hypot(s.x - BED.x, s.y - BED.y);
      expect(s.x - Math.sin(s.yaw) * distance).toBeCloseTo(BED.x);
      expect(s.y - Math.cos(s.yaw) * distance).toBeCloseTo(BED.y);
    }
    expect(playerSpawn("homegirl", true, -1)).toEqual(playerSpawn("homegirl", false, 0));
  });
  it("leaves the original maps' spawn and camera unchanged", () => {
    applyMap("homegirl"); applyMap("rumah");
    expect(playerSpawn("rumah", false, 0)).toEqual({ x: 250, y: 260, yaw: Math.PI, pitch: 0 });
    expect(playerSpawn("rumah", true, 0)).toEqual({ x: 1250, y: 780, yaw: 0, pitch: 0 });
  });
  it("keeps keys and exit in the kitchen and spawns in the bedroom on free floor", async () => {
    const g = await import("./game");
    applyMap("homegirl");
    const r = g.HG_ROOM;
    for (const p of [...g.KEYS, g.EXIT]) {
      expect(p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h).toBe(true);
      expect(move(p.x, p.y, 0, 0)).toEqual({ x: p.x, y: p.y });
    }
    expect(DOORS).toHaveLength(1);
    expect(g.hasFlashlight("homegirl")).toBe(false);
  });
  it("uses only one shared door that blocks when closed and connects both original rooms when open", () => {
    applyMap("homegirl");
    expect(DOORS).toEqual([SHARED_DOOR]);
    expect(move(865, 330, 0, 75).y).toBeLessThan(364);
    setDoorOpen(0, true);
    expect(move(865, 330, 0, 75).y).toBeCloseTo(405);
    expect(move(865, 405, 0, -75).y).toBeCloseTo(330);
  });
  it("restores the original key spots when switching back", async () => {
    const g = await import("./game");
    applyMap("homegirl"); applyMap("rumah");
    expect(g.KEYS[0]).toMatchObject({ x: 380, y: 400 }); expect(g.EXIT.r).toBe(50);
  });
});
