import { soundFX } from '../utils/sound.js';

const SECTOR_PALETTE = [
  ['#f87171', '#dc2626'],
  ['#fbbf24', '#d97706'],
  ['#34d399', '#059669'],
  ['#60a5fa', '#2563eb'],
  ['#a78bfa', '#7c3aed'],
  ['#f472b6', '#db2777'],
  ['#2dd4bf', '#0d9488'],
  ['#fb923c', '#ea580c'],
  ['#818cf8', '#4f46e5'],
  ['#a3e635', '#65a30d'],
  ['#22d3ee', '#0891b2'],
  ['#fb7185', '#e11d48']
];

export class PunishmentWheel {
  constructor(canvas, punishments = []) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.punishments = punishments;
    this.angle = 0; // radian
    this.isSpinning = false;
    this.pointerKick = 0;

    this.logicalSize = canvas.width || 320;
    this.setupHiDPI();
    this.draw();
  }

  setupHiDPI() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = this.logicalSize;
    this.canvas.width = size * dpr;
    this.canvas.height = size * dpr;
    this.canvas.style.width = `${size}px`;
    this.canvas.style.height = `${size}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  setPunishments(punishments) {
    this.punishments = punishments;
    this.draw();
  }

  draw() {
    const ctx = this.ctx;
    const size = this.logicalSize;
    const cx = size / 2;
    const cy = size / 2;
    const outerRim = size / 2 - 8;
    const radius = outerRim - 12;

    ctx.clearRect(0, 0, size, size);

    const items = this.punishments.length ? this.punishments : ['Hukuman 1', 'Hukuman 2'];
    const sliceAngle = (Math.PI * 2) / items.length;

    // Bayangan lembut roda
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy + 4, outerRim, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fill();
    ctx.restore();

    // Bingkai luar (bezel studio gelap + aksen emas)
    const bezelGrad = ctx.createRadialGradient(cx, cy, radius, cx, cy, outerRim);
    bezelGrad.addColorStop(0, '#1e293b');
    bezelGrad.addColorStop(0.7, '#0f172a');
    bezelGrad.addColorStop(1, '#334155');
    ctx.beginPath();
    ctx.arc(cx, cy, outerRim, 0, Math.PI * 2);
    ctx.fillStyle = bezelGrad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.7)';
    ctx.stroke();

    // Sektor berputar
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.angle);

    items.forEach((text, i) => {
      const start = i * sliceAngle;
      const end = start + sliceAngle;
      const [lightCol, darkCol] = SECTOR_PALETTE[i % SECTOR_PALETTE.length];

      const sliceGrad = ctx.createRadialGradient(0, 0, 18, 0, 0, radius);
      sliceGrad.addColorStop(0, darkCol);
      sliceGrad.addColorStop(0.85, lightCol);
      sliceGrad.addColorStop(1, darkCol);

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = sliceGrad;
      ctx.fill();

      ctx.lineWidth = 1.8;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.stroke();

      // Label teks di dalam sektor
      ctx.save();
      ctx.rotate(start + sliceAngle / 2);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      const fontSize = items.length > 8 ? 11 : items.length > 5 ? 12 : 13;
      ctx.font = `800 ${fontSize}px system-ui, -apple-system, sans-serif`;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 1;
      ctx.fillStyle = '#ffffff';
      const maxLen = items.length > 8 ? 16 : 20;
      const label = text.length > maxLen ? `${text.slice(0, maxLen - 1)}…` : text;
      ctx.fillText(label, radius - 14, 0);
      ctx.restore();
    });

    // Pin/lampu kecil di setiap batas sektor pada bezel luar
    for (let i = 0; i < items.length; i += 1) {
      const pegAngle = i * sliceAngle;
      const px = Math.cos(pegAngle) * (radius + 6);
      const py = Math.sin(pegAngle) * (radius + 6);
      ctx.beginPath();
      ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#ffffff';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)';
      ctx.stroke();
    }

    ctx.restore();

    // Ring kilau dalam
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
    ctx.stroke();

    // Hub tengah metalik emas
    const hubGrad = ctx.createRadialGradient(cx - 5, cy - 5, 3, cx, cy, 24);
    hubGrad.addColorStop(0, '#fef08a');
    hubGrad.addColorStop(0.55, '#fbbf24');
    hubGrad.addColorStop(1, '#b45309');

    ctx.beginPath();
    ctx.arc(cx, cy, 23, 0, Math.PI * 2);
    ctx.fillStyle = hubGrad;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();

    // Penunjuk (pointer) di jam 12 dengan efek pantulan ringan saat berputar
    ctx.save();
    ctx.translate(cx, 12);
    ctx.rotate(this.pointerKick);

    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;

    ctx.beginPath();
    ctx.moveTo(-13, -6);
    ctx.lineTo(13, -6);
    ctx.lineTo(0, 22);
    ctx.closePath();

    const ptrGrad = ctx.createLinearGradient(0, -6, 0, 22);
    ptrGrad.addColorStop(0, '#ffffff');
    ptrGrad.addColorStop(0.4, '#fef08a');
    ptrGrad.addColorStop(1, '#ef4444');
    ctx.fillStyle = ptrGrad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Memutar roda menuju index hukuman yang sudah ditentukan server.
   */
  spinToIndex(targetIndex, durationMs = 4500) {
    if (this.isSpinning) return Promise.resolve();
    this.isSpinning = true;

    const total = Math.max(2, this.punishments.length);
    const sliceAngle = (Math.PI * 2) / total;

    // Pointer berada di -PI/2 (atas). Hitung sudut agar tengah sektor target berhenti di -PI/2.
    const sectorCenter = targetIndex * sliceAngle + sliceAngle / 2;
    const targetMod = ((-Math.PI / 2 - sectorCenter) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const currentMod = ((this.angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const delta = (targetMod - currentMod + Math.PI * 2) % (Math.PI * 2);
    const extraSpins = 6 * Math.PI * 2;

    const startAngle = this.angle;
    const finalAngle = startAngle + extraSpins + delta;
    const startTime = performance.now();
    let lastSector = -1;

    return new Promise((resolve) => {
      const frame = (now) => {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / durationMs);
        // Ease out quartic
        const eased = 1 - Math.pow(1 - t, 4);
        this.angle = startAngle + (finalAngle - startAngle) * eased;

        const currentSector = Math.floor(
          (((-Math.PI / 2 - this.angle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2)) / sliceAngle
        );
        if (currentSector !== lastSector) {
          lastSector = currentSector;
          this.pointerKick = -0.22;
          soundFX.wheelTick();
        } else {
          this.pointerKick *= 0.82;
        }

        this.draw();

        if (t < 1) {
          requestAnimationFrame(frame);
        } else {
          this.pointerKick = 0;
          this.draw();
          this.isSpinning = false;
          resolve();
        }
      };
      requestAnimationFrame(frame);
    });
  }
}
