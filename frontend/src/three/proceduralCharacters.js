import * as THREE from "three";

/**
 * Character palettes & silhouettes matched directly to the 6 reference characters:
 * 1. cyber-ninja   — Black & red futuristic hooded ninja with mask, scarf, katana
 * 2. tech-soldier  — Black & blue futuristic tactical armour with visor & pulse blade
 * 3. hacker-girl   — Purple cyberpunk netrunner with white/purple cropped jacket, ponytail, headphones
 * 4. samurai       — Red & black futuristic samurai with topknot, obi sash, twin katanas
 * 5. ai-warrior    — White & cyan sleek robotic armour with glowing visor & reactor core
 * 6. dragon-knight — Blue & gold futuristic knight armour with pauldrons, flowing cape, broadsword
 */
const CHARACTER_SPECS = {
  "cyber-ninja": {
    skin: 0xf1c7a5,
    primary: 0x161822,
    secondary: 0x262936,
    accent: 0xff2244,
    trim: 0xdc1e3c,
    hair: 0x11121a,
    emissive: 0xff2244,
    emissiveIntensity: 1.8,
    metalness: 0.45,
    roughness: 0.42,
    weapon: "katana",
    headgear: "ninja-hood",
    backPiece: "scarf",
    build: { shoulderW: 0.42, waistW: 0.25, hipW: 0.28, legThick: 0.082, armThick: 0.062 }
  },
  "tech-soldier": {
    skin: 0xeebfa0,
    primary: 0x161b26,
    secondary: 0x2b3446,
    accent: 0x2563eb,
    trim: 0x3b82f6,
    hair: 0x5c3d2e,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.9,
    metalness: 0.68,
    roughness: 0.3,
    weapon: "pulse-blade",
    headgear: "tactical-visor",
    backPiece: "jetpack",
    build: { shoulderW: 0.48, waistW: 0.28, hipW: 0.31, legThick: 0.095, armThick: 0.074 }
  },
  "hacker-girl": {
    skin: 0xf5cfb4,
    primary: 0xe9e5f7,
    secondary: 0x251a38,
    accent: 0xa855f7,
    trim: 0xc084fc,
    hair: 0x4c1d95,
    emissive: 0xc084fc,
    emissiveIntensity: 1.9,
    metalness: 0.3,
    roughness: 0.48,
    weapon: "cyber-deck",
    headgear: "headphones",
    backPiece: "ponytail",
    build: { shoulderW: 0.37, waistW: 0.21, hipW: 0.28, legThick: 0.076, armThick: 0.055 }
  },
  samurai: {
    skin: 0xecc09f,
    primary: 0x18131a,
    secondary: 0x2c1619,
    accent: 0xdc2626,
    trim: 0xf59e0b,
    hair: 0x110e12,
    emissive: 0xff3b30,
    emissiveIntensity: 1.7,
    metalness: 0.52,
    roughness: 0.38,
    weapon: "twin-katana",
    headgear: "topknot",
    backPiece: "scabbard",
    build: { shoulderW: 0.45, waistW: 0.26, hipW: 0.3, legThick: 0.088, armThick: 0.068 }
  },
  "ai-warrior": {
    skin: 0x16202e,
    primary: 0xf1f5f9,
    secondary: 0x1e293b,
    accent: 0x00e5ff,
    trim: 0x38bdf8,
    hair: 0x0f172a,
    emissive: 0x00e5ff,
    emissiveIntensity: 2.2,
    metalness: 0.78,
    roughness: 0.22,
    weapon: "energy-blade",
    headgear: "robot-helm",
    backPiece: "reactor-fins",
    build: { shoulderW: 0.46, waistW: 0.24, hipW: 0.29, legThick: 0.084, armThick: 0.066 }
  },
  "dragon-knight": {
    skin: 0xf0c5a4,
    primary: 0x162447,
    secondary: 0x1f4068,
    accent: 0xf59e0b,
    trim: 0xfbbf24,
    hair: 0x6b4423,
    emissive: 0x3b82f6,
    emissiveIntensity: 1.85,
    metalness: 0.82,
    roughness: 0.24,
    weapon: "dragon-sword",
    headgear: "knight-crown",
    backPiece: "cape",
    build: { shoulderW: 0.5, waistW: 0.28, hipW: 0.31, legThick: 0.094, armThick: 0.072 }
  }
};

function makeMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    metalness: opts.metalness ?? 0.35,
    roughness: opts.roughness ?? 0.45,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    side: opts.side ?? THREE.FrontSide,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1
  });
}

function addShadowMesh(parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], cast = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = cast;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/**
 * Builds a complete articulated 3D character rig with hierarchical joints,
 * character-specific armor, weapon, VFX meshes, and a 6-state smooth animation controller.
 */
