import { GAME_CONFIG } from '@shared/constants.js';
import { SOCKET_EVENTS } from '@shared/event-names.js';
import { socketClient } from '../socket.js';
import { soundFX } from '../utils/sound.js';

export function renderCreateRoom(container, { onNavigate, onRoomEntered }) {
  container.innerHTML = `
    <div class="menu-overlay menu-minimal studio-screen-scrim">
      <header class="menu-topbar">
        <button id="btn-back" class="btn-topbar-icon" type="button">← Kembali</button>
        <div class="conn-pill is-online"><span>👑 Mode Host</span></div>
      </header>

      <div class="menu-title-header">
        <h2 class="minimal-title" style="font-size: clamp(1.6rem, 5vw, 2.3rem);">
          BUAT <span>ROOM</span>
        </h2>
        <p class="minimal-tagline">Anda akan memimpin meja sebagai Host</p>
      </div>

      <div class="menu-spacer"></div>

      <form id="create-room-form" class="studio-floating-form" novalidate>
        <div class="floating-pill-field is-gold">
          <span class="field-icon" aria-hidden="true">👑</span>
          <input
            id="host-name"
            type="text"
            maxlength="${GAME_CONFIG.MAX_NAME_LENGTH}"
            placeholder="Masukkan nama Host..."
            required
            autocomplete="off"
          />
        </div>

        <p id="create-error" class="floating-error hidden"></p>

        <button id="btn-submit-create" class="btn-floating-pill btn-pill-gold" type="submit">
          <span>👑</span>
          <span>BUKA MEJA HOST</span>
        </button>
      </form>
    </div>
  `;

  const form = container.querySelector('#create-room-form');
  const backBtn = container.querySelector('#btn-back');
  const nameInput = container.querySelector('#host-name');
  const errorEl = container.querySelector('#create-error');
  const submitBtn = container.querySelector('#btn-submit-create');

  backBtn.addEventListener('click', () => {
    soundFX.click();
    onNavigate('main-menu');
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    soundFX.click();
    errorEl.classList.add('hidden');

    const hostName = nameInput.value.trim();
    if (!hostName) {
      errorEl.textContent = 'Nama Host wajib diisi.';
      errorEl.classList.remove('hidden');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Menyiapkan Meja...';

    const res = await socketClient.emitAsync(SOCKET_EVENTS.ROOM_CREATE, { hostName });
    if (!res.ok) {
      errorEl.textContent = res.error || 'Gagal membuat room.';
      errorEl.classList.remove('hidden');
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<span>👑</span><span>BUKA MEJA HOST</span>';
      return;
    }

    socketClient.saveSession({
      roomCode: res.roomCode,
      role: res.role,
      slotIndex: res.slotIndex,
      sessionToken: res.sessionToken,
      overlayToken: res.overlayToken
    });

    onRoomEntered(res);
  });
}
