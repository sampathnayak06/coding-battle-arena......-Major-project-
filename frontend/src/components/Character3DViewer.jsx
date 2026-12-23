import { Component, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { getHeroById } from "../data/animeData.js";
import {
  detectLowPowerDevice,
  loadCharacterGlb,
  findAnimationClip,
  disposeObject3D
} from "../three/characterAssets.js";
import { buildProceduralCharacter, buildArenaPedestal } from "../three/proceduralCharacters.js";

class ViewerErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="char3d-fallback">
          <span className="char3d-fallback-emoji">{this.props.fallbackEmoji || "⚔️"}</span>
          <span>3D preview unavailable on this device</span>
        </div>
      );
    }
    return this.props.children;
  }
}

function Character3DViewerInner({
  characterId = "cyber-ninja",
  animation = "idle",
  height = 360,
  interactive = true,
  autoRotate = false,
  showPedestal = true,
  showBadge = true,
  cameraDistance = 4.15,
  className = ""
}) {
  const containerRef = useRef(null);
  const animRef = useRef(animation);
  const [loading, setLoading] = useState(true);
  const [sourceType, setSourceType] = useState("rig"); // "glb" | "rig"
  const [webglError, setWebglError] = useState("");
  const controllerRef = useRef(null);

  const hero = getHeroById(characterId);

  // Sync animation state changes smoothly without recreating the WebGL scene
  useEffect(() => {
    animRef.current = animation;
    if (controllerRef.current) {
      controllerRef.current.setAnimation(animation);
    }
  }, [animation]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = null;
    let isVisible = true;
    let isTabVisible = !document.hidden;
    const isLowPower = detectLowPowerDevice();

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isLowPower,
        alpha: true,
        powerPreference: isLowPower ? "low-power" : "high-performance"
      });
    } catch (err) {
      setWebglError("WebGL is unavailable in this browser.");
      setLoading(false);
      return;
    }

    const width = container.clientWidth || 320;
    const h = container.clientHeight || height;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isLowPower ? 1.25 : 1.75));
    renderer.setSize(width, h);
    renderer.shadowMap.enabled = !isLowPower;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const handleContextLost = (e) => {
      e.preventDefault();
      if (rafId) cancelAnimationFrame(rafId);
      setWebglError("3D context lost — reload to restore.");
    };
    renderer.domElement.addEventListener("webglcontextlost", handleContextLost);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / h, 0.1, 40);
    camera.position.set(0, 1.32, cameraDistance);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.enableZoom = interactive;
    controls.enableRotate = interactive;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 1.4;
    controls.minDistance = 2.1;
    controls.maxDistance = 5.4;
    controls.minPolarAngle = Math.PI * 0.22;
    controls.maxPolarAngle = Math.PI * 0.54;
    controls.target.set(0, 1.0, 0);
    controls.update();

    // Futuristic 3-point esports studio lighting
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(2.5, 4.5, 3.2);
    keyLight.castShadow = !isLowPower;
    if (!isLowPower) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 14;
      keyLight.shadow.camera.left = -2;
      keyLight.shadow.camera.right = 2;
      keyLight.shadow.camera.top = 3;
      keyLight.shadow.camera.bottom = -1;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(new THREE.Color(hero.color), 1.9);
    rimLight.position.set(-2.6, 2.4, -2.5);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(new THREE.Color(hero.glow), 1.6, 8);
    fillLight.position.set(1.8, 1.3, 1.8);
    scene.add(fillLight);

    const pedestal = showPedestal ? buildArenaPedestal(hero.color, 0.86, isLowPower) : null;
    if (pedestal) scene.add(pedestal.group);

    let activeModelRoot = null;
    let gltfMixer = null;
    let gltfActions = {};
    let currentGlbAction = null;
    let proceduralRig = null;

    setLoading(true);
    setWebglError("");

    async function mountCharacter() {
      // 1. Attempt to load real rigged GLB/GLTF model if available in manifest.json
      try {
        const gltf = await loadCharacterGlb(hero.id, hero.modelPath);
        if (disposed) {
          if (gltf) disposeObject3D(gltf.scene);
          return;
        }
        if (gltf) {
          const model = gltf.scene;
          const box = new THREE.Box3().setFromObject(model);
          const size = new THREE.Vector3();
          box.getSize(size);
          const targetHeight = 1.82;
          const scale = size.y > 0.01 ? targetHeight / size.y : 1;
          model.scale.setScalar(scale);
          const scaledBox = new THREE.Box3().setFromObject(model);
          model.position.y -= scaledBox.min.y;
          model.traverse((child) => {
            if (child.isMesh) {
              child.castShadow = !isLowPower;
              child.receiveShadow = true;
            }
          });
          scene.add(model);
          activeModelRoot = model;

          if (gltf.animations.length > 0) {
            gltfMixer = new THREE.AnimationMixer(model);
            for (const name of ["idle", "run", "attack", "hit", "victory", "defeat"]) {
              const clip = findAnimationClip(gltf.animations, name);
              if (clip) {
                const action = gltfMixer.clipAction(clip);
                if (name === "attack" || name === "hit") {
                  action.setLoop(THREE.LoopOnce, 1);
                  action.clampWhenFinished = true;
                } else if (name === "defeat") {
                  action.setLoop(THREE.LoopOnce, 1);
                  action.clampWhenFinished = true;
                }
                gltfActions[name] = action;
              }
            }
            const playGlb = (name) => {
              const next = gltfActions[name] || gltfActions.idle;
              if (!next || next === currentGlbAction) return;
              if (currentGlbAction) currentGlbAction.fadeOut(0.22);
              next.reset().fadeIn(0.22).play();
              currentGlbAction = next;
            };
            playGlb(animRef.current);
            controllerRef.current = { setAnimation: playGlb };
          } else {
            controllerRef.current = { setAnimation: () => {} };
          }
          setSourceType("glb");
          setLoading(false);
          return;
        }
      } catch (err) {
        console.warn(`[Character3DViewer] GLB load failed for ${hero.id}, using articulated 3D rig:`, err);
      }

      if (disposed) return;

      // 2. Mount articulated 3D skeletal rig with all 6 smooth animations
      proceduralRig = buildProceduralCharacter(hero.id, { isLowPower });
      proceduralRig.setAnimation(animRef.current);
      scene.add(proceduralRig.root);
      activeModelRoot = proceduralRig.root;
      controllerRef.current = {
        setAnimation: (name) => proceduralRig?.setAnimation(name)
      };
      setSourceType("rig");
      setLoading(false);
    }

    mountCharacter();

    const clock = new THREE.Clock();
    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      if (!isVisible || !isTabVisible) return;

      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      if (gltfMixer) gltfMixer.update(dt);
      if (proceduralRig) proceduralRig.update(dt);
      if (pedestal) pedestal.update(elapsed);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    const onVisibility = () => {
      isTabVisible = !document.hidden;
    };
    document.addEventListener("visibilitychange", onVisibility);

    const ro = new ResizeObserver(() => {
      if (disposed || !container) return;
      const w = container.clientWidth || 320;
      const nh = container.clientHeight || height;
      camera.aspect = w / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(w, nh);
    });
    ro.observe(container);

    return () => {
      disposed = true;
      controllerRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      renderer.domElement.removeEventListener("webglcontextlost", handleContextLost);
      controls.dispose();
      if (gltfMixer) gltfMixer.stopAllAction();
      if (activeModelRoot) disposeObject3D(activeModelRoot);
      if (pedestal) disposeObject3D(pedestal.group);
      renderer.dispose();
    };
  }, [hero.id, hero.color, hero.glow, hero.modelPath, height, interactive, autoRotate, showPedestal, cameraDistance]);

  return (
    <div className={`char3d-viewer ${className}`} style={{ height }}>
      <div ref={containerRef} className="char3d-canvas-host" />
      {loading && (
        <div className="char3d-loading" aria-live="polite">
          <span className="auth-spinner" />
          <span>Loading 3D Model…</span>
        </div>
      )}
      {webglError && (
        <div className="char3d-fallback">
          <span className="char3d-fallback-emoji">{hero.emoji}</span>
          <span>{webglError}</span>
        </div>
      )}
      {showBadge && !loading && !webglError && (
        <span
          className={`char3d-source-badge ${sourceType}`}
          title={
            sourceType === "glb"
              ? `Loaded rigged GLB from ${hero.modelPath}`
              : `Articulated Three.js 3D rig (drop ${hero.modelPath} to upgrade to external GLB)`
          }
        >
          {sourceType === "glb" ? "GLB 3D" : "3D RIG"}
        </span>
      )}
      {interactive && !loading && !webglError && (
        <span className="char3d-drag-hint">Drag to rotate 360°</span>
      )}
    </div>
  );
}

export default function Character3DViewer(props) {
  const hero = getHeroById(props.characterId);
  return (
    <ViewerErrorBoundary fallbackEmoji={hero.emoji}>
      <Character3DViewerInner {...props} />
    </ViewerErrorBoundary>
  );
}
