import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import bedroomAsset from "@/assets/models/neon-bedroom.glb.asset.json";

let pending: Promise<{ kitchen: GLTF; bedroom: GLTF }> | null = null;
async function cachedFile(url: string): Promise<ArrayBuffer> {
  const cache = typeof caches === "undefined" ? null : await caches.open("hm-homegirl-models-v1").catch(() => null);
  const existing = await cache?.match(url);
  if (existing) return existing.arrayBuffer();
  const response = await fetch(url, { signal: AbortSignal.timeout(45000) });
  if (!response.ok) throw new Error("Ruangan gagal diunduh");
  await cache?.put(url, response.clone()).catch(() => undefined);
  return response.arrayBuffer();
}
/** Fetch, decode and cache both real rooms, shared by lobby and match. Failures are retryable. */
export function preloadHomeGirl() {
  pending ??= (async () => {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const urls = [`${import.meta.env.BASE_URL}models/pink-kitchen.glb`, bedroomAsset.url];
    const models = await Promise.all(urls.map(async (url) => loader.parseAsync(await cachedFile(url), "")));
    const [kitchen, bedroom] = models;
    if (!kitchen || !bedroom) throw new Error("Ruangan belum lengkap");
    return { kitchen, bedroom };
  })().catch((error: unknown) => { pending = null; throw error; });
  return pending;
}