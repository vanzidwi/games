import * as THREE from 'three';

function shortestAngleDiff(current, target) {
  const diff = (target - current + Math.PI) % (Math.PI * 2);
  return diff < 0 ? diff + Math.PI * 2 - Math.PI : diff - Math.PI;
}

/**
 * Mengatur rotasi singgasana + tubuh Host agar berputar mulus menghadap Player yang sedang bertanya,
 * serta sedikit menganggukkan kepala ke arah Player.
 */
export class HostLookController {
  constructor(characterManager) {
    this.characterManager = characterManager;
    this.targetPlayerId = null;
    this.targetWorldPos = new THREE.Vector3();
    this.hostHeadWorld = new THREE.Vector3();
    this.currentBodyYaw = 0;
    this.currentPitch = 0;
  }

  setTargetPlayer(playerId) {
    this.targetPlayerId = playerId || null;
  }

  update(dt) {
    const host = this.characterManager.getCharacter('HOST');
    if (!host) return;

    let desiredBodyYaw = 0;
    let desiredPitch = 0;

    if (this.targetPlayerId) {
      const targetChar = this.characterManager.getCharacter(this.targetPlayerId);
      if (targetChar && targetChar.visible) {
        targetChar.headAnchor.getWorldPosition(this.targetWorldPos);
        host.headAnchor.getWorldPosition(this.hostHeadWorld);

        const dx = this.targetWorldPos.x - host.root.position.x;
        const dy = this.targetWorldPos.y - this.hostHeadWorld.y;
        const dz = this.targetWorldPos.z - host.root.position.z;

        desiredBodyYaw = Math.atan2(dx, dz);
        const horizDist = Math.max(0.1, Math.hypot(dx, dz));
        desiredPitch = THREE.MathUtils.clamp(-Math.atan2(dy, horizDist), -0.22, 0.22);
      }
    }

    const lerpFactor = Math.min(1, dt * 5.0);
    this.currentBodyYaw += shortestAngleDiff(this.currentBodyYaw, desiredBodyYaw) * lerpFactor;
    this.currentPitch = THREE.MathUtils.lerp(this.currentPitch, desiredPitch, lerpFactor);

    // Putar singgasana + tubuh Host bersamaan
    host.root.rotation.y = this.currentBodyYaw;
    const throneGroup = this.characterManager.scene?.userData?.throneGroup;
    if (throneGroup) {
      throneGroup.rotation.y = this.currentBodyYaw;
    }

    const { neck, head } = host.bones;
    if (neck && neck !== head) {
      const neckRest = neck.userData.restQuaternion || new THREE.Quaternion();
      const neckDelta = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(this.currentPitch * 0.4, 0, 0, 'YXZ')
      );
      neck.quaternion.copy(neckRest).multiply(neckDelta);
    }

    if (head) {
      const headRest = head.userData.restQuaternion || new THREE.Quaternion();
      const weight = neck && neck !== head ? 0.6 : 1.0;
      const headDelta = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(this.currentPitch * weight, 0, 0, 'YXZ')
      );
      head.quaternion.copy(headRest).multiply(headDelta);
    }
  }
}
