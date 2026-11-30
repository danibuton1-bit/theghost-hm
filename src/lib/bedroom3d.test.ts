import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { cutSharedDoor } from "./bedroom3d";
import { SHARED_DOOR } from "./bedroom";

describe("shared authored doorway", () => {
  it("opens only one doorway and leaves the original wall and floor outside it", () => {
    const root = new THREE.Group();
    const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(8, 3), material);
    wall.position.set(SHARED_DOOR.x / 50, 1.5, SHARED_DOOR.y / 50);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), material);
    floor.rotation.x = -Math.PI / 2; floor.position.set(SHARED_DOOR.x / 50, 0, SHARED_DOOR.y / 50);
    root.add(wall, floor); const originalFloor = floor.geometry;
    cutSharedDoor(root); root.updateMatrixWorld(true);
    const ray = new THREE.Raycaster();
    ray.set(new THREE.Vector3(SHARED_DOOR.x / 50, 1, SHARED_DOOR.y / 50 - 1), new THREE.Vector3(0, 0, 1));
    expect(ray.intersectObject(wall)).toHaveLength(0);
    ray.set(new THREE.Vector3(SHARED_DOOR.x / 50 + 2, 1, SHARED_DOOR.y / 50 - 1), new THREE.Vector3(0, 0, 1));
    expect(ray.intersectObject(wall).length).toBeGreaterThan(0);
    expect(floor.geometry).toBe(originalFloor);
  });
});