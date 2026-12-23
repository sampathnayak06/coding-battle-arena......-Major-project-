# 3D Character GLB/GLTF Asset Directory

Place rigged `.glb` (recommended) or `.gltf` character models in this directory to override the built-in articulated Three.js 3D rigs automatically.

## Required Asset Filenames

| Character | Expected File Path | Theme / Palette |
| --- | --- | --- |
| Cyber Ninja | `/models/characters/cyber-ninja.glb` | Black & red futuristic ninja |
| Tech Soldier | `/models/characters/tech-soldier.glb` | Black & blue futuristic armour |
| Hacker Girl | `/models/characters/hacker-girl.glb` | Purple cyberpunk netrunner |
| Samurai | `/models/characters/samurai.glb` | Red & black futuristic samurai |
| AI Warrior | `/models/characters/ai-warrior.glb` | White & cyan robotic armour |
| Dragon Knight | `/models/characters/dragon-knight.glb` | Blue & gold knight armour with cape |

## Model & Rig Specification

- **Format**: Binary glTF 2.0 (`.glb`), Draco or Meshopt optional (prefer uncompressed / standard glTF for zero extra decoder deps).
- **Scale & Origin**: Target height ~`1.85` meters, feet resting at `y = 0`, facing **`+Z`**.
- **Triangle Budget**: Recommended `8k–25k` tris per character for smooth PC & mobile FPS.
- **Materials**: PBR (`MeshStandardMaterial` / metallic-roughness) with max `1024x1024` textures (512px ideal for mobile).
- **Required Animation Clips** (matched case-insensitively by substring):
  - `Idle` (looping)
  - `Run` (looping)
  - `Attack` (one-shot, auto-returns to `Idle`)
  - `Hit` (one-shot, auto-returns to `Idle`)
  - `Victory` (looping or clamp-when-finished)
  - `Defeat` (clamp-when-finished)

## Activating an External GLB Model

1. Copy the rigged `.glb` file into this folder with the exact filename above.
2. Flip that character's entry from `false` to `true` in `manifest.json`:
   ```json
   { "cyber-ninja": true }
   ```
3. Reload the app. `Character3DViewer` will automatically load the GLB via Three.js `GLTFLoader` + `AnimationMixer` with smooth cross-faded transitions — zero code changes required!
