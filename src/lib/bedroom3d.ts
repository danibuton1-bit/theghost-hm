import * as THREE from "three";
import { BED, SHARED_DOOR, type BedroomState } from "./bedroom";

/** Cut only the shared doorway from authored wall triangles, retaining interpolated UVs/normals. */
export function cutSharedDoor(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const left = (SHARED_DOOR.x - 55) / 50, right = (SHARED_DOOR.x + 55) / 50, z = SHARED_DOOR.y / 50;
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const source = o.geometry, pos = source.getAttribute("position");
    if (!pos) return;
    const index = source.index;
    const names = Object.keys(source.attributes);
    type Vertex = { p: THREE.Vector3; data: Record<string, number[]> };
    const output: Record<string, number[]> = Object.fromEntries(names.map((n) => [n, []]));
    let changed = false;
    const vertex = (i: number): Vertex => ({ p: new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld), data: Object.fromEntries(names.map((n) => {
      const a = source.getAttribute(n); return [n, Array.from({ length: a.itemSize }, (_, c) => a.getComponent(i, c))];
    })) });
    const split = (polygon: Vertex[], axis: "x" | "y" | "z", value: number, below: boolean) => {
      const result: Vertex[] = [];
      for (let i = 0; i < polygon.length; i++) {
        const a = polygon[i], b = polygon[(i + 1) % polygon.length]; if (!a || !b) continue;
        const insideA = below ? a.p[axis] <= value : a.p[axis] >= value, insideB = below ? b.p[axis] <= value : b.p[axis] >= value;
        if (insideA) result.push(a);
        if (insideA !== insideB) {
          const t = (value - a.p[axis]) / (b.p[axis] - a.p[axis]);
          result.push({ p: a.p.clone().lerp(b.p, t), data: Object.fromEntries(names.map((n) => [n, (a.data[n] ?? []).map((v, c) => v + ((b.data[n]?.[c] ?? v) - v) * t)])) });
        }
      }
      return result;
    };
    const emit = (polygon: Vertex[]) => {
      for (let i = 1; i + 1 < polygon.length; i++) for (const v of [polygon[0], polygon[i], polygon[i + 1]]) if (v) for (const n of names) output[n]?.push(...(v.data[n] ?? []));
    };
    for (let i = 0; i < (index?.count ?? pos.count); i += 3) {
      const triangle = [0, 1, 2].map((k) => vertex(index?.getX(i + k) ?? i + k));
      if (triangle.every((v) => v.p.z < z - .3) || triangle.every((v) => v.p.z > z + .3) || triangle.every((v) => v.p.y < .02) || triangle.every((v) => v.p.y > 2.5)) { emit(triangle); continue; }
      let remaining = triangle;
      for (const [axis, edge, below] of [["x", left, true], ["x", right, false], ["y", .02, true], ["y", 2.5, false], ["z", z - .3, true], ["z", z + .3, false]] as const) {
        emit(split(remaining, axis, edge, below)); remaining = split(remaining, axis, edge, !below);
      }
      if (remaining.length) changed = true;
    }
    if (!changed) return;
    const geometry = new THREE.BufferGeometry();
    for (const n of names) geometry.setAttribute(n, new THREE.Float32BufferAttribute(output[n] ?? [], source.getAttribute(n).itemSize));
    geometry.computeBoundingBox(); geometry.computeBoundingSphere(); o.geometry = geometry;
  });
}

export function buildBedBlanket(scene: THREE.Scene, bed: THREE.Object3D) {
  const original = bed instanceof THREE.Mesh ? (Array.isArray(bed.material) ? bed.material[0] : bed.material) : undefined;
  const material = original?.clone() ?? new THREE.MeshStandardMaterial();
  material.side = THREE.DoubleSide;
  const geometry = new THREE.PlaneGeometry(BED.width / 50, (235 - BED.headY) / 50, 36, 48);
  geometry.setAttribute("uv1", geometry.getAttribute("uv").clone());
  const blanket = new THREE.Mesh(geometry, material); blanket.visible = false;
  scene.add(blanket);
  let cover = 0, previous: BedroomState["blanket"] = "open", pulling = 0;
  return {
    update(state: BedroomState, dt: number, t: number) {
      if (previous !== state.blanket) { previous = state.blanket; pulling = 1.1; }
      pulling = Math.max(0, pulling - dt);
      const target = state.blanket === "full" ? 1 : state.blanket === "partial" ? .62 : 0;
      cover += (target - cover) * Math.min(1, dt * 5);
      blanket.visible = state.sleepers.length > 0 && cover > .015;
      const positions = geometry.getAttribute("position");
      const length = (235 - BED.headY) / 50 * cover;
      for (let i = 0; i < positions.count; i++) {
        const col = i % 37, row = Math.floor(i / 37), x = (col / 36 - .5) * BED.width / 50;
        const z = 235 / 50 - (1 - row / 48) * length;
        let mound = 0;
        for (let slot = 0; slot < state.sleepers.length; slot++) {
          const sx = state.sleepers.length === 2 ? (slot === 0 ? -.28 : .28) : 0;
          const torso = .42 * Math.exp(-(((x - sx) / .32) ** 2) - ((z - 3.45) / .7) ** 4);
          const head = .52 * Math.exp(-(((x - sx) / .32) ** 2) - ((z - 2.86) / .32) ** 2);
          const legs = .37 * Math.exp(-(((x - sx) / .32) ** 2) - ((z - 4.1) / .55) ** 4);
          mound = Math.max(mound, torso, head, legs);
        }
        const folds = .018 * Math.sin(col * .8 + row * .5) + .006 * Math.sin(t * 1.4);
        positions.setXYZ(i, BED.x / 50 + x, BED.height + .05 + mound + folds, z);
      }
      positions.needsUpdate = true; geometry.computeVertexNormals();
      return pulling;
    },
    dispose() { geometry.dispose(); material.dispose(); scene.remove(blanket); },
  };
}