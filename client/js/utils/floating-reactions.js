/**
 * Memunculkan emoji reaksi yang melayang naik di atas panggung 3D.
 */
export function spawnFloatingReaction(emoji) {
  const layer = document.getElementById('speech-layer') || document.body;
  if (!layer || !emoji) return;

  // Batasi jumlah DOM aktif agar tetap ringan di HP
  const existing = layer.querySelectorAll('.floating-reaction');
  if (existing.length > 25) {
    existing[0].remove();
  }

  const el = document.createElement('span');
  el.className = 'floating-reaction';
  el.textContent = emoji;

  const leftPct = 10 + Math.random() * 80;
  const swayPx = (Math.random() - 0.5) * 70;
  const scale = (0.95 + Math.random() * 0.4).toFixed(2);
  const durMs = 2100 + Math.floor(Math.random() * 600);

  el.style.left = `${leftPct.toFixed(1)}%`;
  el.style.setProperty('--sway', `${swayPx.toFixed(0)}px`);
  el.style.setProperty('--scale', scale);
  el.style.animationDuration = `${durMs}ms`;

  layer.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, durMs + 100);
}
