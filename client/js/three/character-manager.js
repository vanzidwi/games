import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { getPlayerSlotTransform } from './environment.js';

const PLAYER_PALETTES = [
  { suit: '#2563eb', accent: '#38bdf8', skin: '#f1c27d', hair: '#1e293b' },
  { suit: '#db2777', accent: '#f472b6', skin: '#ffdbac', hair: '#312e81' },
  { suit: '#059669', accent: '#34d399', skin: '#e0ac69', hair: '#0f172a' },
  { suit: '#7c3aed', accent: '#a78bfa', skin: '#f5cba7', hair: '#27272a' },
  { suit: '#ea580c', accent: '#fb923c', skin: '#d2996c', hair: '#18181b' }
];

function createStylizedFallback({ isHost = false, palette }) {
  const modelGroup = new THREE.Group();

  const torso = new THREE.Group();
  torso.position.y = 0.06;
  modelGroup.add(torso);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: isHost ? '#dc2626' : palette.suit,
    roughness: 0.48,
    metalness: 0.08
  });
  const innerMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.72
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: '#18181b',
    roughness: 0.75
  });
  const accentGlowMat = new THREE.MeshStandardMaterial({
    color: isHost ? '#38bdf8' : palette.accent,
    emissive: isHost ? '#0284c7' : palette.accent,
    emissiveIntensity: 0.55,
    roughness: 0.3
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: isHost ? '#f1c27d' : palette.skin,
    roughness: 0.52
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: isHost ? '#0f172a' : (palette.hair || '#1e293b'),
    roughness: 0.65
  });

  // Pinggul & paha duduk santai
  const hipMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(isHost ? 0.22 : 0.19, isHost ? 0.24 : 0.21, 0.14, 16),
    pantsMat
  );
  hipMesh.position.y = 0.07;
  hipMesh.castShadow = true;
  torso.add(hipMesh);

  const legGeo = new THREE.CapsuleGeometry(isHost ? 0.078 : 0.068, 0.24, 6, 10);
  [-1, 1].forEach((side) => {
    const leg = new THREE.Mesh(legGeo, pantsMat);
    leg.position.set(side * (isHost ? 0.12 : 0.1), 0.02, 0.18);
    leg.rotation.x = Math.PI / 2.15;
    leg.rotation.z = side * -0.06;
    leg.castShadow = true;
    torso.add(leg);
  });

  // Torso jaket / hoodie streetwear yang lebih jenjang & proporsional
  const torsoH = isHost ? 0.48 : 0.42;
  const shoulderW = isHost ? 0.27 : 0.23;
  const waistW = isHost ? 0.20 : 0.175;
  const bodyMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(shoulderW, waistW, torsoH, 18),
    bodyMat
  );
  bodyMesh.scale.set(1.08, 1, 0.72);
  bodyMesh.position.y = 0.14 + torsoH * 0.5;
  bodyMesh.castShadow = true;
  torso.add(bodyMesh);

  // Kaos dalam gelap + garis resleting / aksen neon streamer
  const innerChest = new THREE.Mesh(
    new THREE.BoxGeometry(isHost ? 0.13 : 0.11, torsoH * 0.78, 0.05),
    innerMat
  );
  innerChest.position.set(0, 0.16 + torsoH * 0.48, isHost ? 0.165 : 0.14);
  torso.add(innerChest);

  const zipStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, torsoH * 0.74, 0.015),
    accentGlowMat
  );
  zipStripe.position.set(0, 0.16 + torsoH * 0.48, isHost ? 0.192 : 0.165);
  torso.add(zipStripe);

  // Kerah hoodie modern
  const hoodCollar = new THREE.Mesh(
    new THREE.TorusGeometry(isHost ? 0.145 : 0.125, 0.036, 10, 20),
    bodyMat
  );
  hoodCollar.rotation.x = Math.PI / 2.15;
  hoodCollar.position.set(0, 0.14 + torsoH - 0.02, -0.02);
  torso.add(hoodCollar);

  // Lengan dengan sendi siku (upperArm + forearm) agar tidak kaku
  const upperLen = isHost ? 0.22 : 0.19;
  const foreLen = isHost ? 0.20 : 0.18;
  const armR = isHost ? 0.062 : 0.054;
  const shoulderGeo = new THREE.SphereGeometry(armR * 1.15, 12, 12);
  const upperGeo = new THREE.CapsuleGeometry(armR, upperLen * 0.65, 6, 10);
  const foreGeo = new THREE.CapsuleGeometry(armR * 0.88, foreLen * 0.65, 6, 10);
  const handGeo = new THREE.SphereGeometry(armR * 0.95, 10, 10);

  const buildArm = (side) => {
    const arm = new THREE.Group();
    arm.position.set(side * (shoulderW * 1.14), 0.14 + torsoH - 0.05, 0);

    const shoulder = new THREE.Mesh(shoulderGeo, bodyMat);
    const upper = new THREE.Mesh(upperGeo, bodyMat);
    upper.position.y = -upperLen * 0.5;
    upper.castShadow = true;

    const forearm = new THREE.Group();
    forearm.position.set(0, -upperLen, 0);
    // Tekukan siku natural ke depan (duduk santai)
    forearm.rotation.x = -0.68;
    forearm.rotation.z = side * -0.08;

    const foreMesh = new THREE.Mesh(foreGeo, bodyMat);
    foreMesh.position.y = -foreLen * 0.48;
    foreMesh.castShadow = true;

    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(armR * 0.95, armR * 0.95, 0.022, 12),
      accentGlowMat
    );
    cuff.position.y = -foreLen * 0.85;

    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.position.y = -foreLen * 0.98;

    forearm.add(foreMesh, cuff, hand);
    arm.add(shoulder, upper, forearm);
    // Sedikit miring ke depan & asimetris halus
    arm.rotation.x = -0.18;
    arm.rotation.z = side * 0.1;
    return { arm, forearm };
  };

  const left = buildArm(-1);
  const right = buildArm(1);
  torso.add(left.arm, right.arm);

  // Leher & Kepala proporsional (lebih dewasa, tidak chibi)
  const neck = new THREE.Group();
  neck.position.set(0, 0.14 + torsoH, 0);
  torso.add(neck);

  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.078, 0.11, 12), skinMat);
  neckMesh.position.y = 0.045;
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.12, 0);
  neck.add(head);

  const headRadius = isHost ? 0.215 : 0.19;
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(headRadius, 24, 24), skinMat);
  headMesh.scale.set(0.95, 1.06, 0.98);
  headMesh.position.y = 0.14;
  headMesh.castShadow = true;
  head.add(headMesh);

  // Telinga
  const earGeo = new THREE.SphereGeometry(headRadius * 0.2, 10, 10);
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.position.set(-headRadius * 0.92, 0.135, 0);
  const rightEar = new THREE.Mesh(earGeo, skinMat);
  rightEar.position.set(headRadius * 0.92, 0.135, 0);
  head.add(leftEar, rightEar);

  // Rambut modern berlapis (undercut / swept hair)
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(headRadius * 1.05, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairCap.position.set(0, 0.165, -0.02);
  hairCap.rotation.x = -0.26;
  head.add(hairCap);

  const topSweep = new THREE.Mesh(
    new THREE.BoxGeometry(headRadius * 1.05, headRadius * 0.22, headRadius * 0.85),
    hairMat
  );
  topSweep.position.set(0.01, 0.14 + headRadius * 0.84, 0.04);
  topSweep.rotation.set(0.18, 0, -0.1);
  head.add(topSweep);

  // Mata lebih tajam & dewasa (tanpa pipi merah anak-anak)
  const scleraMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
  const glintMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const browMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });

  const eyeZ = headRadius * 0.89;
  const eyeX = headRadius * 0.36;

  const createEye = (xPos) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(xPos, 0.145, eyeZ);
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 12), scleraMat);
    sclera.scale.set(1.15, 0.82, 0.55);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 10), pupilMat);
    pupil.position.z = 0.015;
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 8), glintMat);
    glint.position.set(0.009, 0.008, 0.033);
    eyeGroup.add(sclera, pupil, glint);
    return eyeGroup;
  };

  const leftEye = createEye(-eyeX);
  const rightEye = createEye(eyeX);
  head.add(leftEye, rightEye);

  // Alis tegas
  const browGeo = new THREE.BoxGeometry(0.068, 0.015, 0.018);
  const leftBrow = new THREE.Mesh(browGeo, browMat);
  leftBrow.position.set(-eyeX, 0.205, eyeZ);
  leftBrow.rotation.z = isHost ? -0.12 : 0.06;
  const rightBrow = new THREE.Mesh(browGeo, browMat);
  rightBrow.position.set(eyeX, 0.205, eyeZ);
  rightBrow.rotation.z = isHost ? 0.12 : -0.06;
  head.add(leftBrow, rightBrow);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.04, 0.028), skinMat);
  nose.position.set(0, 0.12, headRadius * 0.96);
  head.add(nose);

  const mouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.012, 0.014),
    browMat
  );
  mouth.position.set(0, 0.068, headRadius * 0.92);
  head.add(mouth);

  // Atribut khas Streamer (Headset Gaming + Mic untuk Host) & Viewer (Wireless Earbuds)
  if (isHost) {
    const hsMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35, metalness: 0.45 });
    const hsBand = new THREE.Mesh(
      new THREE.TorusGeometry(headRadius * 1.04, 0.018, 8, 22, Math.PI),
      hsMat
    );
    hsBand.position.set(0, 0.15, 0);
    head.add(hsBand);

    [-1, 1].forEach((side) => {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.058, 0.058, 0.04, 14),
        hsMat
      );
      cup.rotation.z = Math.PI / 2;
      cup.position.set(side * (headRadius * 0.98), 0.135, 0);
      head.add(cup);

      const ledRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.042, 0.007, 6, 16),
        accentGlowMat
      );
      ledRing.rotation.y = Math.PI / 2;
      ledRing.position.set(side * (headRadius * 1.07), 0.135, 0);
      head.add(ledRing);
    });

    // Boom mic ke arah mulut
    const micArm = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.16, 8), hsMat);
    micArm.position.set(-headRadius * 0.72, 0.085, headRadius * 0.56);
    micArm.rotation.set(Math.PI / 2.2, 0, -0.55);
    const micTip = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), accentGlowMat);
    micTip.position.set(-headRadius * 0.34, 0.068, headRadius * 0.94);
    head.add(micArm, micTip);
  } else {
    // Player (Viewer): Earbud nirkabel modern
    const budMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 });
    [-1, 1].forEach((side) => {
      const bud = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.025, 4, 8), budMat);
      bud.position.set(side * (headRadius * 0.94), 0.125, 0.015);
      bud.rotation.z = side * 0.25;
      head.add(bud);
    });
  }

  const accessoryGroup = new THREE.Group();
  head.add(accessoryGroup);

  return {
    modelGroup,
    bodyMat,
    accessoryGroup,
    bones: {
      torso,
      neck,
      head,
      leftArm: left.arm,
      rightArm: right.arm,
      leftForearm: left.forearm,
      rightForearm: right.forearm
    },
    eyes: [leftEye, rightEye]
  };
}

