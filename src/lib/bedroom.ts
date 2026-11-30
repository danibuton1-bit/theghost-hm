/** Shared world coordinates measured from the authored bedroom, in game pixels. */
export const NEON_ROOM = { x: 775.2, y: 58.55, w: 179.6, h: 305.45 };
export const NEON_MODEL = { scale: 1, x: 17.3, y: 1.283, z: 3.545 };
export const SHARED_DOOR = { x: 865, y: 364, v: false };
export const BED = { x: 865, y: 170, height: .55, headY: 104, footY: 235, width: 110, exit: { x: 865, y: 308 } };
export type Blanket = "open" | "partial" | "full";
export type BedroomState = { sleepers: string[]; blanket: Blanket; revision: number };
export type BedAction = "sleep" | "wake" | "partial" | "full" | "uncover";
export type BedOption = { action: BedAction; label: string };
export const newBedroom = (): BedroomState => ({ sleepers: [], blanket: "open", revision: 0 });
export const sleepSlot = (state: BedroomState, id: string) => state.sleepers.indexOf(id);
export function sleepSpot(state: BedroomState, id: string) {
  const slot = sleepSlot(state, id);
  return slot < 0 ? null : { x: BED.x + (state.sleepers.length === 2 ? (slot === 0 ? -14 : 14) : 0), y: BED.y };
}
export function bedOptions(state: BedroomState, id: string, actor: { x: number; y: number; status: string }): BedOption[] {
  if (actor.status !== "alive") return [];
  if (sleepSlot(state, id) >= 0) return [
    { action: "wake", label: "Bangun" },
    ...(state.blanket === "open" ? [{ action: "partial" as const, label: "Tutup Selimut" }] : []),
    ...(state.blanket === "partial" ? [{ action: "full" as const, label: "Tutup Selimut Full" }] : []),
    ...(state.blanket !== "open" ? [{ action: "uncover" as const, label: "Buka Selimut" }] : []),
  ];
  return state.sleepers.length < 2 && Math.hypot(actor.x - BED.x, actor.y - BED.y) <= 150 ? [{ action: "sleep", label: "Tidur di Kasur" }] : [];
}
/** Only the room coordinator applies actions, so simultaneous requests cannot exceed two slots. */
export function applyBedAction(state: BedroomState, id: string, actor: { x: number; y: number; status: string }, action: BedAction): boolean {
  if (!bedOptions(state, id, actor).some((o) => o.action === action)) return false;
  if (action === "sleep") { state.sleepers.push(id); state.blanket = "open"; }
  else if (action === "wake") { state.sleepers = state.sleepers.filter((p) => p !== id); if (!state.sleepers.length) state.blanket = "open"; }
  else state.blanket = action === "uncover" ? "open" : action;
  state.revision++;
  return true;
}
export function isBedroomState(value: unknown): value is BedroomState {
  if (!value || typeof value !== "object") return false;
  const s = value as Partial<BedroomState>;
  return Array.isArray(s.sleepers) && s.sleepers.length <= 2 && s.sleepers.every((p) => typeof p === "string") && new Set(s.sleepers).size === s.sleepers.length &&
    ["open", "partial", "full"].includes(s.blanket ?? "") && Number.isSafeInteger(s.revision) && (s.revision ?? -1) >= 0;
}