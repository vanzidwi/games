import {
  ANSWERS,
  CAMERA_PRESETS,
  GAME_CONFIG,
  GAME_STATES,
  POLL_OPTIONS,
  REACTION_EMOJIS,
  ROLES
} from '@shared/constants.js';
import { SOCKET_EVENTS } from '@shared/event-names.js';
import { socketClient } from '../socket.js';
import { escapeHtml } from '../utils/escape-html.js';
import { soundFX } from '../utils/sound.js';

export function renderGameplay(container, { session, initialState, stage }) {
  const isHost = session.role === ROLES.HOST;
  const isSpectatorRole = session.role === ROLES.SPECTATOR;
  let timerInterval = null;
  let latestState = initialState;
  let votedPollKey = null;
  let cameraMenuOpen = false;
  let reactionMenuOpen = false;

  container.innerHTML = `
    <div class="gameplay-hud">
      <div class="gp-top-wrap">
        <header class="gp-top-bar">
          <div class="gp-meta">
            <span id="gp-progress" class="pill">R1/2 · 1/10</span>
            <span id="gp-skip" class="pill pill-warn">LEWATI 0/${GAME_CONFIG.MAX_SKIPS}</span>
            <span id="gp-spectators" class="pill">👁️ 0</span>
          </div>

          <button id="btn-toggle-cam" class="btn-cam-toggle" type="button" title="Atur Kamera">
            📷 Kamera
          </button>
        </header>

        <div id="gp-camera-drawer" class="gp-camera-bar hidden">
          <button class="btn-cam active" data-preset="${CAMERA_PRESETS.FREE}" type="button">Free</button>
          <button class="btn-cam" data-preset="${CAMERA_PRESETS.OVERVIEW}" type="button">Overview</button>
          <button class="btn-cam" data-preset="${CAMERA_PRESETS.HOST_VIEW}" type="button">Host</button>
          <button class="btn-cam" data-preset="${CAMERA_PRESETS.PLAYER_VIEW}" type="button">Player</button>
          <button id="btn-reset-cam" class="btn-cam" type="button" title="Reset Kamera (R)">Reset</button>
        </div>

        <div id="gp-poll-bar" class="gp-poll-bar hidden">
          <div class="poll-header">
            <span id="poll-title" class="poll-title">📊 Poling Penonton</span>
            <span id="poll-total-label" class="poll-total">0 suara</span>
          </div>
          <p id="poll-desc" class="poll-desc hidden"></p>
          <div class="poll-track">
            <div id="poll-fill-honest" class="poll-fill honest" style="width: 50%"></div>
            <div id="poll-fill-lie" class="poll-fill lie" style="width: 50%"></div>
          </div>
          <div class="poll-labels">
            <span id="poll-honest-label" class="poll-pct honest">Jujur 0%</span>
            <span id="poll-lie-label" class="poll-pct lie">Bohong 0%</span>
          </div>
        </div>
      </div>

      <div id="gp-reaction-dock" class="reaction-wrap hidden">
        <div id="gp-reaction-list" class="reaction-dock hidden">
          ${REACTION_EMOJIS.map(
            (em) => `<button class="btn-reaction" data-reaction="${em}" type="button">${em}</button>`
          ).join('')}
        </div>
        <button id="btn-toggle-reactions" class="btn-reaction-toggle" type="button" title="Kirim Reaksi">
          😊
        </button>
      </div>

      <div id="host-pause-overlay" class="pause-overlay hidden">
        <div class="pause-card">
          <h2>HOST TERPUTUS</h2>
          <p>Menunggu Host kembali dalam <strong id="pause-countdown">60</strong> detik...</p>
        </div>
      </div>

      <div class="gp-bottom-stack">
        <div class="gp-bottom-notices">
          <div id="gp-turn-banner" class="gp-turn-banner">Memulai pertandingan...</div>
        </div>

        <footer id="gp-bottom-area" class="gp-bottom-area"></footer>
      </div>
    </div>
  `;

  const progressEl = container.querySelector('#gp-progress');
  const skipEl = container.querySelector('#gp-skip');
  const spectatorsEl = container.querySelector('#gp-spectators');
  const camToggleBtn = container.querySelector('#btn-toggle-cam');
  const camDrawer = container.querySelector('#gp-camera-drawer');
  const turnBannerEl = container.querySelector('#gp-turn-banner');
  const pollBarEl = container.querySelector('#gp-poll-bar');
  const pollTitleEl = container.querySelector('#poll-title');
  const pollDescEl = container.querySelector('#poll-desc');
  const pollHonestLabel = container.querySelector('#poll-honest-label');
  const pollLieLabel = container.querySelector('#poll-lie-label');
  const pollTotalLabel = container.querySelector('#poll-total-label');
  const pollFillHonest = container.querySelector('#poll-fill-honest');
  const pollFillLie = container.querySelector('#poll-fill-lie');
  const bottomArea = container.querySelector('#gp-bottom-area');
  const pauseOverlay = container.querySelector('#host-pause-overlay');
  const pauseCountdownEl = container.querySelector('#pause-countdown');
  const reactionDock = container.querySelector('#gp-reaction-dock');
  const reactionList = container.querySelector('#gp-reaction-list');
  const reactionToggleBtn = container.querySelector('#btn-toggle-reactions');

  reactionToggleBtn.addEventListener('click', () => {
    soundFX.click();
    reactionMenuOpen = !reactionMenuOpen;
    reactionList.classList.toggle('hidden', !reactionMenuOpen);
    reactionToggleBtn.classList.toggle('active', reactionMenuOpen);
    reactionToggleBtn.textContent = reactionMenuOpen ? '✕' : '😊';
  });

  reactionList.querySelectorAll('[data-reaction]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const emoji = btn.dataset.reaction;
      socketClient.emitAsync(SOCKET_EVENTS.REACTION_SEND, { emoji });
    });
  });

  camToggleBtn.addEventListener('click', () => {
    soundFX.click();
    cameraMenuOpen = !cameraMenuOpen;
    camDrawer.classList.toggle('hidden', !cameraMenuOpen);
    camToggleBtn.classList.toggle('active', cameraMenuOpen);
  });

  container.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      soundFX.click();
      container.querySelectorAll('[data-preset]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      stage.setCameraPreset(btn.dataset.preset);
    });
  });

  container.querySelector('#btn-reset-cam').addEventListener('click', () => {
    soundFX.click();
    stage.resetCamera();
  });

  const renderPollBar = (state) => {
    const poll = state.gameProgress?.poll;
    const isRejectPoll = poll?.mode === 'REJECT';
    const total = poll?.totalVotes || 0;
    const shouldShow = poll && poll.active && (isRejectPoll || total > 0 || isSpectatorRole);
    if (!shouldShow) {
      pollBarEl.classList.add('hidden');
      return;
    }
    pollBarEl.classList.remove('hidden');
    const firstPct = total ? Math.round((poll.honestCount / total) * 100) : 50;
    const secondPct = total ? 100 - firstPct : 50;

    if (isRejectPoll) {
      pollTitleEl.textContent = '🚫 Poling Penolakan';
      pollDescEl.textContent = `${state.host?.name || 'Host'} menolak pertanyaan karena pertanyaan tidak bisa dijawab dengan YA maupun TIDAK.`;
      pollDescEl.classList.remove('hidden');
      pollHonestLabel.textContent = `Setuju ${total ? `${firstPct}%` : '0%'}`;
      pollLieLabel.textContent = `Tidak Setuju ${total ? `${secondPct}%` : '0%'}`;
    } else {
      pollTitleEl.textContent = '📊 Poling Penonton';
      pollDescEl.classList.add('hidden');
      pollHonestLabel.textContent = `Jujur ${total ? `${firstPct}%` : '0%'}`;
      pollLieLabel.textContent = `Bohong ${total ? `${secondPct}%` : '0%'}`;
    }

    pollTotalLabel.textContent = `${total} suara`;
    pollFillHonest.style.width = `${firstPct}%`;
    pollFillLie.style.width = `${secondPct}%`;
  };

  const renderHostControls = (state) => {
    const gp = state.gameProgress;
    const isRejectPollActive = gp.poll?.active && gp.poll?.mode === 'REJECT';
    const canAnswer =
      state.state === GAME_STATES.ANSWERING &&
      !state.pausedByHostDisconnect &&
      !isRejectPollActive;
    const canReject = canAnswer && !gp.rejectBlocked;

    bottomArea.innerHTML = `
      <div class="host-answer-dock">
        <div class="host-answer-bar">
          <button id="btn-ans-yes" class="btn-answer btn-yes" type="button" ${canAnswer ? '' : 'disabled'}>
            <span class="ans-icon">✔</span>
            <span>YA</span>
          </button>
          <button id="btn-ans-no" class="btn-answer btn-no" type="button" ${canAnswer ? '' : 'disabled'}>
            <span class="ans-icon">✕</span>
            <span>TIDAK</span>
          </button>
          <button id="btn-ans-skip" class="btn-answer btn-skip" type="button" ${canAnswer ? '' : 'disabled'}>
            <span>GAK BISA JAWAB</span>
          </button>
        </div>
        <button id="btn-ans-reject" class="btn-reject-question" type="button" ${canReject ? '' : 'disabled'}>
          ${
            isRejectPollActive
              ? '⏳ Menunggu hasil poling penolakan penonton...'
              : gp.rejectBlocked
                ? '🚫 Penolakan Ditolak Penonton — Wajib Dijawab'
                : '🚫 Tolak Pertanyaan (Bukan Ya / Tidak)'
          }
        </button>
      </div>
    `;

    const lockAndSend = async (answer) => {
      bottomArea.querySelectorAll('button').forEach((b) => (b.disabled = true));
      soundFX.click();
      await socketClient.emitAsync(SOCKET_EVENTS.ANSWER_SUBMIT, { answer });
    };

    bottomArea.querySelector('#btn-ans-yes')?.addEventListener('click', () => lockAndSend(ANSWERS.YES));
    bottomArea.querySelector('#btn-ans-no')?.addEventListener('click', () => lockAndSend(ANSWERS.NO));
    bottomArea.querySelector('#btn-ans-skip')?.addEventListener('click', () => lockAndSend(ANSWERS.SKIP));
    bottomArea.querySelector('#btn-ans-reject')?.addEventListener('click', () => lockAndSend(ANSWERS.REJECT));
  };

  const renderSpectatorControls = (state) => {
    const gp = state.gameProgress;
    const poll = gp.poll;
    const pollMode = poll?.mode || 'ANSWER';
    const pollKey = `${gp.turnNumber}:${pollMode}`;
    const alreadyVoted = votedPollKey === pollKey;

    if (state.state === GAME_STATES.ANSWERING && poll?.active) {
      const isRejectPoll = pollMode === 'REJECT';
      const titleText = isRejectPoll
        ? alreadyVoted
          ? '✔ Suara tercatat · Menunggu hasil poling...'
          : `${escapeHtml(state.host?.name || 'Host')} menolak pertanyaan karena tidak bisa dijawab YA / TIDAK:`
        : alreadyVoted
          ? '✔ Suara tercatat · Menunggu Host...'
          : 'Menurutmu, Host akan:';

      const firstLabel = isRejectPoll ? 'Setuju' : 'Jujur';
      const secondLabel = isRejectPoll ? 'Tidak Setuju' : 'Bohong';
      const firstOption = isRejectPoll ? POLL_OPTIONS.AGREE : POLL_OPTIONS.HONEST;
      const secondOption = isRejectPoll ? POLL_OPTIONS.DISAGREE : POLL_OPTIONS.LIE;

      bottomArea.innerHTML = `
        <div class="spectator-poll-box">
          <div class="sp-title">${titleText}</div>
          <div class="spectator-vote-row">
            <button id="btn-vote-honest" class="btn-vote btn-vote-honest" type="button" ${alreadyVoted ? 'disabled' : ''}>
              <span class="vote-icon">✔</span>
              <span>${firstLabel}</span>
            </button>
            <button id="btn-vote-lie" class="btn-vote btn-vote-lie" type="button" ${alreadyVoted ? 'disabled' : ''}>
              <span class="vote-icon">✕</span>
              <span>${secondLabel}</span>
            </button>
          </div>
        </div>
      `;

      const sendVote = async (option) => {
        bottomArea.querySelectorAll('button').forEach((b) => (b.disabled = true));
        soundFX.click();
        const res = await socketClient.emitAsync(SOCKET_EVENTS.POLL_VOTE, { option });
        if (res.ok) {
          votedPollKey = pollKey;
          renderSpectatorControls(latestState);
        }
      };

      bottomArea.querySelector('#btn-vote-honest')?.addEventListener('click', () =>
        sendVote(firstOption)
      );
      bottomArea.querySelector('#btn-vote-lie')?.addEventListener('click', () =>
        sendVote(secondOption)
      );
      return;
    }

    bottomArea.innerHTML = `
      <div class="status-pill-bar">
        👁️ <strong>Mode Penonton</strong> — Menunggu pertanyaan...
      </div>
    `;
  };

  const renderPlayerControls = (state) => {
    const me = state.players.find((p) => p.slotIndex === session.slotIndex);
    if (isSpectatorRole || me?.spectatorOnly) {
      reactionDock.classList.remove('hidden');
      renderSpectatorControls(state);
      return;
    }
    reactionDock.classList.add('hidden');

    const isMyTurn = state.gameProgress.activeSlot === session.slotIndex;
    const activePlayer = state.players.find((p) => p.slotIndex === state.gameProgress.activeSlot);
    const activeName = activePlayer?.name || '-';

    if (isMyTurn && state.state === GAME_STATES.ASKING && !state.pausedByHostDisconnect) {
      if (!bottomArea.querySelector('#question-input')) {
        bottomArea.innerHTML = `
          <form id="question-form" class="player-question-dock">
            <div class="pq-meta-row">
              <span class="pq-badge">✨ Giliran Anda Bertanya</span>
              <div class="pq-meta-right">
                <span id="pq-char-count" class="char-count">0/${GAME_CONFIG.MAX_QUESTION_LENGTH}</span>
                <span id="pq-timer" class="pq-timer">60s</span>
              </div>
            </div>
            <div class="pq-input-row">
              <textarea
                id="question-input"
                maxlength="${GAME_CONFIG.MAX_QUESTION_LENGTH}"
                rows="1"
                placeholder="Pertanyaan Ya/Tidak (cth: Apakah kamu pernah...?)"
                required
              ></textarea>
              <button id="btn-send-question" class="btn-send-pill" type="submit">
                KIRIM →
              </button>
            </div>
            <p id="pq-warn" class="pq-warn hidden"></p>
            <p id="pq-error" class="error-text hidden" style="margin-top:6px;margin-bottom:0;"></p>
          </form>
        `;

        const form = bottomArea.querySelector('#question-form');
        const textarea = bottomArea.querySelector('#question-input');
        const charCount = bottomArea.querySelector('#pq-char-count');
        const sendBtn = bottomArea.querySelector('#btn-send-question');
        const warnEl = bottomArea.querySelector('#pq-warn');
        const errEl = bottomArea.querySelector('#pq-error');
        const openQuestionPattern =
          /^(siapa|kapan|dimana|di mana|kemana|ke mana|dari mana|kenapa|mengapa|bagaimana|gimana|berapa|apa saja|apa sih|apa yang|sebutkan|jelaskan|ceritakan)\b/i;

        textarea.addEventListener('input', () => {
          charCount.textContent = `${textarea.value.length}/${GAME_CONFIG.MAX_QUESTION_LENGTH}`;
          textarea.style.height = 'auto';
          textarea.style.height = `${Math.min(88, textarea.scrollHeight)}px`;

          const trimmed = textarea.value.trim();
          if (openQuestionPattern.test(trimmed)) {
            warnEl.textContent = '⚠️ Pertanyaan terlihat terbuka — gunakan format yang bisa dijawab YA atau TIDAK.';
            warnEl.classList.remove('hidden');
          } else {
            warnEl.classList.add('hidden');
          }
        });

        textarea.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            form.requestSubmit();
          }
        });

        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          errEl.classList.add('hidden');
          const question = textarea.value.trim();
          if (!question) {
            errEl.textContent = 'Pertanyaan tidak boleh kosong.';
            errEl.classList.remove('hidden');
            return;
          }
          soundFX.click();
          sendBtn.disabled = true;
          sendBtn.textContent = '...';

          const res = await socketClient.emitAsync(SOCKET_EVENTS.QUESTION_SUBMIT, { question });
          if (!res.ok) {
            errEl.textContent = res.error || 'Gagal mengirim pertanyaan.';
            errEl.classList.remove('hidden');
            sendBtn.disabled = false;
            sendBtn.textContent = 'KIRIM →';
          }
        });
      }
      return;
    }

    if (isMyTurn && state.state === GAME_STATES.ANSWERING) {
      bottomArea.innerHTML = `
        <div class="status-pill-bar">
          Pertanyaan terkirim! <strong>Menunggu Host...</strong>
        </div>
      `;
      return;
    }

    bottomArea.innerHTML = `
      <div class="status-pill-bar">
        ${
          state.state === GAME_STATES.ANSWERING
            ? `<strong>${escapeHtml(activeName)}</strong> bertanya — Menunggu Host...`
            : `Giliran: <strong>${escapeHtml(activeName)}</strong>`
        }
      </div>
    `;
  };

  const updateTimers = () => {
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      const pqTimer = container.querySelector('#pq-timer');
      if (pqTimer && latestState.gameProgress?.questionDeadline) {
        const sec = Math.max(
          0,
          Math.ceil((latestState.gameProgress.questionDeadline - Date.now()) / 1000)
        );
        pqTimer.textContent = `${sec}s`;
        pqTimer.classList.toggle('is-urgent', sec <= 10);
      }
      if (latestState.pausedByHostDisconnect && latestState.hostDisconnectDeadline) {
        const sec = Math.max(
          0,
          Math.ceil((latestState.hostDisconnectDeadline - Date.now()) / 1000)
        );
        pauseCountdownEl.textContent = String(sec);
      }
    }, 250);
  };
  updateTimers();

  const updateUI = (state) => {
    latestState = state;
    const gp = state.gameProgress;

    progressEl.textContent = `R${gp.round}/${gp.totalRounds} · ${gp.turnNumber}/${gp.totalQuestions}`;
    skipEl.textContent = `LEWATI ${gp.skipCount}/${gp.maxSkips}`;
    skipEl.className = `pill ${gp.skipCount >= 1 ? 'pill-danger' : 'pill-warn'}`;
    spectatorsEl.textContent = `👁️ ${state.spectatorCount || 0}`;

    const activePlayer = state.players.find((p) => p.slotIndex === gp.activeSlot);
    const activeName = activePlayer?.name || '-';
    turnBannerEl.textContent =
      state.state === GAME_STATES.ANSWERING
        ? `${activeName} → ${state.host.name}`
        : `Giliran ${activeName} bertanya...`;

    renderPollBar(state);

    if (state.pausedByHostDisconnect) {
      pauseOverlay.classList.remove('hidden');
    } else {
      pauseOverlay.classList.add('hidden');
    }

    if (isHost) {
      renderHostControls(state);
    } else {
      renderPlayerControls(state);
    }
  };

  updateUI(initialState);

  return {
    updateUI,
    dispose: () => {
      if (timerInterval) clearInterval(timerInterval);
    }
  };
}