function buildAccessoryGroup(group, accessoryId, isHost) {
  while (group.children.length > 0) {
    group.remove(group.children[0]);
  }
  const scale = isHost ? 1.15 : 1.0;
  group.scale.setScalar(scale);

  if (accessoryId === 'glasses') {
    const frameMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.3, metalness: 0.4 });
    const lensMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.1, transparent: true, opacity: 0.55 });
    const leftRim = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 8, 18), frameMat);
    leftRim.position.set(-0.085, 0.17, 0.23);
    const rightRim = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 8, 18), frameMat);
    rightRim.position.set(0.085, 0.17, 0.23);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.016, 0.016), frameMat);
    bridge.position.set(0, 0.175, 0.235);
    const leftLens = new THREE.Mesh(new THREE.CircleGeometry(0.06, 16), lensMat);
    leftLens.position.set(-0.085, 0.17, 0.228);
    const rightLens = new THREE.Mesh(new THREE.CircleGeometry(0.06, 16), lensMat);
    rightLens.position.set(0.085, 0.17, 0.228);
    group.add(leftRim, rightRim, bridge, leftLens, rightLens);
  } else if (accessoryId === 'cap') {
    const capMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55 });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.245, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
      capMat
    );
    dome.position.set(0, 0.18, 0);
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.025, 16, 1, false, -0.9, 1.8), capMat);
    visor.position.set(0, 0.21, 0.12);
    visor.rotation.x = 0.18;
    group.add(dome, visor);
  } else if (accessoryId === 'crown') {
    const goldMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.25, metalness: 0.6 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.07, 16), goldMat);
    base.position.set(0, 0.39, 0);
    group.add(base);
    for (let i = 0; i < 4; i += 1) {
      const ang = (i / 4) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.09, 8), goldMat);
      spike.position.set(Math.cos(ang) * 0.1, 0.45, Math.sin(ang) * 0.1);
      group.add(spike);
    }
  } else if (accessoryId === 'halo') {
    const haloMat = new THREE.MeshStandardMaterial({
      color: '#fde047',
      emissive: '#f59e0b',
      emissiveIntensity: 0.45,
      roughness: 0.2
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 10, 24), haloMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.46, 0);
    group.add(ring);
  } else if (accessoryId === 'horns') {
    const hornMat = new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.4 });
    const leftHorn = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 10), hornMat);
    leftHorn.position.set(-0.13, 0.37, 0.02);
    leftHorn.rotation.z = 0.35;
    const rightHorn = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 10), hornMat);
    rightHorn.position.set(0.13, 0.37, 0.02);
    rightHorn.rotation.z = -0.35;
    group.add(leftHorn, rightHorn);
  }
}

