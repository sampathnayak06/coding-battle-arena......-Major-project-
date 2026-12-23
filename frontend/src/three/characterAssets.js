import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";

export const CHARACTER_ANIMATIONS = ["idle", "run", "attack", "hit", "victory", "defeat"];

export const EXPECTED_GLB_ASSETS = [
  { id: "cyber-ninja", name: "Cyber Ninja", path: "/models/characters/cyber-ninja.glb" },
  { id: "tech-soldier", name: "Tech Soldier", path: "/models/characters/tech-soldier.glb" },
  { id: "hacker-girl", name: "Hacker Girl", path: "/models/characters/hacker-girl.glb" },
  { id: "samurai", name: "Samurai", path: "/models/characters/samurai.glb" },
  { id: "ai-warrior", name: "AI Warrior", path: "/models/characters/ai-warrior.glb" },
  { id: "dragon-knight", name: "Dragon Knight", path: "/models/characters/dragon-knight.glb" }
];

let manifestPromise = null;
const gltfCache = new Map();
const loader = new GLTFLoader();

export function detectLowPowerDevice() {
  if (typeof window === "undefined") return false;
  const ua = navigator.userAgent || "";
  const isMobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  const narrow = window.innerWidth <= 768;
  const lowCores = typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 4;
  const lowMem = typeof navigator.deviceMemory === "number" && navigator.deviceMemory <= 4;
  return isMobileUa || narrow || lowCores || lowMem;
}

/**
 * Fetches manifest.json once to know which optional external .glb files are actually present,
 * avoiding 404 console errors when a project has not yet supplied external Blender/Mixamo assets.
 */
export function fetchGlbManifest() {
  if (!manifestPromise) {
    manifestPromise = fetch("/models/characters/manifest.json", { cache: "no-cache" })
      .then((res) => (res.ok ? res.json() : {}))
      .catch(() => ({}));
  }
  return manifestPromise;
}

export async function isExternalGlbAvailable(characterId) {
  const manifest = await fetchGlbManifest();
  return Boolean(manifest && manifest[characterId] === true);
}

/**
 * Loads and caches a rigged GLB/GLTF model using Three.js GLTFLoader.
 * Returns a fresh cloned scene (via SkeletonUtils.clone for SkinnedMesh safety) + animation clips.
 */
export async function loadCharacterGlb(characterId, modelPath) {
  const available = await isExternalGlbAvailable(characterId);
  if (!available) return null;

  let basePromise = gltfCache.get(characterId);
  if (!basePromise) {
    basePromise = new Promise((resolve, reject) => {
      loader.load(
        modelPath,
        (gltf) => resolve(gltf),
        undefined,
        (err) => reject(err)
      );
    }).catch((err) => {
      gltfCache.delete(characterId);
      throw err;
    });
    gltfCache.set(characterId, basePromise);
  }

  const gltf = await basePromise;
  const clonedScene = SkeletonUtils.clone(gltf.scene);
  return {
    scene: clonedScene,
    animations: gltf.animations || []
  };
}

/**
 * Matches an AnimationClip to one of our 6 canonical state names case-insensitively.
 */
export function findAnimationClip(clips, animName) {
  if (!Array.isArray(clips) || clips.length === 0) return null;
  const target = String(animName || "idle").toLowerCase();
  const exact = clips.find((c) => c.name.toLowerCase() === target);
  if (exact) return exact;
  const synonyms = {
    idle: ["idle", "stand", "breath"],
    run: ["run", "sprint", "walk", "jog"],
    attack: ["attack", "slash", "strike", "punch", "swing", "fight"],
    hit: ["hit", "damage", "hurt", "recoil", "impact"],
    victory: ["victory", "win", "celebrate", "cheer", "dance"],
    defeat: ["defeat", "death", "die", "lose", "kneel", "knock"]
  };
  const candidates = synonyms[target] || [target];
  return clips.find((c) => {
    const n = c.name.toLowerCase();
    return candidates.some((kw) => n.includes(kw));
  }) || null;
}

export function disposeObject3D(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.geometry && typeof obj.geometry.dispose === "function") {
      obj.geometry.dispose();
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (!m) return;
        for (const key of ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap"]) {
          if (m[key] && typeof m[key].dispose === "function") m[key].dispose();
        }
        if (typeof m.dispose === "function") m.dispose();
      });
    }
  });
}
