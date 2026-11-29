import * as THREE from 'three';

/**
 * Mengatur animasi prosedural karakter (kompatibel dengan model GLB maupun fallback):
 * idle breathing, blinking, ask, nod (YA), shake (TIDAK), nervous (LEWATI), defeat.
 */
export class CharacterAnimationController {
  constructor(characterManager) {
    this.characterManager = characterManager;
    this.activeAnimations = new Map();
    this.blinkTimer = 0;
    this.nextBlinkAt = 2.5;
    this.isHostPanicking = false;
    this.isMainMenu = false;
  }

  triggerAnimation(charId, type, duration = 1.4) {
    this.activeAnimations.set(charId, { type, elapsed: 0, duration });
  }

  clearAll() {
    for (const char of this.characterManager.getAllCharacters()) {
      const { torso, head, leftArm, rightArm } = char.bones;
      this.applyAdditiveEuler(torso, 0, 0, 0);
      this.applyAdditiveEuler(head, 0, 0, 0);
      this.applyAdditiveEuler(leftArm, 0, 0, 0);
      this.applyAdditiveEuler(rightArm, 0, 0, 0);
    }
    this.activeAnimations.clear();
  }

  setMainMenuMode(enabled) {
    this.isMainMenu = Boolean(enabled);
    if (!this.isMainMenu) {
      this.clearAll();
    }
  }

  setHostPanic(panic) {
    this.isHostPanicking = Boolean(panic);
  }

  applyAdditiveEuler(bone, rx, ry, rz) {
    if (!bone) return;
    const rest = bone.userData.restQuaternion || new THREE.Quaternion();
    const delta = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));
    bone.quaternion.copy(rest).multiply(delta);
  }

  update(dt, elapsedTotal) {
    this.blinkTimer += dt;
    const isBlinking =
      this.blinkTimer >= this.nextBlinkAt && this.blinkTimer <= this.nextBlinkAt + 0.14;
    if (this.blinkTimer > this.nextBlinkAt + 0.14) {
      this.blinkTimer = 0;
      this.nextBlinkAt = 2.2 + Math.random() * 2.5;
    }

    for (const char of this.characterManager.getAllCharacters()) {
      if (!char.visible) continue;

      const { torso, head, leftArm, rightArm } = char.bones;
      const offset = char.slotIndex * 0.85;

      // Idle breathing
      if (torso) {
        const baseY = torso.userData.restPositionY ?? 0;
        const breathSpeed = char.id === 'HOST' && this.isHostPanicking ? 5.2 : 2.1;
        const breathAmp = char.id === 'HOST' && this.isHostPanicking ? 0.03 : 0.015;
        torso.position.y = baseY + Math.sin(elapsedTotal * breathSpeed + offset) * breathAmp;
      }

      // Blinking (untuk rig stylized)
      if (char.eyes?.length) {
        const eyeScaleY = isBlinking ? 0.1 : 1;
        char.eyes.forEach((eye) => {
          eye.scale.y = eyeScaleY;
        });
      }

      const anim = this.activeAnimations.get(char.id);
      if (!anim && this.isMainMenu) {
        if (char.id === 'HOST') {
          this.applyAdditiveEuler(head, Math.sin(elapsedTotal * 1.8) * 0.08, Math.sin(elapsedTotal * 0.9) * 0.18, 0);
          this.applyAdditiveEuler(rightArm, -Math.PI * 0.65, 0, Math.sin(elapsedTotal * 3.8) * 0.22);
          this.applyAdditiveEuler(leftArm, 0, 0, Math.sin(elapsedTotal * 1.6) * 0.05);
        } else {
          const phase = elapsedTotal + offset * 1.3;
          this.applyAdditiveEuler(torso, 0, 0, Math.sin(phase * 1.4) * 0.04);
          this.applyAdditiveEuler(head, Math.sin(phase * 1.9) * 0.07, Math.sin(phase * 1.1) * 0.16, 0);
          const waveGate = Math.max(0, Math.sin(phase * 0.75));
          this.applyAdditiveEuler(
            rightArm,
            -waveGate * Math.PI * 0.52,
            0,
            waveGate * Math.sin(phase * 4.2) * 0.18
          );
        }
      }
      if (anim) {
        anim.elapsed += dt;
        const t = anim.elapsed;

        if (anim.type === 'ask') {
          if (rightArm) {
            this.applyAdditiveEuler(rightArm, -Math.PI * 0.55 + Math.sin(t * 6) * 0.12, 0, 0);
          } else if (torso) {
            torso.position.y += Math.abs(Math.sin(t * 6)) * 0.08;
          }
        } else if (anim.type === 'nod') {
          this.applyAdditiveEuler(head, Math.sin(t * 14) * 0.25, 0, 0);
        } else if (anim.type === 'shake') {
          this.applyAdditiveEuler(head, 0, Math.sin(t * 16) * 0.32, 0);
        } else if (anim.type === 'nervous') {
          this.applyAdditiveEuler(torso, 0, 0, Math.sin(t * 18) * 0.05);
          this.applyAdditiveEuler(head, 0, 0, Math.sin(t * 10) * 0.1);
        } else if (anim.type === 'celebrate') {
          if (torso) {
            torso.position.y += Math.abs(Math.sin(t * 7.5)) * 0.14;
          }
          this.applyAdditiveEuler(leftArm, -Math.PI * 0.78, 0, Math.sin(t * 10) * 0.25);
          this.applyAdditiveEuler(rightArm, -Math.PI * 0.78, 0, -Math.sin(t * 10) * 0.25);
          this.applyAdditiveEuler(head, Math.sin(t * 7.5) * 0.14, Math.sin(t * 3.5) * 0.18, 0);
        } else if (anim.type === 'defeat') {
          this.applyAdditiveEuler(torso, 0.26 + Math.sin(t * 2.2) * 0.03, 0, 0);
          this.applyAdditiveEuler(head, 0.36, Math.sin(t * 3.2) * 0.15, 0);
          this.applyAdditiveEuler(leftArm, 0.18, 0, 0.12);
          this.applyAdditiveEuler(rightArm, 0.18, 0, -0.12);
        }

        if (anim.elapsed >= anim.duration && anim.type !== 'defeat' && anim.type !== 'celebrate') {
          this.applyAdditiveEuler(torso, 0, 0, 0);
          this.applyAdditiveEuler(leftArm, 0, 0, 0);
          this.applyAdditiveEuler(rightArm, 0, 0, 0);
          this.activeAnimations.delete(char.id);
        }
      }
    }
  }
}