function findBoneByKeywords(root, keywords) {
  let found = null;
  root.traverse((obj) => {
    if (found) return;
    const name = (obj.name || '').toLowerCase();
    if (keywords.some((k) => name.includes(k))) {
      found = obj;
    }
  });
  return found;
}

function normalizeCharacterGLB(model, targetHeight, yBase = 0) {
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  box.getSize(size);

  const scale = targetHeight / Math.max(0.001, size.y);
  model.scale.multiplyScalar(scale);
  model.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(model);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);

  model.position.x -= scaledCenter.x;
  model.position.z -= scaledCenter.z;
  model.position.y += yBase - scaledBox.min.y;

  model.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  model.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(model);
}

function saveRestPose(bones) {
  Object.values(bones).forEach((b) => {
    if (b) {
      b.userData.restQuaternion = b.quaternion.clone();
      b.userData.restPositionY = b.position.y;
    }
  });
}

function loadWithFallbackPaths(loader, paths, onSuccess, onFail) {
  const tryIndex = (idx) => {
    if (idx >= paths.length) {
      onFail?.(new Error(`Semua path gagal: ${paths.join(', ')}`));
      return;
    }
    loader.load(paths[idx], onSuccess, undefined, () => tryIndex(idx + 1));
  };
  tryIndex(0);
}

