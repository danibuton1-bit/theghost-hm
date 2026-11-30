import { describe, expect, it } from "vitest";
import { applyBedAction, BED, bedOptions, isBedroomState, newBedroom, sleepSpot } from "./bedroom";

const actor = { ...BED, status: "alive" };
describe("Home Girl shared bed", () => {
  it("allows exactly two different players on the same bed, rejecting the third and duplicate requests", () => {
    const state = newBedroom();
    expect(applyBedAction(state, "a", actor, "sleep")).toBe(true);
    expect(applyBedAction(state, "b", actor, "sleep")).toBe(true);
    expect(applyBedAction(state, "c", actor, "sleep")).toBe(false);
    expect(applyBedAction(state, "a", actor, "sleep")).toBe(false);
    expect(state.sleepers).toEqual(["a", "b"]);
  });
  it("places two sleepers facing one another in distinct adjacent cuddle positions", () => {
    const state = newBedroom(); applyBedAction(state, "a", actor, "sleep"); applyBedAction(state, "b", actor, "sleep");
    expect(sleepSpot(state, "a")).toEqual({ x: 851, y: 170 });
    expect(sleepSpot(state, "b")).toEqual({ x: 879, y: 170 });
  });
  it("requires partial covering before full covering and lets either sleeper control the shared blanket", () => {
    const state = newBedroom(); applyBedAction(state, "a", actor, "sleep"); applyBedAction(state, "b", actor, "sleep");
    expect(applyBedAction(state, "a", actor, "full")).toBe(false);
    expect(applyBedAction(state, "a", actor, "partial")).toBe(true); expect(state.blanket).toBe("partial");
    expect(applyBedAction(state, "b", actor, "full")).toBe(true); expect(state.blanket).toBe("full");
    expect(applyBedAction(state, "c", actor, "uncover")).toBe(false);
  });
  it("allows waking under the full blanket and frees the bed for another player", () => {
    const state = newBedroom(); applyBedAction(state, "a", actor, "sleep"); applyBedAction(state, "b", actor, "sleep");
    applyBedAction(state, "a", actor, "partial"); applyBedAction(state, "b", actor, "full");
    expect(applyBedAction(state, "a", actor, "wake")).toBe(true);
    expect(applyBedAction(state, "c", actor, "sleep")).toBe(true); expect(state.sleepers).toEqual(["b", "c"]);
  });
  it("rejects distant or inactive players and malformed snapshots", () => {
    const state = newBedroom();
    expect(bedOptions(state, "a", { x: 0, y: 0, status: "alive" })).toEqual([]);
    expect(applyBedAction(state, "a", { ...actor, status: "caught" }, "sleep")).toBe(false);
    expect(isBedroomState({ sleepers: ["a", "b", "c"], blanket: "full", revision: 1 })).toBe(false);
    expect(isBedroomState({ sleepers: ["a", "a"], blanket: "full", revision: 1 })).toBe(false);
  });
});