import { ENABLE_RECORD_MODE, ENABLE_TEST_BOTS, GRAPHICS_QUALITY } from '@shared/constants.js';
import { SOCKET_EVENTS } from '@shared/event-names.js';
import { socketClient } from '../socket.js';
import { settingsManager } from '../utils/settings.js';
import { soundFX } from '../utils/sound.js';

export function renderMainMenu(container, { onNavigate, socket, stage, onRoomEntered, recordController }) {
  const cfg = settingsManager.get();

  container.innerHTML = `
    <div class="menu-overlay menu-minimal">
      <header class="menu-topbar">
        <div id="menu-conn-status" class="conn-pill ${socket?.connected ? 'is-online' : 'is-connecting'}">
          <span class="conn-dot"></span>
          <span class="conn-text">${socket?.connected ? 'Online' : 'Menghubungkan...'}</span>
        </div>

        <div class="topbar-actions">
          ${
            ENABLE_RECORD_MODE
              ? `<button id="btn-record-mode" class="btn-topbar-icon" type="button" title="Mode Record Promo">🎬</button>`
              : ''
          }
          <button id="btn-how-to-play" class="btn-topbar-icon" type="button" title="Cara Main">
            📖 Aturan
          </button>
          <button id="btn-quick-mute" class="btn-topbar-icon" type="button" title="Suara On/Off">
            ${cfg.soundEnabled ? '🔊' : '🔇'}
          </button>
          <button id="btn-settings" class="btn-topbar-icon" type="button" title="Pengaturan">
            ⚙️
          </button>
        </div>
      </header>

      <div class="menu-title-header">
        <h1 class="minimal-title">
          TANYA <span>JAWAB!</span>
        </h1>
        <p class="minimal-tagline">"Gua Cuma Bisa Jawab YA dan TIDAK"</p>
      </div>

      <div class="menu-spacer"></div>

      ${
        ENABLE_TEST_BOTS
          ? `
            <div class="menu-bottom-dock">
              <button id="btn-test-player" class="btn-dock btn-ghost" style="width:100%;padding:9px;font-size:0.82rem;" type="button">🤖 Test Jadi Player (Lawan Bot Host)</button>
              <button id="btn-test-spectator" class="btn-dock btn-ghost" style="width:100%;margin-top:6px;padding:9px;font-size:0.82rem;" type="button">👁️ Test Jadi Penonton (Tonton Bot Main)</button>
            </div>
          `
          : ''
      }

      <a
        href="https://saweria.co/vanzidwi"
        target="_blank"
        rel="noopener noreferrer"
        class="saweria-pill"
      >
        <span>☕</span>
        <span>Bisa kali sawer developer <strong>via saweria</strong></span>
      </a>

      <!-- Modal Cara Main -->
      <div id="howto-modal" class="modal-backdrop hidden" role="dialog" aria-modal="true">
        <div class="modal-card modal-studio">
          <div class="modal-header">
            <div class="modal-title-wrap">
              <span class="modal-kicker">📖 PANDUAN STUDIO</span>
              <h2>Cara Bermain</h2>
            </div>
            <button id="btn-close-howto" class="btn-modal-close" type="button" aria-label="Tutup">✕</button>
          </div>

          <div class="howto-timeline">
            <div class="rule-step step-gold">
              <div class="rule-badge">01</div>
              <div class="rule-body">
                <strong>👑 1 Host, 5 Player &amp; Penonton</strong>
                <p>Host duduk di singgasana tengah, 5 Player melingkar di arena, plus Penonton untuk poling &amp; reaksi emoji (😊).</p>
              </div>
            </div>

            <div class="rule-step step-cyan">
              <div class="rule-badge">02</div>
              <div class="rule-body">
                <strong>⏱️ 2 Ronde · 10 Giliran</strong>
                <p>Tiap Player mendapat 2 kesempatan bertanya (maks. 60 detik) dengan pertanyaan tertutup <b>YA / TIDAK</b>.</p>
              </div>
            </div>

            <div class="rule-step step-emerald">
              <div class="rule-badge">03</div>
              <div class="rule-body">
                <strong>🎯 Jawaban Host &amp; Tolak Pertanyaan</strong>
                <p>Host memilih <b>YA</b>, <b>TIDAK</b>, atau <b>GAK BISA JAWAB</b>. Jika bukan pertanyaan Ya/Tidak, Host bisa klik <b>Tolak Pertanyaan</b> tanpa mengurangi jatah skip.</p>
              </div>
            </div>

            <div class="rule-step step-purple">
              <div class="rule-badge">04</div>
              <div class="rule-body">
                <strong>📊 Poling Penonton (5 Detik)</strong>
                <p>Setelah Host menjawab YA/TIDAK, Penonton menilai <b>Jujur</b> atau <b>Bohong</b>. Saat Host menolak pertanyaan dan ada Penonton, Penonton vote <b>Setuju / Tidak Setuju</b>—jika lebih banyak <b>Tidak Setuju</b>, Host tetap wajib menjawab.</p>
              </div>
            </div>

            <div class="rule-step step-rose">
              <div class="rule-badge">05</div>
              <div class="rule-body">
                <strong>🎡 Menang &amp; Roda Hukuman</strong>
                <p>Pakai <b>GAK BISA JAWAB 2×</b> = langsung kalah. Selesai 10 giliran: <b>Jujur ≥ Bohong</b> Host menang, <b>Bohong &gt; Jujur</b> Host kalah &amp; memutar <b>Roda Hukuman</b> (tanpa poling, cukup GAK BISA JAWAB &lt; 2×).</p>
              </div>
            </div>
          </div>

          <button id="btn-ok-howto" class="btn-studio-primary" type="button">🚀 Siap Main!</button>
        </div>
      </div>

      <!-- Modal Pengaturan -->
      <div id="settings-modal" class="modal-backdrop hidden" role="dialog" aria-modal="true">
        <div class="modal-card modal-studio">
          <div class="modal-header">
            <div class="modal-title-wrap">
              <span class="modal-kicker">🎛️ STUDIO CONTROL</span>
              <h2>Pengaturan</h2>
            </div>
            <button id="btn-close-settings" class="btn-modal-close" type="button" aria-label="Tutup">✕</button>
          </div>

          <div class="settings-section">
            <div class="settings-section-title">🔊 Audio &amp; Musik</div>
            <label class="studio-switch-row">
              <div>
                <strong>Efek Suara &amp; BGM</strong>
                <span>Musik latar dan efek studio</span>
              </div>
              <span class="studio-switch">
                <input id="set-sound-enabled" type="checkbox" ${cfg.soundEnabled ? 'checked' : ''} />
                <span class="studio-switch-track"></span>
              </span>
            </label>

            <div class="studio-slider-block">
              <div class="studio-slider-head">
                <label for="set-volume">Volume Utama</label>
                <span id="vol-label" class="studio-val-badge">${Math.round(cfg.volume * 100)}%</span>
              </div>
              <input id="set-volume" class="studio-range" type="range" min="0" max="1" step="0.05" value="${cfg.volume}" />
            </div>
          </div>

          <div class="settings-section">
            <div class="settings-section-title">🎨 Grafis &amp; Kamera</div>
            <div class="studio-gfx-block">
              <label for="set-graphics">Kualitas Grafis 3D</label>
              <div id="gfx-segment" class="studio-segment" role="group" aria-label="Kualitas Grafis">
                <button type="button" class="seg-btn ${cfg.graphicsQuality === GRAPHICS_QUALITY.LOW ? 'is-active' : ''}" data-gfx="${GRAPHICS_QUALITY.LOW}">
                  <strong>Low</strong>
                  <span>Hemat</span>
                </button>
                <button type="button" class="seg-btn ${cfg.graphicsQuality === GRAPHICS_QUALITY.MEDIUM ? 'is-active' : ''}" data-gfx="${GRAPHICS_QUALITY.MEDIUM}">
                  <strong>Medium</strong>
                  <span>Seimbang</span>
                </button>
                <button type="button" class="seg-btn ${cfg.graphicsQuality === GRAPHICS_QUALITY.HIGH ? 'is-active' : ''}" data-gfx="${GRAPHICS_QUALITY.HIGH}">
                  <strong>High</strong>
                  <span>Maksimal</span>
                </button>
              </div>
              <select id="set-graphics" class="hidden" aria-hidden="true">
                <option value="${GRAPHICS_QUALITY.LOW}" ${cfg.graphicsQuality === GRAPHICS_QUALITY.LOW ? 'selected' : ''}>Low</option>
                <option value="${GRAPHICS_QUALITY.MEDIUM}" ${cfg.graphicsQuality === GRAPHICS_QUALITY.MEDIUM ? 'selected' : ''}>Medium</option>
                <option value="${GRAPHICS_QUALITY.HIGH}" ${cfg.graphicsQuality === GRAPHICS_QUALITY.HIGH ? 'selected' : ''}>High</option>
              </select>
            </div>

            <div class="studio-slider-block">
              <div class="studio-slider-head">
                <label for="set-cam-sens">Sensitivitas Kamera</label>
                <span id="sens-label" class="studio-val-badge">${cfg.cameraSensitivity.toFixed(1)}x</span>
              </div>
              <input id="set-cam-sens" class="studio-range" type="range" min="0.4" max="2.0" step="0.1" value="${cfg.cameraSensitivity}" />
            </div>
          </div>

          <button id="btn-save-settings" class="btn-studio-primary" type="button">✔ Simpan &amp; Tutup</button>
        </div>
      </div>
    </div>
  `;

  stage?.speechOverlay?.showMenuRoleLabels({
    onSelectHost: () => {
      soundFX.click();
      onNavigate('create-room');
    },
    onSelectPlayer: () => {
      soundFX.click();
      onNavigate('join-room');
    },
    onSelectSpectator: () => {
      soundFX.click();
      onNavigate('join-room');
    }
  });

  const statusEl = container.querySelector('#menu-conn-status');
  const statusTextEl = statusEl?.querySelector('.conn-text');

  const setConnUI = (stateClass, label) => {
    if (!statusEl || !statusTextEl) return;
    statusEl.className = `conn-pill ${stateClass}`;
    statusTextEl.textContent = label;
  };

  const onConnect = () => setConnUI('is-online', 'Online');
  const onDisconnect = () => setConnUI('is-error', 'Terputus');
  const onConnectError = () => setConnUI('is-error', 'Gagal Terhubung');

  socket?.on('connect', onConnect);
  socket?.on('disconnect', onDisconnect);
  socket?.on('connect_error', onConnectError);

  const bindBtnSound = (btn) => {
    if (!btn) return;
    btn.addEventListener('mouseenter', () => soundFX.hover());
    btn.addEventListener('click', () => soundFX.click());
  };

  const recordModeBtn = container.querySelector('#btn-record-mode');
  const settingsBtn = container.querySelector('#btn-settings');
  const howToBtn = container.querySelector('#btn-how-to-play');
  const quickMuteBtn = container.querySelector('#btn-quick-mute');

  const settingsModal = container.querySelector('#settings-modal');
  const closeSettingsBtn = container.querySelector('#btn-close-settings');
  const saveSettingsBtn = container.querySelector('#btn-save-settings');

  const howtoModal = container.querySelector('#howto-modal');
  const closeHowtoBtn = container.querySelector('#btn-close-howto');
  const okHowtoBtn = container.querySelector('#btn-ok-howto');

  [
    recordModeBtn,
    settingsBtn,
    howToBtn,
    quickMuteBtn,
    closeSettingsBtn,
    saveSettingsBtn,
    closeHowtoBtn,
    okHowtoBtn
  ].forEach(bindBtnSound);

  const testSpectatorBtn = container.querySelector('#btn-test-spectator');
  if (testSpectatorBtn) {
    testSpectatorBtn.addEventListener('click', async () => {
      soundFX.click();
      testSpectatorBtn.disabled = true;
      testSpectatorBtn.textContent = 'Menyiapkan arena bot...';
      const res = await socketClient.emitAsync(SOCKET_EVENTS.TEST_JOIN_AS_SPECTATOR, {
        playerName: 'Penonton Test'
      });
      if (!res.ok) {
        testSpectatorBtn.disabled = false;
        testSpectatorBtn.textContent = '👁️ Test Jadi Penonton (Tonton Bot Main)';
        window.alert(res.error || 'Gagal memulai mode test penonton.');
        return;
      }
      socketClient.saveSession({
        roomCode: res.roomCode,
        role: res.role,
        slotIndex: res.slotIndex,
        sessionToken: res.sessionToken
      });
      onRoomEntered?.(res);
    });
  }

  const testPlayerBtn = container.querySelector('#btn-test-player');
  if (testPlayerBtn) {
    bindBtnSound(testPlayerBtn);
    testPlayerBtn.addEventListener('click', async () => {
      testPlayerBtn.disabled = true;
      const res = await socketClient.emitAsync(SOCKET_EVENTS.TEST_JOIN_AS_PLAYER, {
        playerName: 'Tester'
      });
      if (res.ok) {
        socketClient.saveSession({
          roomCode: res.roomCode,
          role: res.role,
          slotIndex: res.slotIndex,
          sessionToken: res.sessionToken
        });
        onRoomEntered?.(res);
      } else {
        testPlayerBtn.disabled = false;
        window.alert(res.error || 'Gagal memulai mode test player.');
      }
    });
  }

  recordModeBtn?.addEventListener('click', () => recordController?.open());
  settingsBtn.addEventListener('click', () => settingsModal.classList.remove('hidden'));
  closeSettingsBtn.addEventListener('click', () => settingsModal.classList.add('hidden'));
  saveSettingsBtn.addEventListener('click', () => settingsModal.classList.add('hidden'));

  howToBtn.addEventListener('click', () => howtoModal.classList.remove('hidden'));
  closeHowtoBtn.addEventListener('click', () => howtoModal.classList.add('hidden'));
  okHowtoBtn.addEventListener('click', () => howtoModal.classList.add('hidden'));

  const soundChk = container.querySelector('#set-sound-enabled');
  const volInput = container.querySelector('#set-volume');
  const volLabel = container.querySelector('#vol-label');
  const graphicsSelect = container.querySelector('#set-graphics');
  const sensInput = container.querySelector('#set-cam-sens');
  const sensLabel = container.querySelector('#sens-label');

  const syncMuteLabel = (enabled) => {
    quickMuteBtn.textContent = enabled ? '🔊' : '🔇';
  };

  quickMuteBtn.addEventListener('click', () => {
    const next = !settingsManager.get().soundEnabled;
    settingsManager.update({ soundEnabled: next });
    soundChk.checked = next;
    syncMuteLabel(next);
  });

  soundChk.addEventListener('change', () => {
    settingsManager.update({ soundEnabled: soundChk.checked });
    syncMuteLabel(soundChk.checked);
  });

  volInput.addEventListener('input', () => {
    const volume = Number(volInput.value);
    volLabel.textContent = `${Math.round(volume * 100)}%`;
    settingsManager.update({ volume });
  });

  const gfxButtons = Array.from(container.querySelectorAll('[data-gfx]'));
  gfxButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      soundFX.click();
      const val = btn.dataset.gfx;
      graphicsSelect.value = val;
      gfxButtons.forEach((b) => b.classList.toggle('is-active', b.dataset.gfx === val));
      settingsManager.update({ graphicsQuality: val });
    });
  });

  graphicsSelect.addEventListener('change', () => {
    settingsManager.update({ graphicsQuality: graphicsSelect.value });
  });

  sensInput.addEventListener('input', () => {
    const cameraSensitivity = Number(sensInput.value);
    sensLabel.textContent = `${cameraSensitivity.toFixed(1)}x`;
    settingsManager.update({ cameraSensitivity });
  });

  return {
    dispose: () => {
      stage?.speechOverlay?.hideMenuRoleLabels();
      socket?.off('connect', onConnect);
      socket?.off('disconnect', onDisconnect);
      socket?.off('connect_error', onConnectError);
    }
  };
}