export class CharacterManager {
  constructor(scene, activeSpotlight) {
    this.scene = scene;
    this.activeSpotlight = activeSpotlight;
    this.characters = new Map();

    const initialTableY = scene.userData.tableTopY || 0.72;

    const initialChairY = scene.userData.chairTopY || 0.37;

    // Host di atas permukaan meja
    this.initCharacterSlot({
      id: 'HOST',
      slotIndex: 0,
      isHost: true,
      position: new THREE.Vector3(0, initialTableY, 0),
      rotY: 0,
      visible: true
    });

    // 5 Player di atas masing-masing kursi
    for (let slot = 1; slot <= 5; slot += 1) {
      const { x, z, rotY } = getPlayerSlotTransform(slot);
      this.initCharacterSlot({
        id: `P${slot}`,
        slotIndex: slot,
        isHost: false,
        position: new THREE.Vector3(x, initialChairY, z),
        rotY,
        visible: false
      });
    }

    this.loadCustomModels();
  }

  setHostHeight(tableTopY) {
    const host = this.characters.get('HOST');
    if (host && typeof tableTopY === 'number') {
      host.root.position.y = tableTopY;
    }
  }

  setPlayerHeight(chairTopY) {
    if (typeof chairTopY !== 'number') return;
    for (let slot = 1; slot <= 5; slot += 1) {
      const char = this.characters.get(`P${slot}`);
      if (char) {
        char.root.position.y = chairTopY;
      }
    }
  }

  initCharacterSlot({ id, slotIndex, isHost, position, rotY, visible }) {
    const root = new THREE.Group();
    root.position.copy(position);
    root.rotation.y = rotY;
    root.visible = visible;

    const palette = PLAYER_PALETTES[Math.max(0, slotIndex - 1)];
    const fallback = createStylizedFallback({ isHost, palette });
    root.add(fallback.modelGroup);
    saveRestPose(fallback.bones);

    const headAnchor = new THREE.Object3D();
    headAnchor.position.set(0, isHost ? 1.4 : 1.35, 0);
    root.add(headAnchor);

    const highlightRing = new THREE.Mesh(
      new THREE.RingGeometry(0.58, 0.72, 32),
      new THREE.MeshBasicMaterial({
        color: '#fbbf24',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0
      })
    );
    highlightRing.rotation.x = -Math.PI / 2;
    highlightRing.position.y = 0.03;
    root.add(highlightRing);

    this.scene.add(root);
    this.characters.set(id, {
      id,
      slotIndex,
      isHost,
      visible,
      root,
      fallbackGroup: fallback.modelGroup,
      bodyMat: fallback.bodyMat,
      accessoryGroup: fallback.accessoryGroup,
      currentAccessory: 'none',
      bones: fallback.bones,
      eyes: fallback.eyes,
      headAnchor,
      highlightRing
    });
  }

