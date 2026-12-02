import { soundFX } from '../utils/sound.js';

export function renderIntroScreen(container, { onEnter }) {
  container.innerHTML = `
    <div id="intro-overlay" class="intro-overlay">
      <div class="intro-card">
        <div class="intro-live-badge">
          <span class="intro-live-dot"></span>
          <span>LIVE STUDIO</span>
        </div>

        <h1 class="intro-title">
          TANYA <span>JAWAB!</span>
        </h1>
        <p class="intro-tagline">"Gua Cuma Bisa Jawab YA dan TIDAK"</p>

        <div class="intro-chips">
          <span class="intro-chip">👑 1 Host</span>
          <span class="intro-chip">🎮 5 Player</span>
          <span class="intro-chip">👁️ Poling Penonton</span>
        </div>

        <button id="btn-intro-play" class="btn-intro-play" type="button">
          ▶ MAINKAN SEKARANG
        </button>
      </div>
    </div>
  `;

  const overlayEl = container.querySelector('#intro-overlay');
  const playBtn = container.querySelector('#btn-intro-play');
  let entered = false;

  const handleEnter = () => {
    if (entered) return;
    entered = true;
    playBtn.disabled = true;
    soundFX.startBgm();
    soundFX.click();
    overlayEl.classList.add('is-leaving');
    setTimeout(() => {
      onEnter?.();
    }, 280);
  };

  playBtn.addEventListener('click', handleEnter);

  return {
    dispose: () => {
      playBtn.removeEventListener('click', handleEnter);
    }
  };
}
