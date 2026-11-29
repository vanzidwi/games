import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { getPlayerSlotTransform } from './environment.js';

const PLAYER_PALETTES = [
  { suit: '#3b82f6', accent: '#93c5fd', skin: '#fcd34d' },
  { suit: '#ec4899', accent: '#f9a8d4', skin: '#fed7aa' },
  { suit: '#10b981', accent: '#6ee7b7', skin: '#fde68a' },
  { suit: '#8b5cf6', accent: '#c4b5fd', skin: '#fecaca' },
  { suit: '#f97316', accent: '#fdba74', skin: '#fde047' }
];

function createStylizedFallback({ isHost = false, palette }) {
  const modelGroup = new THREE.Group();

  const torso = new THREE.Group();
  torso.position.y = 0.06;
  modelGroup.add(torso);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: isHost ? '#dc2626' : palette.suit,
    roughness: 0.42
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.55
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.65
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: isHost ? '#fde68a' : palette.skin,
    roughness: 0.48
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: isHost ? '#1e1b4b' : '#334155',
    roughness: 0.6
  });

  // Pinggul & kaki duduk rapi
  const hipMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(isHost ? 0.27 : 0.23, isHost ? 0.29 : 0.25, 0.14, 16),
    pantsMat
  );
  hipMesh.position.y = 0.07;
  hipMesh.castShadow = true;
  torso.add(hipMesh);

  const legGeo = new THREE.CapsuleGeometry(isHost ? 0.095 : 0.08, 0.2, 6, 10);
  [-1, 1].forEach((side) => {
    const leg = new THREE.Mesh(legGeo, pantsMat);
    leg.position.set(side * (isHost ? 0.13 : 0.11), 0.02, 0.16);
    leg.rotation.x = Math.PI / 2.2;
    leg.castShadow = true;
    torso.add(leg);
  });

  // Jaket / Baju utama
  const bodyMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(isHost ? 0.31 : 0.26, isHost ? 0.38 : 0.32, 10, 18),
    bodyMat
  );
  bodyMesh.position.y = 0.37;
  bodyMesh.castShadow = true;
  torso.add(bodyMesh);

  // Kemeja dalam + dasi / kerah
  const shirtMesh = new THREE.Mesh(
    new THREE.BoxGeometry(isHost ? 0.22 : 0.18, isHost ? 0.34 : 0.28, 0.08),
    shirtMat
  );
  shirtMesh.position.set(0, 0.4, isHost ? 0.27 : 0.22);
  torso.add(shirtMesh);

  if (isHost) {
    const tieMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.3, metalness: 0.25 });
    const tie = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.24, 4), tieMat);
    tie.rotation.z = Math.PI;
    tie.position.set(0, 0.38, 0.32);
    torso.add(tie);
  } else {
    const collarMat = new THREE.MeshStandardMaterial({ color: palette.accent || '#e2e8f0', roughness: 0.4 });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 8, 16), collarMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.56, 0.02);
    torso.add(collar);
  }

  // Sabuk tipis
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(isHost ? 0.315 : 0.265, isHost ? 0.315 : 0.265, 0.045, 18),
    pantsMat
  );
  belt.position.y = 0.17;
  torso.add(belt);

  // Lengan + bahu + tangan warna kulit
  const armGeo = new THREE.CapsuleGeometry(isHost ? 0.08 : 0.07, 0.26, 8, 12);
  const handGeo = new THREE.SphereGeometry(isHost ? 0.075 : 0.065, 12, 12);
  const shoulderGeo = new THREE.SphereGeometry(isHost ? 0.095 : 0.082, 12, 12);

  const leftArm = new THREE.Group();
  leftArm.position.set(isHost ? -0.39 : -0.33, 0.54, 0);
  const leftShoulder = new THREE.Mesh(shoulderGeo, bodyMat);
  const leftArmMesh = new THREE.Mesh(armGeo, bodyMat);
  leftArmMesh.position.y = -0.15;
  leftArmMesh.castShadow = true;
  const leftHand = new THREE.Mesh(handGeo, skinMat);
  leftHand.position.y = -0.31;
  leftArm.add(leftShoulder, leftArmMesh, leftHand);
  torso.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(isHost ? 0.39 : 0.33, 0.54, 0);
  const rightShoulder = new THREE.Mesh(shoulderGeo, bodyMat);
  const rightArmMesh = new THREE.Mesh(armGeo, bodyMat);
  rightArmMesh.position.y = -0.15;
  rightArmMesh.castShadow = true;
  const rightHand = new THREE.Mesh(handGeo, skinMat);
  rightHand.position.y = -0.31;
  rightArm.add(rightShoulder, rightArmMesh, rightHand);
  torso.add(rightArm);

  // Leher & Kepala
  const neck = new THREE.Group();
  neck.position.set(0, isHost ? 0.68 : 0.58, 0);
  torso.add(neck);

  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 0.12, 12), skinMat);
  neckMesh.position.y = 0.05;
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.14, 0);
  neck.add(head);

  const headRadius = isHost ? 0.27 : 0.24;
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(headRadius, 24, 24), skinMat);
  headMesh.position.y = 0.14;
  headMesh.castShadow = true;
  head.add(headMesh);

  // Telinga kiri & kanan
  const earGeo = new THREE.SphereGeometry(headRadius * 0.22, 10, 10);
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.position.set(-headRadius * 0.96, 0.14, 0);
  const rightEar = new THREE.Mesh(earGeo, skinMat);
  rightEar.position.set(headRadius * 0.96, 0.14, 0);
  head.add(leftEar, rightEar);

  // Rambut bergaya
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(headRadius * 1.04, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
    hairMat
  );
  hairCap.position.set(0, 0.16, -0.02);
  hairCap.rotation.x = -0.22;
  head.add(hairCap);

  const bangMesh = new THREE.Mesh(
    new THREE.BoxGeometry(headRadius * 1.15, headRadius * 0.24, headRadius * 0.35),
    hairMat
  );
  bangMesh.position.set(0, 0.14 + headRadius * 0.65, headRadius * 0.68);
  bangMesh.rotation.x = 0.28;
  head.add(bangMesh);

  // Mata ekspresif (sklera putih + pupil + kilau)
  const scleraMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
  const glintMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const browMat = new THREE.MeshBasicMaterial({ color: '#1e293b' });
  const blushMat = new THREE.MeshBasicMaterial({ color: '#fda4af', transparent: true, opacity: 0.6 });

  const eyeZ = headRadius * 0.88;
  const eyeX = headRadius * 0.36;

  const createEye = (xPos) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(xPos, 0.16, eyeZ);
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 12), scleraMat);
    sclera.scale.set(1, 1.15, 0.6);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), pupilMat);
    pupil.position.z = 0.02;
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), glintMat);
    glint.position.set(0.012, 0.014, 0.044);
    eyeGroup.add(sclera, pupil, glint);
    return eyeGroup;
  };

  const leftEye = createEye(-eyeX);
  const rightEye = createEye(eyeX);
  head.add(leftEye, rightEye);

  // Alis
  const browGeo = new THREE.BoxGeometry(0.075, 0.018, 0.02);
  const leftBrow = new THREE.Mesh(browGeo, browMat);
  leftBrow.position.set(-eyeX, 0.23, eyeZ);
  leftBrow.rotation.z = isHost ? -0.1 : 0.08;
  const rightBrow = new THREE.Mesh(browGeo, browMat);
  rightBrow.position.set(eyeX, 0.23, eyeZ);
  rightBrow.rotation.z = isHost ? 0.1 : -0.08;
  head.add(leftBrow, rightBrow);

  // Pipi merona + hidung + senyum kecil
  const blushGeo = new THREE.CircleGeometry(0.036, 12);
  const leftBlush = new THREE.Mesh(blushGeo, blushMat);
  leftBlush.position.set(-eyeX * 1.45, 0.095, eyeZ * 0.94);
  leftBlush.rotation.y = -0.35;
  const rightBlush = new THREE.Mesh(blushGeo, blushMat);
  rightBlush.position.set(eyeX * 1.45, 0.095, eyeZ * 0.94);
  rightBlush.rotation.y = 0.35;
  head.add(leftBlush, rightBlush);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 10), skinMat);
  nose.position.set(0, 0.125, headRadius * 0.98);
  head.add(nose);

  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.042, 0.01, 8, 14, Math.PI * 0.8),
    pupilMat
  );
  smile.position.set(0, 0.085, headRadius * 0.92);
  smile.rotation.z = Math.PI * 1.1;
  head.add(smile);

  const accessoryGroup = new THREE.Group();
  head.add(accessoryGroup);

  return {
    modelGroup,
    bodyMat,
    accessoryGroup,
    bones: { torso, neck, head, leftArm, rightArm },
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
