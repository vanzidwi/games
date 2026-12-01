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
        <div class="modal-card modal-rich">
          <div class="modal-header">
            <h2>Cara Bermain</h2>
            <button id="btn-close-howto" class="btn-icon" type="button" aria-label="Tutup">✕</button>
          </div>
            <ul class="howto-list">
            <li><strong>1 Host, 5 Player &amp; Penonton:</strong> Host di singgasana tengah, 5 Player di sekeliling arena, plus Penonton untuk poling &amp; reaksi emoji (😊).</li>
            <li><strong>2 Ronde (10 Giliran):</strong> Tiap Player punya 2 kesempatan bertanya (maks. 60 detik) dengan pertanyaan tertutup <strong>YA / TIDAK</strong>.</li>
            <li><strong>Pilihan Host &amp; Tolak Pertanyaan:</strong> Host menjawab <strong>YA</strong>, <strong>TIDAK</strong>, atau <strong>GAK BISA JAWAB</strong>. Jika pertanyaan bukan Ya/Tidak, Host bisa klik <strong>Tolak Pertanyaan</strong> tanpa mengurangi jatah skip.</li>
            <li><strong>Poling Penonton (5 Detik):</strong> Setelah Host menjawab YA/TIDAK, Penonton menilai <strong>Jujur</strong> atau <strong>Bohong</strong>. Jika Host menolak pertanyaan saat ada Penonton, Penonton vote <strong>Setuju</strong> / <strong>Tidak Setuju</strong>—jika lebih banyak <strong>Tidak Setuju</strong>, Host tetap wajib menjawab (tanpa Penonton, penolakan langsung disetujui).</li>
            <li><strong>Menang &amp; Kalah:</strong> Pakai <strong>GAK BISA JAWAB 2×</strong> = langsung kalah. Selesai 10 giliran: <strong>Jujur ≥ Bohong</strong> Host menang, <strong>Bohong &gt; Jujur</strong> Host kalah &amp; memutar <strong>Roda Hukuman</strong> (tanpa poling, cukup GAK BISA JAWAB &lt; 2×).</li>
          </ul>
          <button id="btn-ok-howto" class="btn-menu btn-gold" type="button">Siap Main!</button>
        </div>
      </div>

      <!-- Modal Pengaturan -->
      <div id="settings-modal" class="modal-backdrop hidden" role="dialog" aria-modal="true">
        <div class="modal-card modal-rich">
          <div class="modal-header">
            <h2>Pengaturan</h2>
            <button id="btn-close-settings" class="btn-icon" type="button" aria-label="Tutup">✕</button>
          </div>

          <div class="form-group">
            <label class="toggle-row">
              <span>Efek Suara</span>
              <input id="set-sound-enabled" type="checkbox" ${cfg.soundEnabled ? 'checked' : ''} />
            </label>
          </div>

          <div class="form-group">
            <label for="set-volume">Volume Suara (<span id="vol-label">${Math.round(cfg.volume * 100)}%</span>)</label>
            <input id="set-volume" type="range" min="0" max="1" step="0.05" value="${cfg.volume}" />
          </div>

          <div class="form-group">
            <label for="set-graphics">Kualitas Grafis &amp; Resolusi</label>
            <select id="set-graphics">
              <option value="${GRAPHICS_QUALITY.LOW}" ${cfg.graphicsQuality === GRAPHICS_QUALITY.LOW ? 'selected' : ''}>Low (Hemat Baterai / HP Menengah)</option>
              <option value="${GRAPHICS_QUALITY.MEDIUM}" ${cfg.graphicsQuality === GRAPHICS_QUALITY.MEDIUM ? 'selected' : ''}>Medium (Seimbang)</option>
              <option value="${GRAPHICS_QUALITY.HIGH}" ${cfg.graphicsQuality === GRAPHICS_QUALITY.HIGH ? 'selected' : ''}>High (Maksimal / PC)</option>
            </select>
          </div>

          <div class="form-group">
            <label for="set-cam-sens">Sensitivitas Kamera (<span id="sens-label">${cfg.cameraSensitivity.toFixed(1)}x</span>)</label>
            <input id="set-cam-sens" type="range" min="0.4" max="2.0" step="0.1" value="${cfg.cameraSensitivity}" />
          </div>

          <button id="btn-save-settings" class="btn-menu btn-gold" type="button">Selesai</button>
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
