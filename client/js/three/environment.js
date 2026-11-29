import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const PLAYER_RADIUS = 3.5;

export function getPlayerSlotTransform(slotIndex) {
  const angle = ((slotIndex - 1) / 5) * Math.PI * 2 - Math.PI / 2;
  const x = Math.cos(angle) * PLAYER_RADIUS;
  const z = Math.sin(angle) * PLAYER_RADIUS;
  const rotY = Math.atan2(-x, -z);
  return { x, z, rotY, angle };
}

function normalizeModel(root, targetSize, targetAxis = 'maxXZ') {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  box.getSize(size);

  const refDim =
    targetAxis === 'y'
      ? Math.max(0.001, size.y)
      : Math.max(0.001, size.x, size.z);
  const scale = targetSize / refDim;

  root.scale.multiplyScalar(scale);
  root.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(root);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);

  root.position.x -= scaledCenter.x;
  root.position.z -= scaledCenter.z;
  root.position.y -= scaledBox.min.y;

  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  root.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(root);
}

function createKingThrone() {
  const baseGroup = new THREE.Group();

  // Podium bundar bertingkat (diam di lantai)
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.25, metalness: 0.65 });
  const velvetMat = new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.65 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.45 });

  const daisLower = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.28, 0.14, 40), stoneMat);
  daisLower.position.y = 0.07;
  daisLower.receiveShadow = true;
  daisLower.castShadow = true;
  baseGroup.add(daisLower);

  const daisUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.02, 0.12, 40), stoneMat);
  daisUpper.position.y = 0.2;
  daisUpper.receiveShadow = true;
  daisUpper.castShadow = true;
  baseGroup.add(daisUpper);

  const daisGoldRing = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.03, 10, 40), goldMat);
  daisGoldRing.rotation.x = Math.PI / 2;
  daisGoldRing.position.y = 0.26;
  baseGroup.add(daisGoldRing);

  // Bagian singgasana yang bisa berputar
  const thronePivot = new THREE.Group();
  baseGroup.add(thronePivot);

  // Kaki & rangka kursi raja
  const seatFrame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.14, 0.88), darkWoodMat);
  seatFrame.position.set(0, 0.54, 0);
  seatFrame.castShadow = true;
  thronePivot.add(seatFrame);

  const seatBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.26, 20), goldMat);
  seatBase.position.y = 0.38;
  seatBase.castShadow = true;
  thronePivot.add(seatBase);

  // Bantalan duduk beludru merah
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.12, 0.78), velvetMat);
  cushion.position.set(0, 0.66, 0.02);
  cushion.castShadow = true;
  cushion.receiveShadow = true;
  thronePivot.add(cushion);

  // Sandaran punggung tinggi
  const backFrame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.42, 0.14), darkWoodMat);
  backFrame.position.set(0, 1.32, -0.37);
  backFrame.castShadow = true;
  thronePivot.add(backFrame);

  const backCushion = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.24, 0.08), velvetMat);
  backCushion.position.set(0, 1.32, -0.29);
  thronePivot.add(backCushion);

  // Pilar samping + mahkota emas di puncak sandaran
  [-0.44, 0.44].forEach((xPos) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.48, 12), goldMat);
    pillar.position.set(xPos, 1.34, -0.37);
    pillar.castShadow = true;
    thronePivot.add(pillar);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), goldMat);
    finial.position.set(xPos, 2.1, -0.37);
    thronePivot.add(finial);
  });

  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.34, 6), goldMat);
  crest.position.set(0, 2.18, -0.37);
  crest.castShadow = true;
  thronePivot.add(crest);

  // Sandaran tangan kiri & kanan
  [-0.44, 0.44].forEach((xPos) => {
    const armRest = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.74), goldMat);
    armRest.position.set(xPos, 0.92, -0.02);
    armRest.castShadow = true;
    thronePivot.add(armRest);

    const armPost = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.32, 10), darkWoodMat);
    armPost.position.set(xPos, 0.74, 0.28);
    thronePivot.add(armPost);
  });

  return { baseGroup, thronePivot, seatTopY: 0.72 };
}

export function buildStudioEnvironment(scene, { onTableHeight, onChairHeight } = {}) {
  const group = new THREE.Group();

  // Lantai studio putih bersih
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(16, 16, 0.3, 64),
    new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.85, metalness: 0.02 })
  );
  floor.position.y = -0.15;
  floor.receiveShadow = true;
  group.add(floor);

  // Singgasana Raja untuk Host di tengah (menggantikan meja)
  const { baseGroup, thronePivot, seatTopY } = createKingThrone();
  group.add(baseGroup);
  scene.userData.throneGroup = thronePivot;
  scene.userData.tableTopY = seatTopY;
  onTableHeight?.(seatTopY);

  // Kursi fallback untuk 5 Player
  const createFallbackChair = (accentColor) => {
    const chair = new THREE.Group();
    const seatMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.5 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.72), seatMat);
    seat.position.y = 0.52;
    seat.castShadow = true;
    chair.add(seat);

    const back = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.85, 0.12), seatMat);
    back.position.set(0, 0.96, -0.3);
    back.castShadow = true;
    chair.add(back);

    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.12, 0.5, 12),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.4 })
    );
    leg.position.y = 0.25;
    chair.add(leg);
    return chair;
  };

  const chairSlots = [];
  for (let slot = 1; slot <= 5; slot += 1) {
    const { x, z, rotY } = getPlayerSlotTransform(slot);
    const slotGroup = new THREE.Group();
    slotGroup.position.set(x, 0, z);
    slotGroup.rotation.y = rotY;
    const fbChair = createFallbackChair('#475569');
    slotGroup.add(fbChair);
    group.add(slotGroup);
    chairSlots.push({ container: slotGroup, fallback: fbChair });
  }

  const loader = new GLTFLoader();
  loader.load(
    '/environment/Kursi.glb',
    (gltf) => {
      let chairTopY = 0.36;
      chairSlots.forEach(({ container, fallback }) => {
        const kursi = gltf.scene.clone(true);
        const box = normalizeModel(kursi, 1.05, 'maxXZ');
        chairTopY = box.max.y;
        fallback.visible = false;
        container.add(kursi);
      });
      scene.userData.chairTopY = chairTopY;
      onChairHeight?.(chairTopY);
    },
    undefined,
    (err) => {
      console.warn('[3D] Gagal memuat Kursi.glb:', err);
    }
  );

  scene.add(group);
  return group;
}
