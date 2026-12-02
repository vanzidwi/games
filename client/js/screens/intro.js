import { soundFX } from '../utils/sound.js';

export function renderIntroScreen(container, { onEnter }) {
  container.innerHTML = `
    <div id="intro-overlay" class="intro-overlay">
      <div class="intro-vignette"></div>
      <div class="intro-scanbeam"></div>

      <header class="intro-topbar">
        <div class="intro-live-badge">
          <span class="intro-live-dot"></span>
          <span>ON AIR · STUDIO 01</span>
          <span class="intro-eq" aria-hidden="true">
            <i></i><i></i><i></i><i></i>
          </span>
        </div>
        <span class="intro-mode-tag">3D PARTY SHOW</span>
      </header>

      <div class="intro-center-stage">
        <div class="intro-kicker">INTEROGASI STREAMER &amp; VIEWER</div>
        <h1 class="intro-title">
          <span class="intro-word-top">TANYA</span>
          <span class="intro-word-bot">JAWAB!</span>
        </h1>
        <p class="intro-tagline">"Gua Cuma Bisa Jawab YA dan TIDAK"</p>

        <div class="intro-vs-pills">
          <span class="intro-pill-yes">✔ YA</span>
          <span class="intro-pill-sep">ATAU</span>
          <span class="intro-pill-no">✕ TIDAK</span>
        </div>
      </div>

      <footer class="intro-bottom-dock">
        <button id="btn-intro-play" class="btn-intro-play" type="button">
          <span class="btn-intro-shimmer"></span>
          <span class="btn-intro-label">▶ MAINKAN SEKARANG</span>
        </button>
        <p class="intro-meta-note">👑 1 Host · 🎮 5 Player · 📊 Poling Penonton &amp; Roda Hukuman</p>
      </footer>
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
    }, 320);
  };

  playBtn.addEventListener('click', handleEnter);

  return {
    dispose: () => {
      playBtn.removeEventListener('click', handleEnter);
    }
  };
}