  loadCustomModels() {
    const loader = new GLTFLoader();

    loadWithFallbackPaths(
      loader,
      ['/characters/host.glb', '/environment/host.glb'],
      (gltf) => {
        const hostChar = this.characters.get('HOST');
        if (!hostChar) return;

        const model = gltf.scene;
        const box = normalizeCharacterGLB(model, 1.55, 0);

        const lArm = findBoneByKeywords(model, ['l_upperarm', 'leftarm', 'left_arm']);
        const rArm = findBoneByKeywords(model, ['r_upperarm', 'rightarm', 'right_arm']);
        if (lArm) lArm.rotation.z += 1.1;
        if (rArm) rArm.rotation.z -= 1.1;

        const neck = findBoneByKeywords(model, ['neck']) || findBoneByKeywords(model, ['spine02']);
        const head = findBoneByKeywords(model, ['head']) || neck || model;
        const torso = findBoneByKeywords(model, ['spine01', 'hip', 'pelvis']) || model;

        hostChar.bones = { torso, neck, head, leftArm: lArm, rightArm: rArm };
        saveRestPose(hostChar.bones);
        hostChar.eyes = [];
        hostChar.headAnchor.position.set(0, box.max.y - 0.15, 0);

        hostChar.fallbackGroup.visible = false;
        hostChar.root.add(model);
      },
      (err) => console.warn('[3D] Gagal memuat host.glb:', err)
    );

    loadWithFallbackPaths(
      loader,
      ['/characters/player.glb', '/environment/player.glb'],
      (gltf) => {
        for (let slot = 1; slot <= 5; slot += 1) {
          const char = this.characters.get(`P${slot}`);
          if (!char) continue;

          const model = SkeletonUtils.clone(gltf.scene);
          const box = normalizeCharacterGLB(model, 1.35, 0);

          const neck = findBoneByKeywords(model, ['neck']);
          const head = findBoneByKeywords(model, ['head']) || model;
          const torso = model;

          char.bones = { torso, neck, head, leftArm: null, rightArm: null };
          saveRestPose(char.bones);
          char.eyes = [];
          char.headAnchor.position.set(0, box.max.y + 0.15, 0);

          char.fallbackGroup.visible = false;
          char.root.add(model);
        }
      },
      (err) => console.warn('[3D] Gagal memuat player.glb:', err)
    );
  }

  applyAvatar(char, avatar) {
    if (!char || !avatar) return;
    if (avatar.color && char.bodyMat) {
      char.bodyMat.color.set(avatar.color);
    }
    const acc = avatar.accessory || 'none';
    if (char.accessoryGroup && char.currentAccessory !== acc) {
      char.currentAccessory = acc;
      buildAccessoryGroup(char.accessoryGroup, acc, char.isHost);
    }
  }

  syncFromRoomState(roomState) {
    if (!roomState) return;
    const activeId = roomState.gameProgress?.activePlayerId || null;

    const hostChar = this.characters.get('HOST');
    if (hostChar && roomState.host?.avatar) {
      this.applyAvatar(hostChar, roomState.host.avatar);
    }

    roomState.players.forEach((p) => {
      const char = this.characters.get(p.id);
      if (!char) return;

      const shouldShow = !p.empty;
      char.visible = shouldShow;
      char.root.visible = shouldShow;
      if (shouldShow && p.avatar) {
        this.applyAvatar(char, p.avatar);
      }

      const isActive = shouldShow && p.id === activeId;
      char.highlightRing.material.opacity = isActive ? 0.9 : 0;

      if (isActive && this.activeSpotlight) {
        this.activeSpotlight.target.position.copy(char.root.position);
        this.activeSpotlight.intensity = 45;
      }
    });

    if (!activeId && this.activeSpotlight) {
      this.activeSpotlight.intensity = 0;
    }
  }

  showAllPreview() {
    for (const char of this.characters.values()) {
      char.visible = true;
      char.root.visible = true;
      char.highlightRing.material.opacity = 0;
    }
    if (this.activeSpotlight) {
      this.activeSpotlight.intensity = 0;
    }
  }

  getCharacter(id) {
    return this.characters.get(id) || null;
  }

  getAllCharacters() {
    return Array.from(this.characters.values());
  }
}