export function buildProceduralCharacter(characterId = "cyber-ninja", options = {}) {
  const spec = CHARACTER_SPECS[characterId] || CHARACTER_SPECS["cyber-ninja"];
  const { isLowPower = false } = options;
  const seg = isLowPower ? 10 : 16;

  const root = new THREE.Group();
  root.name = `rig_${characterId}`;

  const matPrimary = makeMat(spec.primary, { metalness: spec.metalness, roughness: spec.roughness });
  const matSecondary = makeMat(spec.secondary, { metalness: spec.metalness * 0.8, roughness: spec.roughness + 0.08 });
  const matTrim = makeMat(spec.trim, { metalness: Math.min(0.95, spec.metalness + 0.15), roughness: Math.max(0.18, spec.roughness - 0.1) });
  const matSkin = makeMat(spec.skin, { metalness: 0.08, roughness: 0.65 });
  const matHair = makeMat(spec.hair, { metalness: 0.2, roughness: 0.55 });
  const matGlow = makeMat(spec.emissive, {
    metalness: 0.2,
    roughness: 0.15,
    emissive: spec.emissive,
    emissiveIntensity: spec.emissiveIntensity
  });
  const matDark = makeMat(0x0b0e16, { metalness: 0.5, roughness: 0.45 });

  // Track base emissives for subtle Hit flash feedback
  const armorMats = [matPrimary, matSecondary];

  // --- SKELETAL HIERARCHY ---
  const hips = new THREE.Group();
  hips.position.set(0, 0.94, 0);
  root.add(hips);

  // Pelvis / Belt
  addShadowMesh(
    hips,
    new THREE.BoxGeometry(spec.build.hipW, 0.16, 0.2),
    characterId === "hacker-girl" ? matSecondary : matPrimary,
    [0, 0.02, 0]
  );
  // Belt / Obi sash
  addShadowMesh(
    hips,
    new THREE.BoxGeometry(spec.build.hipW + 0.03, characterId === "samurai" ? 0.1 : 0.048, 0.225),
    characterId === "samurai" ? matTrim : matTrim,
    [0, 0.09, 0]
  );
  // Belt buckle glow
  addShadowMesh(hips, new THREE.BoxGeometry(0.08, 0.05, 0.025), matGlow, [0, 0.09, 0.118], [0, 0, 0], false);

  // Spine -> Chest
  const spine = new THREE.Group();
  spine.position.set(0, 0.1, 0);
  hips.add(spine);

  // Abdomen
  addShadowMesh(
    spine,
    new THREE.CylinderGeometry(spec.build.waistW * 0.54, spec.build.waistW * 0.48, 0.22, seg),
    characterId === "hacker-girl" ? matSkin : matSecondary,
    [0, 0.11, 0]
  );

  const chest = new THREE.Group();
  chest.position.set(0, 0.22, 0);
  spine.add(chest);

  // Main Torso Armor / Jacket
  const torsoH = 0.34;
  addShadowMesh(
    chest,
    new THREE.BoxGeometry(spec.build.shoulderW * 0.78, torsoH, 0.23),
    matPrimary,
    [0, torsoH * 0.5, 0]
  );
  // Sculpted chest plate
  addShadowMesh(
    chest,
    new THREE.BoxGeometry(spec.build.shoulderW * 0.72, 0.2, 0.08),
    characterId === "dragon-knight" ? matTrim : characterId === "samurai" ? matSecondary : matPrimary,
    [0, 0.21, 0.11]
  );
  // Glowing chest core / emblem
  if (characterId === "ai-warrior" || characterId === "tech-soldier") {
    addShadowMesh(chest, new THREE.OctahedronGeometry(0.055, 0), matGlow, [0, 0.22, 0.16], [0, 0, 0], false);
  } else if (characterId === "dragon-knight") {
    addShadowMesh(chest, new THREE.BoxGeometry(0.1, 0.1, 0.04), matGlow, [0, 0.22, 0.155], [0, 0, Math.PI / 4], false);
  } else {
    addShadowMesh(chest, new THREE.BoxGeometry(0.16, 0.025, 0.02), matGlow, [0, 0.23, 0.152], [0, 0, 0], false);
    addShadowMesh(chest, new THREE.BoxGeometry(0.02, 0.16, 0.02), matGlow, [0, 0.16, 0.152], [0, 0, 0], false);
  }

  // Collar / Jacket Hood rim
  if (characterId === "cyber-ninja" || characterId === "hacker-girl") {
    addShadowMesh(
      chest,
      new THREE.TorusGeometry(0.14, 0.045, 8, seg),
      characterId === "cyber-ninja" ? matTrim : matPrimary,
      [0, torsoH, -0.02],
      [Math.PI / 2 - 0.15, 0, 0]
    );
  }
  if (characterId === "samurai") {
    // Diagonal red kimono lapels
    addShadowMesh(chest, new THREE.BoxGeometry(0.07, 0.34, 0.25), matTrim, [-0.07, 0.18, 0.01], [0, 0, -0.35]);
    addShadowMesh(chest, new THREE.BoxGeometry(0.07, 0.34, 0.25), matTrim, [0.07, 0.18, 0.01], [0, 0, 0.35]);
  }

  // --- NECK & HEAD ---
  const neck = new THREE.Group();
  neck.position.set(0, torsoH + 0.03, 0);
  chest.add(neck);

  addShadowMesh(neck, new THREE.CylinderGeometry(0.06, 0.068, 0.08, seg), matSkin, [0, 0.03, 0]);

  const head = new THREE.Group();
  head.position.set(0, 0.16, 0);
  neck.add(head);

  const headRadius = 0.14;
  addShadowMesh(
    head,
    new THREE.SphereGeometry(headRadius, seg, seg),
    characterId === "ai-warrior" ? matPrimary : matSkin,
    [0, 0, 0]
  );

  // Eyes / Visors / Face Mask
  if (characterId === "ai-warrior") {
    // Sleek cyber robot face visor
    addShadowMesh(head, new THREE.BoxGeometry(0.21, 0.075, 0.09), matDark, [0, 0.01, 0.09]);
    addShadowMesh(head, new THREE.BoxGeometry(0.18, 0.028, 0.02), matGlow, [0, 0.012, 0.136], [0, 0, 0], false);
    addShadowMesh(head, new THREE.TorusGeometry(0.055, 0.012, 6, 12), matGlow, [0.135, 0.0, 0], [0, Math.PI / 2, 0], false);
    addShadowMesh(head, new THREE.TorusGeometry(0.055, 0.012, 6, 12), matGlow, [-0.135, 0.0, 0], [0, Math.PI / 2, 0], false);
    // Helmet crest
    addShadowMesh(head, new THREE.BoxGeometry(0.045, 0.06, 0.24), matSecondary, [0, 0.135, -0.02]);
  } else {
    // Stylized anime eyes
    addShadowMesh(head, new THREE.BoxGeometry(0.038, 0.022, 0.02), matGlow, [-0.048, 0.015, 0.128], [0, 0, -0.08], false);
    addShadowMesh(head, new THREE.BoxGeometry(0.038, 0.022, 0.02), matGlow, [0.048, 0.015, 0.128], [0, 0, 0.08], false);

    // Hair cap
    addShadowMesh(head, new THREE.SphereGeometry(headRadius + 0.012, seg, seg, 0, Math.PI * 2, 0, Math.PI * 0.58), matHair, [0, 0.012, -0.01]);
    // Hair front spikes/bangs
    for (let i = -2; i <= 2; i++) {
      addShadowMesh(
        head,
        new THREE.ConeGeometry(0.036, 0.11, 6),
        matHair,
        [i * 0.048, 0.1, 0.095],
        [0.45, 0, i * -0.18]
      );
    }

    if (spec.headgear === "ninja-hood") {
      // Lower face mask
      addShadowMesh(head, new THREE.BoxGeometry(0.18, 0.11, 0.13), matPrimary, [0, -0.055, 0.06]);
      addShadowMesh(head, new THREE.BoxGeometry(0.14, 0.016, 0.02), matGlow, [0, -0.025, 0.128], [0, 0, 0], false);
      // Hood cowl framing head
      addShadowMesh(head, new THREE.SphereGeometry(headRadius + 0.035, seg, seg, 0, Math.PI * 2, 0, Math.PI * 0.72), matPrimary, [0, 0.015, -0.03], [-0.25, 0, 0]);
    } else if (spec.headgear === "tactical-visor") {
      addShadowMesh(head, new THREE.BoxGeometry(0.22, 0.058, 0.07), matGlow, [0, 0.015, 0.118], [0, 0, 0], false);
      addShadowMesh(head, new THREE.BoxGeometry(0.24, 0.018, 0.08), matDark, [0, 0.048, 0.112]);
    } else if (spec.headgear === "headphones") {
      addShadowMesh(head, new THREE.TorusGeometry(0.16, 0.018, 8, 16, Math.PI), matSecondary, [0, 0.02, 0]);
      addShadowMesh(head, new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12), matGlow, [0.155, 0.0, 0], [0, 0, Math.PI / 2], false);
      addShadowMesh(head, new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12), matGlow, [-0.155, 0.0, 0], [0, 0, Math.PI / 2], false);
    } else if (spec.headgear === "topknot") {
      // High samurai topknot
      addShadowMesh(head, new THREE.CylinderGeometry(0.032, 0.042, 0.12, 8), matHair, [0, 0.18, -0.03], [-0.3, 0, 0]);
      addShadowMesh(head, new THREE.TorusGeometry(0.042, 0.012, 6, 12), matTrim, [0, 0.15, -0.015], [Math.PI / 2, 0, 0]);
    } else if (spec.headgear === "knight-crown") {
      // Gold dragon-knight crown crest
      addShadowMesh(head, new THREE.TorusGeometry(0.145, 0.016, 6, 16), matTrim, [0, 0.085, 0], [Math.PI / 2 - 0.15, 0, 0]);
      addShadowMesh(head, new THREE.ConeGeometry(0.03, 0.11, 4), matTrim, [0, 0.15, 0.12], [0.25, 0, 0]);
      addShadowMesh(head, new THREE.ConeGeometry(0.022, 0.08, 4), matTrim, [-0.075, 0.135, 0.1], [0.2, 0, 0.35]);
      addShadowMesh(head, new THREE.ConeGeometry(0.022, 0.08, 4), matTrim, [0.075, 0.135, 0.1], [0.2, 0, -0.35]);
    }
  }

  // --- BACK ACCESSORIES (animated pivot!) ---
  const backPivot = new THREE.Group();
  backPivot.position.set(0, 0.3, -0.14);
  chest.add(backPivot);

  if (spec.backPiece === "cape") {
    const capeMat = makeMat(0x1d4ed8, { metalness: 0.2, roughness: 0.6, side: THREE.DoubleSide });
    addShadowMesh(backPivot, new THREE.BoxGeometry(0.56, 1.05, 0.025), capeMat, [0, -0.52, -0.05], [0.16, 0, 0]);
    addShadowMesh(backPivot, new THREE.BoxGeometry(0.56, 0.06, 0.03), matTrim, [0, -1.03, -0.13], [0.16, 0, 0]);
  } else if (spec.backPiece === "scarf") {
    const scarfMat = makeMat(0xff2244, { metalness: 0.15, roughness: 0.65, side: THREE.DoubleSide, emissive: 0x550011, emissiveIntensity: 0.4 });
    addShadowMesh(backPivot, new THREE.BoxGeometry(0.11, 0.68, 0.02), scarfMat, [0.06, -0.32, -0.06], [0.28, 0, 0.16]);
    addShadowMesh(backPivot, new THREE.BoxGeometry(0.08, 0.5, 0.02), scarfMat, [-0.06, -0.25, -0.07], [0.32, 0, -0.18]);
  } else if (spec.backPiece === "ponytail") {
    const ponyPivot = new THREE.Group();
    ponyPivot.position.set(0, 0.22, -0.12);
    head.add(ponyPivot);
    addShadowMesh(ponyPivot, new THREE.ConeGeometry(0.085, 0.48, 10), matHair, [0, -0.2, -0.06], [-0.45, 0, 0]);
    backPivot.userData.ponyPivot = ponyPivot;
  } else if (spec.backPiece === "scabbard") {
    addShadowMesh(backPivot, new THREE.CylinderGeometry(0.022, 0.022, 0.85, 8), matDark, [0, -0.1, -0.03], [0, 0, 0.58]);
    addShadowMesh(backPivot, new THREE.CylinderGeometry(0.026, 0.026, 0.04, 8), matTrim, [-0.23, 0.27, -0.03], [0, 0, 0.58]);
  } else if (spec.backPiece === "reactor-fins") {
    addShadowMesh(backPivot, new THREE.BoxGeometry(0.05, 0.42, 0.16), matPrimary, [-0.14, 0.06, -0.06], [-0.2, 0, 0.35]);
    addShadowMesh(backPivot, new THREE.BoxGeometry(0.05, 0.42, 0.16), matPrimary, [0.14, 0.06, -0.06], [-0.2, 0, -0.35]);
    addShadowMesh(backPivot, new THREE.BoxGeometry(0.02, 0.3, 0.02), matGlow, [-0.16, 0.06, -0.14], [-0.2, 0, 0.35], false);
    addShadowMesh(backPivot, new THREE.BoxGeometry(0.02, 0.3, 0.02), matGlow, [0.16, 0.06, -0.14], [-0.2, 0, -0.35], false);
  } else if (spec.backPiece === "jetpack") {
    addShadowMesh(backPivot, new THREE.BoxGeometry(0.24, 0.28, 0.11), matSecondary, [0, -0.08, -0.03]);
    addShadowMesh(backPivot, new THREE.CylinderGeometry(0.045, 0.035, 0.08, 8), matGlow, [-0.07, -0.23, -0.04], [0, 0, 0], false);
    addShadowMesh(backPivot, new THREE.CylinderGeometry(0.045, 0.035, 0.08, 8), matGlow, [0.07, -0.23, -0.04], [0, 0, 0], false);
  }

  // --- ARMS ---
  function buildArm(side) {
    const sgn = side === "L" ? -1 : 1;
    const shoulder = new THREE.Group();
    shoulder.position.set(sgn * (spec.build.shoulderW * 0.56), torsoH - 0.04, 0);
    chest.add(shoulder);

    // Shoulder pauldron
    const pauldronScale = characterId === "dragon-knight" ? 1.38 : characterId === "samurai" ? 1.25 : 1.0;
    addShadowMesh(
      shoulder,
      new THREE.BoxGeometry(0.14 * pauldronScale, 0.1 * pauldronScale, 0.15 * pauldronScale),
      characterId === "dragon-knight" ? matTrim : characterId === "samurai" ? matTrim : matSecondary,
      [sgn * 0.03, 0.03, 0],
      [0, 0, sgn * -0.18]
    );
    if (characterId === "tech-soldier" || characterId === "ai-warrior" || characterId === "cyber-ninja") {
      addShadowMesh(shoulder, new THREE.BoxGeometry(0.15, 0.02, 0.16), matGlow, [sgn * 0.03, 0.045, 0], [0, 0, sgn * -0.18], false);
    }

    const upperArm = new THREE.Group();
    shoulder.add(upperArm);
    addShadowMesh(
      upperArm,
      new THREE.CylinderGeometry(spec.build.armThick * 0.9, spec.build.armThick * 0.78, 0.28, seg),
      matPrimary,
      [0, -0.14, 0]
    );

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.28, 0);
    upperArm.add(forearm);
    addShadowMesh(
      forearm,
      new THREE.CylinderGeometry(spec.build.armThick * 0.78, spec.build.armThick * 0.65, 0.26, seg),
      matSecondary,
      [0, -0.13, 0]
    );
    // Glowing bracer ring
    addShadowMesh(forearm, new THREE.TorusGeometry(spec.build.armThick * 0.78, 0.012, 6, 12), matGlow, [0, -0.22, 0], [Math.PI / 2, 0, 0], false);

    const hand = new THREE.Group();
    hand.position.set(0, -0.27, 0);
    forearm.add(hand);
    addShadowMesh(hand, new THREE.BoxGeometry(0.075, 0.085, 0.08), matDark, [0, -0.02, 0]);

    return { shoulder, upperArm, forearm, hand };
  }

  const armL = buildArm("L");
  const armR = buildArm("R");

  // --- WEAPONS ---
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.03, 0.05);
  weaponGroup.rotation.set(Math.PI / 2 - 0.15, 0, 0);
  armR.hand.add(weaponGroup);

  if (spec.weapon === "katana" || spec.weapon === "twin-katana") {
    addShadowMesh(weaponGroup, new THREE.CylinderGeometry(0.016, 0.016, 0.24, 8), matDark, [0, -0.04, 0]);
    addShadowMesh(weaponGroup, new THREE.BoxGeometry(0.09, 0.018, 0.045), matTrim, [0, 0.08, 0]);
    addShadowMesh(weaponGroup, new THREE.BoxGeometry(0.024, 0.78, 0.008), matPrimary, [0, 0.48, 0]);
    addShadowMesh(weaponGroup, new THREE.BoxGeometry(0.012, 0.78, 0.01), matGlow, [0.012, 0.48, 0], [0, 0, 0], false);

    if (spec.weapon === "twin-katana") {
      const offWeapon = new THREE.Group();
      offWeapon.position.set(0, -0.03, 0.05);
      offWeapon.rotation.set(Math.PI / 2 - 0.15, 0, 0);
      armL.hand.add(offWeapon);
      addShadowMesh(offWeapon, new THREE.CylinderGeometry(0.015, 0.015, 0.2, 8), matDark, [0, -0.03, 0]);
      addShadowMesh(offWeapon, new THREE.BoxGeometry(0.022, 0.62, 0.008), matTrim, [0, 0.39, 0]);
      addShadowMesh(offWeapon, new THREE.BoxGeometry(0.01, 0.62, 0.01), matGlow, [-0.011, 0.39, 0], [0, 0, 0], false);
    }
  } else if (spec.weapon === "dragon-sword") {
    addShadowMesh(weaponGroup, new THREE.CylinderGeometry(0.02, 0.018, 0.26, 8), matTrim, [0, -0.04, 0]);
    addShadowMesh(weaponGroup, new THREE.BoxGeometry(0.22, 0.032, 0.06), matTrim, [0, 0.09, 0]);
    addShadowMesh(weaponGroup, new THREE.BoxGeometry(0.075, 0.9, 0.022), matPrimary, [0, 0.56, 0]);
    addShadowMesh(weaponGroup, new THREE.BoxGeometry(0.03, 0.88, 0.028), matGlow, [0, 0.56, 0], [0, 0, 0], false);
  } else if (spec.weapon === "energy-blade" || spec.weapon === "pulse-blade") {
    addShadowMesh(weaponGroup, new THREE.BoxGeometry(0.05, 0.18, 0.05), matSecondary, [0, 0.04, 0]);
    addShadowMesh(weaponGroup, new THREE.BoxGeometry(0.038, 0.68, 0.018), matGlow, [0, 0.45, 0], [0, 0, 0], false);
  } else if (spec.weapon === "cyber-deck") {
    // Floating holographic keyboard/deck on left forearm for Hacker Girl
    const holoMat = makeMat(spec.emissive, {
      emissive: spec.emissive,
      emissiveIntensity: 1.8,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide
    });
    const deck = addShadowMesh(armL.hand, new THREE.BoxGeometry(0.24, 0.015, 0.14), holoMat, [0.05, -0.02, 0.14], [-0.45, 0.2, 0], false);
    weaponGroup.userData.holoDeck = deck;
  }

  // --- LEGS ---
  function buildLeg(side) {
    const sgn = side === "L" ? -1 : 1;
    const hip = new THREE.Group();
    hip.position.set(sgn * (spec.build.hipW * 0.34), -0.04, 0);
    hips.add(hip);

    const thigh = new THREE.Group();
    hip.add(thigh);
    addShadowMesh(
      thigh,
      new THREE.CylinderGeometry(spec.build.legThick * 1.05, spec.build.legThick * 0.86, 0.42, seg),
      matSecondary,
      [0, -0.21, 0]
    );
    // Knee guard
    addShadowMesh(thigh, new THREE.BoxGeometry(0.11, 0.095, 0.075), matTrim, [0, -0.41, 0.07]);
    addShadowMesh(thigh, new THREE.BoxGeometry(0.06, 0.028, 0.02), matGlow, [0, -0.41, 0.112], [0, 0, 0], false);

    const shin = new THREE.Group();
    shin.position.set(0, -0.42, 0);
    thigh.add(shin);
    addShadowMesh(
      shin,
      new THREE.CylinderGeometry(spec.build.legThick * 0.82, spec.build.legThick * 0.68, 0.42, seg),
      matPrimary,
      [0, -0.21, 0]
    );

    const foot = new THREE.Group();
    foot.position.set(0, -0.43, 0);
    shin.add(foot);
    addShadowMesh(foot, new THREE.BoxGeometry(0.115, 0.085, 0.22), matPrimary, [0, -0.015, 0.05]);
    addShadowMesh(foot, new THREE.BoxGeometry(0.12, 0.022, 0.225), matGlow, [0, -0.05, 0.05], [0, 0, 0], false);

    return { hip, thigh, shin, foot };
  }

  const legL = buildLeg("L");
  const legR = buildLeg("R");

  // --- COMBAT VFX MESHES (Attack Slash Arc, Hit Spark Burst, Victory Ring) ---
  const slashMat = makeMat(spec.emissive, {
    emissive: spec.emissive,
    emissiveIntensity: 3.0,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide
  });
  const slashArc = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.065, 8, 28, Math.PI * 1.15), slashMat);
  slashArc.position.set(0, 1.1, 0.35);
  slashArc.rotation.set(0.35, -0.5, -0.8);
  root.add(slashArc);

  const hitBurst = new THREE.Group();
  hitBurst.position.set(0, 1.15, 0.12);
  const sparkMat = makeMat(0xff4d6d, {
    emissive: 0xff2244,
    emissiveIntensity: 3.2,
    transparent: true,
    opacity: 0
  });
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), sparkMat);
    spark.userData.dir = new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0.35).normalize();
    hitBurst.add(spark);
  }
  root.add(hitBurst);

  const victoryRingMat = makeMat(spec.emissive, {
    emissive: spec.emissive,
    emissiveIntensity: 2.5,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide
  });
  const victoryRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 32), victoryRingMat);
  victoryRing.rotation.x = -Math.PI / 2;
  victoryRing.position.y = 0.025;
  root.add(victoryRing);

  // Smooth animation controller
  let currentAnim = "idle";
  let animTime = 0;
  let animClock = Math.random() * 10; // slight phase desync between fighters

  function lerpRot(joint, tx, ty, tz, k) {
    joint.rotation.x = THREE.MathUtils.lerp(joint.rotation.x, tx, k);
    joint.rotation.y = THREE.MathUtils.lerp(joint.rotation.y, ty, k);
    joint.rotation.z = THREE.MathUtils.lerp(joint.rotation.z, tz, k);
  }

  function setAnimation(nextAnim) {
    const clean = String(nextAnim || "idle").toLowerCase();
    if (clean !== currentAnim) {
      currentAnim = clean;
      animTime = 0;
    }
  }

  function update(dt) {
    const delta = Math.min(dt, 0.05);
    animTime += delta;
    animClock += delta;
    const k = 1 - Math.exp(-10 * delta);

    // Default neutral pose targets
    let hipsY = 0.94;
    let hipsZ = 0;
    let spineRot = [0, 0, 0];
    let chestRot = [0, 0, 0];
    let headRot = [0, 0, 0];
    let armLRot = [0.1, 0, -0.18];
    let armRRot = [0.1, 0, 0.18];
    let foreLRot = [-0.25, 0, 0];
    let foreRRot = [-0.25, 0, 0];
    let thighLRot = [0, 0, -0.05];
    let thighRRot = [0, 0, 0.05];
    let shinLRot = [0.05, 0, 0];
    let shinRRot = [0.05, 0, 0];
    let backRotX = 0.1 + Math.sin(animClock * 2.4) * 0.06;

    // VFX fades
    let targetSlashOpacity = 0;
    let targetSparkOpacity = 0;
    let targetVictoryOpacity = 0;
    let hitFlash = 0;

    if (currentAnim === "idle") {
      const b = Math.sin(animClock * 2.4);
      hipsY = 0.94 + b * 0.018;
      chestRot = [b * 0.035, Math.sin(animClock * 1.1) * 0.04, 0];
      headRot = [-b * 0.025, Math.sin(animClock * 0.8) * 0.06, 0];
      armLRot = [0.12 + b * 0.04, 0, -0.22];
      armRRot = [-0.1 - b * 0.04, 0.08, 0.24];
      foreLRot = [-0.32, 0, 0];
      foreRRot = [-0.45, 0, 0];
      thighLRot = [-0.04, 0, -0.06];
      thighRRot = [0.04, 0, 0.06];
    } else if (currentAnim === "run") {
      const s = animTime * 11;
      const swing = Math.sin(s);
      hipsY = 0.91 + Math.abs(Math.cos(s)) * 0.075;
      spineRot = [0.28, -swing * 0.14, 0];
      chestRot = [0.1, -swing * 0.16, 0];
      headRot = [-0.22, swing * 0.08, 0];
      thighLRot = [swing * 0.85, 0, -0.04];
      thighRRot = [-swing * 0.85, 0, 0.04];
      shinLRot = [Math.max(0.1, -Math.cos(s) * 0.9 + 0.45), 0, 0];
      shinRRot = [Math.max(0.1, Math.cos(s) * 0.9 + 0.45), 0, 0];
      armLRot = [-swing * 0.78, 0, -0.22];
      armRRot = [swing * 0.72, 0, 0.22];
      foreLRot = [-0.95, 0, 0];
      foreRRot = [-0.9, 0, 0];
      backRotX = 0.65 + Math.sin(s * 2) * 0.12;
    } else if (currentAnim === "attack") {
      const p = (animTime % 0.85) / 0.85;
      if (p < 0.28) {
        // Windup
        const t = p / 0.28;
        hipsY = 0.9;
        hipsZ = -0.14 * t;
        spineRot = [-0.1, -0.55 * t, 0];
        armRRot = [-1.45 * t, -0.45, 0.75 * t];
        foreRRot = [-0.55, 0, 0];
        armLRot = [0.45, 0, -0.45];
        thighLRot = [-0.25, 0, -0.1];
        thighRRot = [0.25, 0, 0.1];
      } else if (p < 0.56) {
        // Explosive forward slash!
        const t = (p - 0.28) / 0.28;
        hipsY = 0.85;
        hipsZ = 0.34 * Math.sin(t * Math.PI * 0.7);
        spineRot = [0.28, 0.62 * t, 0];
        chestRot = [0.14, 0.45 * t, 0];
        armRRot = [-0.6 + 1.55 * t, 0.95 * t, 0.35 - 1.15 * t];
        foreRRot = [-0.18, 0, 0];
        armLRot = [-0.35, 0, -0.65];
        thighLRot = [-0.52, 0, -0.1];
        thighRRot = [0.48, 0, 0.1];
        shinLRot = [0.35, 0, 0];
        shinRRot = [0.22, 0, 0];
        targetSlashOpacity = Math.sin(t * Math.PI) * 0.95;
        slashArc.rotation.z = -1.2 + t * 2.2;
        slashArc.scale.setScalar(0.85 + t * 0.32);
        backRotX = 0.85;
      } else {
        // Recovery
        hipsY = 0.92;
        hipsZ = 0.08 * (1 - (p - 0.56) / 0.44);
        spineRot = [0.1, 0.2, 0];
        armRRot = [0.2, 0.15, 0.3];
        foreRRot = [-0.45, 0, 0];
      }
    } else if (currentAnim === "hit") {
      const p = Math.min(1, animTime / 0.55);
      const recoil = Math.sin(p * Math.PI);
      hipsY = 0.92 - recoil * 0.05;
      hipsZ = -recoil * 0.26;
      spineRot = [-0.42 * recoil, 0.15 * recoil, 0.08 * recoil];
      headRot = [-0.35 * recoil, -0.15 * recoil, 0];
      armLRot = [-0.6 * recoil, 0, -0.7 * recoil];
      armRRot = [-0.5 * recoil, 0, 0.75 * recoil];
      thighLRot = [-0.2 * recoil, 0, -0.08];
      thighRRot = [0.25 * recoil, 0, 0.08];
      targetSparkOpacity = recoil;
      hitFlash = recoil * 0.65;
      hitBurst.children.forEach((sp, i) => {
        const d = sp.userData.dir;
        const dist = 0.18 + (1 - Math.abs(0.5 - p) * 2) * 0.55;
        sp.position.set(d.x * dist, d.y * dist, d.z * dist);
        sp.rotation.x += delta * 8;
        sp.rotation.y += delta * 6;
      });
      backRotX = 0.55 * recoil;
    } else if (currentAnim === "victory") {
      const pulse = Math.sin(animTime * 4.5);
      hipsY = 0.95 + Math.abs(pulse) * 0.04;
      spineRot = [-0.08, 0, 0];
      chestRot = [-0.06, Math.sin(animTime * 2) * 0.1, 0];
      headRot = [-0.14, 0, 0];
      armRRot = [-2.55 + pulse * 0.18, 0.15, 0.28];
      foreRRot = [-0.22, 0, 0];
      armLRot = [0.25, 0, -0.65];
      foreLRot = [-1.1, 0, 0];
      thighLRot = [-0.12, 0, -0.14];
      thighRRot = [0.1, 0, 0.14];
      targetVictoryOpacity = 0.6 + 0.3 * Math.sin(animTime * 4);
      const ringScale = 0.92 + ((animTime * 0.9) % 1) * 0.55;
      victoryRing.scale.setScalar(ringScale);
      backRotX = 0.28 + Math.sin(animTime * 3.5) * 0.08;
    } else if (currentAnim === "defeat") {
      // Kneeling defeat pose matching reference image
      hipsY = 0.48;
      spineRot = [0.46, 0, 0];
      chestRot = [0.25, 0, 0];
      headRot = [0.58, 0, 0.08];
      thighLRot = [-1.25, 0, -0.12];
      shinLRot = [1.55, 0, 0];
      thighRRot = [-0.35, 0, 0.14];
      shinRRot = [1.75, 0, 0];
      armLRot = [0.55, 0, -0.2];
      foreLRot = [-0.65, 0, 0];
      armRRot = [0.42, 0, 0.22];
      foreRRot = [-0.45, 0, 0];
      backRotX = 0.08;
    }

    hips.position.y = THREE.MathUtils.lerp(hips.position.y, hipsY, k);
    hips.position.z = THREE.MathUtils.lerp(hips.position.z, hipsZ, k);
    lerpRot(spine, spineRot[0], spineRot[1], spineRot[2], k);
    lerpRot(chest, chestRot[0], chestRot[1], chestRot[2], k);
    lerpRot(head, headRot[0], headRot[1], headRot[2], k);
    lerpRot(armL.upperArm, armLRot[0], armLRot[1], armLRot[2], k);
    lerpRot(armR.upperArm, armRRot[0], armRRot[1], armRRot[2], k);
    lerpRot(armL.forearm, foreLRot[0], foreLRot[1], foreLRot[2], k);
    lerpRot(armR.forearm, foreRRot[0], foreRRot[1], foreRRot[2], k);
    lerpRot(legL.thigh, thighLRot[0], thighLRot[1], thighLRot[2], k);
    lerpRot(legR.thigh, thighRRot[0], thighRRot[1], thighRRot[2], k);
    lerpRot(legL.shin, shinLRot[0], shinLRot[1], shinLRot[2], k);
    lerpRot(legR.shin, shinRRot[0], shinRRot[1], shinRRot[2], k);
    lerpRot(backPivot, backRotX, 0, 0, k);
    if (backPivot.userData.ponyPivot) {
      lerpRot(backPivot.userData.ponyPivot, backRotX * 0.65, 0, 0, k);
    }

    slashMat.opacity = THREE.MathUtils.lerp(slashMat.opacity, targetSlashOpacity, 0.35);
    sparkMat.opacity = THREE.MathUtils.lerp(sparkMat.opacity, targetSparkOpacity, 0.35);
    victoryRingMat.opacity = THREE.MathUtils.lerp(victoryRingMat.opacity, targetVictoryOpacity, 0.18);

    armorMats.forEach((m) => {
      m.emissive.setHex(hitFlash > 0.05 ? 0xff2244 : 0x000000);
      m.emissiveIntensity = hitFlash;
    });
  }

  // Initialize first frame into clean idle pose
  update(0.016);

  return {
    root,
    setAnimation,
    update,
    getAnimation: () => currentAnim
  };
}

/**
 * Builds a sleek holographic esports pedestal ring for Character Selection or Battle Arena.
 */
export function buildArenaPedestal(colorHex = "#00e5ff", radius = 0.85, isLowPower = false) {
  const group = new THREE.Group();
  const color = new THREE.Color(colorHex);
  const seg = isLowPower ? 24 : 48;

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 1.12, 0.08, seg),
    new THREE.MeshStandardMaterial({ color: 0x0a1020, metalness: 0.78, roughness: 0.28 })
  );
  base.position.y = -0.04;
  base.receiveShadow = true;
  group.add(base);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.96, 0.025, 8, seg),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 2.0,
      metalness: 0.3,
      roughness: 0.2
    })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.005;
  group.add(ring);

  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.62, radius * 0.68, seg),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide
    })
  );
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.006;
  group.add(innerRing);

  return {
    group,
    update(time) {
      ring.rotation.z = time * 0.35;
      innerRing.material.opacity = 0.4 + Math.sin(time * 2.5) * 0.18;
    }
  };
}
