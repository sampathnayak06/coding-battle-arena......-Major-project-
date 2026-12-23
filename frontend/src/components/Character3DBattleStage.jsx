import { Component, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { getHeroById } from "../data/animeData.js";
import {
  detectLowPowerDevice,
  loadCharacterGlb,
  findAnimationClip,
  disposeObject3D
} from "../three/characterAssets.js";
import { buildProceduralCharacter, buildArenaPedestal } from "../three/proceduralCharacters.js";

class ArenaErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return null; // Never block battle gameplay if 3D fails
    }
    return this.props.children;
  }
}

/**
 * Dual-fighter 3D Battle Stage rendered directly inside BattleArena & PreMatchLobby.
 * Shows the player's selected 3D character on the left and the opponent's 3D character on the right,
 * synchronized smoothly with live battle events (idle, run, attack, hit, victory, defeat).
 */
function Character3DBattleStageInner({
  selfHeroId = "cyber-ninja",
  opponentHeroId = "ai-warrior",
  selfAnimation = "idle",
  opponentAnimation = "idle",
  selfLabel = "YOU",
  opponentLabel = "OPPONENT",
  height = 200,
  compact = false
}) {
  const containerRef = useRef(null);
  const selfCtrlRef = useRef(null);
  const oppCtrlRef = useRef(null);
  const selfAnimRef = useRef(selfAnimation);
  const oppAnimRef = useRef(opponentAnimation);
  const [loading, setLoading] = useState(true);
  const [webglFailed, setWebglFailed] = useState(false);

  const selfHero = getHeroById(selfHeroId);
  const oppHero = getHeroById(opponentHeroId);

  useEffect(() => {
    selfAnimRef.current = selfAnimation;
    selfCtrlRef.current?.setAnimation(selfAnimation);
  }, [selfAnimation]);

  useEffect(() => {
    oppAnimRef.current = opponentAnimation;
    oppCtrlRef.current?.setAnimation(opponentAnimation);
  }, [opponentAnimation]);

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
    } catch {
      setWebglFailed(true);
      setLoading(false);
      return;
    }

    const w = container.clientWidth || 680;
    const h = container.clientHeight || height;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isLowPower ? 1.2 : 1.65));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = !isLowPower;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const onLost = (e) => {
      e.preventDefault();
      if (rafId) cancelAnimationFrame(rafId);
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener("webglcontextlost", onLost);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 40);
    camera.position.set(0, 1.62, compact ? 6.5 : 5.9);
    camera.lookAt(0, 0.98, 0);

    // Arena Lighting
    scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x0b1120, 1.0));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(0, 5.5, 4);
    key.castShadow = !isLowPower;
    if (!isLowPower) {
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.left = -4;
      key.shadow.camera.right = 4;
      key.shadow.camera.top = 3;
      key.shadow.camera.bottom = -1;
    }
    scene.add(key);

    const leftLight = new THREE.PointLight(new THREE.Color(selfHero.color), 2.8, 9);
    leftLight.position.set(-2.6, 2.1, 1.5);
    scene.add(leftLight);

    const rightLight = new THREE.PointLight(new THREE.Color(oppHero.color), 2.8, 9);
    rightLight.position.set(2.6, 2.1, 1.5);
    scene.add(rightLight);

    // Shared futuristic arena floor ring
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(3.4, 3.6, 0.08, isLowPower ? 24 : 48),
      new THREE.MeshStandardMaterial({ color: 0x070d1d, metalness: 0.72, roughness: 0.35 })
    );
    floor.position.y = -0.06;
    floor.receiveShadow = true;
    scene.add(floor);

    const centerRing = new THREE.Mesh(
      new THREE.RingGeometry(2.85, 2.94, isLowPower ? 32 : 64),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.y = -0.015;
    scene.add(centerRing);

    const selfPed = buildArenaPedestal(selfHero.color, 0.72, isLowPower);
    selfPed.group.position.set(-1.55, 0, 0);
    scene.add(selfPed.group);

    const oppPed = buildArenaPedestal(oppHero.color, 0.72, isLowPower);
    oppPed.group.position.set(1.55, 0, 0);
    scene.add(oppPed.group);

    const mixers = [];
    const rigs = [];
    const roots = [];

    async function mountFighter(hero, xPos, facingY, animRef, ctrlRef) {
      try {
        const gltf = await loadCharacterGlb(hero.id, hero.modelPath);
        if (disposed) {
          if (gltf) disposeObject3D(gltf.scene);
          return;
        }
        if (gltf) {
          const m = gltf.scene;
          const box = new THREE.Box3().setFromObject(m);
          const sz = new THREE.Vector3();
          box.getSize(sz);
          m.scale.setScalar(sz.y > 0.01 ? 1.75 / sz.y : 1);
          const sb = new THREE.Box3().setFromObject(m);
          m.position.set(xPos, -sb.min.y, 0);
          m.rotation.y = facingY;
          m.traverse((c) => {
            if (c.isMesh) {
              c.castShadow = !isLowPower;
              c.receiveShadow = true;
            }
          });
          scene.add(m);
          roots.push(m);

          if (gltf.animations.length > 0) {
            const mixer = new THREE.AnimationMixer(m);
            mixers.push(mixer);
            const actions = {};
            for (const n of ["idle", "run", "attack", "hit", "victory", "defeat"]) {
              const clip = findAnimationClip(gltf.animations, n);
              if (clip) {
                const act = mixer.clipAction(clip);
                if (n === "attack" || n === "hit" || n === "defeat") {
                  act.setLoop(THREE.LoopOnce, 1);
                  act.clampWhenFinished = true;
                }
                actions[n] = act;
              }
            }
            let current = null;
            const play = (name) => {
              const next = actions[name] || actions.idle;
              if (!next || next === current) return;
              if (current) current.fadeOut(0.2);
              next.reset().fadeIn(0.2).play();
              current = next;
            };
            play(animRef.current);
            ctrlRef.current = { setAnimation: play };
            return;
          }
        }
      } catch (err) {
        console.warn(`[BattleStage] GLB fallback for ${hero.id}:`, err);
      }

      if (disposed) return;
      const rig = buildProceduralCharacter(hero.id, { isLowPower });
      rig.root.position.set(xPos, 0, 0);
      rig.root.rotation.y = facingY;
      rig.setAnimation(animRef.current);
      scene.add(rig.root);
      rigs.push(rig);
      roots.push(rig.root);
      ctrlRef.current = { setAnimation: (n) => rig.setAnimation(n) };
    }

    Promise.all([
      mountFighter(selfHero, -1.55, Math.PI * 0.42, selfAnimRef, selfCtrlRef),
      mountFighter(oppHero, 1.55, -Math.PI * 0.42, oppAnimRef, oppCtrlRef)
    ]).finally(() => {
      if (!disposed) setLoading(false);
    });

    const clock = new THREE.Clock();
    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      if (!isVisible || !isTabVisible) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      mixers.forEach((m) => m.update(dt));
      rigs.forEach((r) => r.update(dt));
      selfPed.update(t);
      oppPed.update(t + 1.2);
      centerRing.material.opacity = 0.4 + Math.sin(t * 2.2) * 0.14;
      renderer.render(scene, camera);
    };
    animate();

    const io = new IntersectionObserver(([entry]) => { isVisible = entry.isIntersecting; }, { threshold: 0.05 });
    io.observe(container);
    const onVis = () => { isTabVisible = !document.hidden; };
    document.addEventListener("visibilitychange", onVis);

    const ro = new ResizeObserver(() => {
      if (disposed || !container) return;
      const nw = container.clientWidth || 680;
      const nh = container.clientHeight || height;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    ro.observe(container);

    return () => {
      disposed = true;
      selfCtrlRef.current = null;
      oppCtrlRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      renderer.domElement.removeEventListener("webglcontextlost", onLost);
      mixers.forEach((m) => m.stopAllAction());
      roots.forEach((r) => disposeObject3D(r));
      disposeObject3D(floor);
      disposeObject3D(centerRing);
      disposeObject3D(selfPed.group);
      disposeObject3D(oppPed.group);
      renderer.dispose();
    };
  }, [selfHero.id, oppHero.id, selfHero.color, oppHero.color, height, compact]);

  if (webglFailed) return null;

  return (
    <div className={`battle-3d-stage ${compact ? "compact" : ""}`} style={{ height }}>
      <div ref={containerRef} className="char3d-canvas-host" />
      <div className="battle-3d-nameplate left" style={{ borderColor: selfHero.color }}>
        <span style={{ color: selfHero.color }}>{selfHero.name}</span>
        <small>{selfLabel}</small>
      </div>
      <div className="battle-3d-nameplate right" style={{ borderColor: oppHero.color }}>
        <span style={{ color: oppHero.color }}>{oppHero.name}</span>
        <small>{opponentLabel}</small>
      </div>
      {loading && (
        <div className="char3d-loading">
          <span className="auth-spinner" />
          <span>Loading Arena Fighters…</span>
        </div>
      )}
    </div>
  );
}

export default function Character3DBattleStage(props) {
  return (
    <ArenaErrorBoundary>
      <Character3DBattleStageInner {...props} />
    </ArenaErrorBoundary>
  );
}
