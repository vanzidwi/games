import { ANSWERS, GAME_STATES, ROLES } from '@shared/constants.js';
import { SOCKET_EVENTS } from '@shared/event-names.js';
import { PunishmentWheel } from '../gameplay/punishment-wheel.js';
import { socketClient } from '../socket.js';
import { escapeHtml } from '../utils/escape-html.js';
import { soundFX } from '../utils/sound.js';

function renderStatsStrip(initialState, history = []) {
  let yesCount = 0;
  let noCount = 0;
  let totalVotes = 0;
  let totalHonest = 0;

  for (const item of history) {
    if (item.answer === ANSWERS.YES) yesCount += 1;
    else if (item.answer === ANSWERS.NO) noCount += 1;
    if (item.poll?.totalVotes > 0) {
      totalVotes += item.poll.totalVotes;
      totalHonest += item.poll.honestCount || 0;
    }
  }

  const skipCount = initialState.gameProgress?.skipCount ?? 0;
  const maxSkips = initialState.gameProgress?.maxSkips ?? 2;
  const thirdLabel = totalVotes > 0 ? 'KEJUJURAN' : 'PERTANYAAN';
  const thirdValue =
    totalVotes > 0 ? `${Math.round((totalHonest / totalVotes) * 100)}%` : `${history.length}`;

  return `
    <div class="stat-strip">
      <div class="stat-pill">
        <span class="stat-label">YA / TIDAK</span>
        <strong class="stat-val">${yesCount} <span class="stat-sep">/</span> ${noCount}</strong>
      </div>
      <div class="stat-pill">
        <span class="stat-label">LEWATI</span>
        <strong class="stat-val">${skipCount}<span class="stat-sep">/${maxSkips}</span></strong>
      </div>
      <div class="stat-pill">
        <span class="stat-label">${thirdLabel}</span>
        <strong class="stat-val stat-accent">${thirdValue}</strong>
      </div>
    </div>
  `;
}

function renderRecapHtml(history = []) {
  if (!history.length) return '';

  const itemsHtml = history
    .map((item) => {
      const ansType =
        item.answer === ANSWERS.YES
          ? 'yes'
          : item.answer === ANSWERS.NO
            ? 'no'
            : 'skip';

      const total = item.poll?.totalVotes || 0;
      let pollHtml = '';
      if (total > 0) {
        const honestPct = Math.round((item.poll.honestCount / total) * 100);
        const liePct = 100 - honestPct;
        pollHtml = `
          <div class="recap-poll-wrap">
            <div class="recap-poll-bar">
              <div class="recap-poll-fill" style="width:${honestPct}%"></div>
            </div>
            <div class="recap-poll-meta">Jujur ${honestPct}% · Bohong ${liePct}% (${total})</div>
          </div>
        `;
      }

      return `
        <li class="recap-item recap-${ansType}">
          <div class="recap-top">
            <span class="recap-player">#${item.turnNumber} · ${escapeHtml(item.playerName)}</span>
            <span class="recap-ans ans-${ansType}">${escapeHtml(item.answer)}</span>
          </div>
          <div class="recap-q">${escapeHtml(item.question)}</div>
          ${pollHtml}
        </li>
      `;
    })
    .join('');

  return `
    <div class="recap-box">
      <div class="recap-header">
        <span class="recap-title">Rekap Pertanyaan & Polling</span>
        <span class="recap-count">${history.length} giliran</span>
      </div>
      <ul class="recap-list">${itemsHtml}</ul>
    </div>
  `;
}

function createConfettiHtml() {
  const colors = ['#fbbf24', '#34d399', '#38bdf8', '#f472b6', '#a78bfa'];
  let html = '';
  for (let i = 0; i < 24; i += 1) {
    const left = ((i * 37) % 96) + 2;
    const delay = ((i * 0.11) % 1.1).toFixed(2);
    const dur = (1.9 + ((i * 0.17) % 1.0)).toFixed(2);
    const color = colors[i % colors.length];
    html += `<span class="confetti-piece" style="left:${left}%;animation-delay:${delay}s;animation-duration:${dur}s;background:${color};"></span>`;
  }
  return html;
}

function showEndgameIntro(container, { hostWon, isHost, hostName, lostByPoll }, onDone) {
  let badge = '';
  let title = '';
  let sub = '';

  if (hostWon) {
    badge = isHost ? '👑 VICTORY' : '👑 HOST MENANG';
    title = isHost ? 'KAMU MENANG!' : 'HOST BERTAHAN!';
    sub = `${escapeHtml(hostName)} lolos dari Roda Hukuman`;
  } else {
    badge = isHost ? '💀 HOST KALAH' : '🎉 PLAYER MENANG!';
    title = isHost ? 'SAATNYA HUKUMAN!' : 'HOST TUMBANG!';
    if (lostByPoll) {
      sub = 'Polling penonton: Bohong lebih banyak!';
    } else {
      sub = isHost ? 'Batas LEWATI 2/2 tercapai' : 'Host siap menerima Roda Hukuman!';
    }
  }

  const introEl = document.createElement('div');
  introEl.className = `endgame-intro-overlay ${hostWon ? 'intro-win' : 'intro-lose'}`;
  introEl.innerHTML = `
    <div class="confetti-layer">${createConfettiHtml()}</div>
    <div class="endgame-banner">
      <div class="endgame-badge">${badge}</div>
      <h1 class="endgame-title">${title}</h1>
      <p class="endgame-sub">${sub}</p>
    </div>
  `;
  container.appendChild(introEl);

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    introEl.classList.add('is-fading');
    setTimeout(() => {
      introEl.remove();
      onDone();
    }, 320);
  };

  introEl.addEventListener('click', finish);
  const timer = setTimeout(finish, 2600);
  return () => clearTimeout(timer);
}

export function renderResultScreen(container, { session, initialState, stage, onExitToMenu }) {
  const isHost = session.role === ROLES.HOST;
  const hostWon =
    initialState.state === GAME_STATES.HOST_WON || initialState.state === GAME_STATES.FINISHED;
  const history = initialState.gameProgress?.questionHistory || [];
  const skipIntro = Boolean(
    initialState.gameProgress?.wheelResult ||
      initialState.state === GAME_STATES.PUNISHMENT_RESULT
  );

  let cancelIntro = null;

  if (hostWon) {
    soundFX.win();
    stage?.playEndgameAnimation?.(true);

    container.innerHTML = `
      <div class="result-overlay hidden">
        <div class="result-card win-card">
          <div class="result-header">
            <div class="result-badge">👑 HOST MENANG</div>
            <h1>${isHost ? 'KAMU MENANG!' : 'HOST BERTAHAN!'}</h1>
            <p class="result-sub">${escapeHtml(initialState.host.name)} menuntaskan permainan</p>
          </div>
          ${renderStatsStrip(initialState, history)}
          ${renderRecapHtml(history)}
          <button id="btn-back-home" class="btn-menu btn-gold" type="button">Kembali ke Main Menu</button>
        </div>
      </div>
    `;

    const overlayEl = container.querySelector('.result-overlay');
    container.querySelector('#btn-back-home').addEventListener('click', () => {
      soundFX.click();
      socketClient.clearSession();
      onExitToMenu();
    });

    if (skipIntro) {
      overlayEl.classList.remove('hidden');
    } else {
      cancelIntro = showEndgameIntro(
        container,
        { hostWon: true, isHost, hostName: initialState.host.name },
        () => {
          overlayEl.classList.remove('hidden');
          overlayEl.classList.add('fade-in-panel');
        }
      );
    }

    return {
      updateUI: () => {},
      onWheelResult: () => {},
      dispose: () => cancelIntro?.()
    };
  }

  soundFX.lose();
  if (!skipIntro) {
    stage?.playEndgameAnimation?.(false);
  }

  container.innerHTML = `
    <div class="result-overlay ${skipIntro ? '' : 'hidden'}">
      <div class="wheel-stage-card">
        <div class="result-header">
          <div class="result-badge badge-lose">${isHost ? '💀 HOST KALAH' : '🎉 PLAYER MENANG!'}</div>
          <h2>RODA HUKUMAN</h2>
        </div>

        <div class="wheel-wrapper">
          <canvas id="punishment-wheel-canvas" width="320" height="320"></canvas>
        </div>

        <div id="wheel-result-banner" class="wheel-result-banner hidden"></div>
        <div id="wheel-stats-container" class="hidden">${renderStatsStrip(initialState, history)}</div>
        <div id="wheel-recap-container" class="hidden">${renderRecapHtml(history)}</div>

        <div class="wheel-actions">
          ${
            isHost
              ? `<button id="btn-spin-wheel" class="btn-menu btn-gold" type="button">PUTAR RODA HUKUMAN</button>`
              : `<p class="muted-note" id="wheel-wait-note">Menunggu Host memutar roda hukuman...</p>`
          }
          <button id="btn-wheel-home" class="btn-menu btn-ghost hidden" type="button">Kembali ke Main Menu</button>
        </div>
      </div>
    </div>
  `;

  const overlayEl = container.querySelector('.result-overlay');
  const canvas = container.querySelector('#punishment-wheel-canvas');
  const wheel = new PunishmentWheel(canvas, initialState.punishments);
  const spinBtn = container.querySelector('#btn-spin-wheel');
  const waitNote = container.querySelector('#wheel-wait-note');
  const resultBanner = container.querySelector('#wheel-result-banner');
  const statsContainer = container.querySelector('#wheel-stats-container');
  const recapContainer = container.querySelector('#wheel-recap-container');
  const homeBtn = container.querySelector('#btn-wheel-home');

  if (!skipIntro) {
    const lostByPoll =
      (initialState.gameProgress?.skipCount ?? 0) < (initialState.gameProgress?.maxSkips ?? 2);
    cancelIntro = showEndgameIntro(
      container,
      { hostWon: false, isHost, hostName: initialState.host.name, lostByPoll },
      () => {
        overlayEl.classList.remove('hidden');
        overlayEl.classList.add('fade-in-panel');
      }
    );
  }

  if (spinBtn) {
    spinBtn.addEventListener('click', async () => {
      soundFX.click();
      spinBtn.disabled = true;
      await socketClient.emitAsync(SOCKET_EVENTS.WHEEL_SPIN);
    });
  }

  homeBtn.addEventListener('click', () => {
    soundFX.click();
    socketClient.clearSession();
    onExitToMenu();
  });

  let spunHandled = false;

  const showFinalResult = (text) => {
    resultBanner.innerHTML = `<span>HUKUMAN TERPILIH</span><strong>${escapeHtml(text)}</strong>`;
    resultBanner.classList.remove('hidden');
    statsContainer.classList.remove('hidden');
    if (history.length) recapContainer.classList.remove('hidden');
    homeBtn.classList.remove('hidden');
    if (waitNote) waitNote.classList.add('hidden');
    if (spinBtn) spinBtn.classList.add('hidden');
  };

  const onWheelResult = async (result) => {
    if (spunHandled || !result) return;
    spunHandled = true;
    overlayEl.classList.remove('hidden');
    if (spinBtn) spinBtn.disabled = true;
    if (waitNote) waitNote.textContent = 'Roda sedang berputar...';
    await wheel.spinToIndex(result.index, 4500);
    soundFX.win();
    showFinalResult(result.text);
  };

  const updateUI = (state) => {
    if (state.gameProgress?.wheelResult && !spunHandled) {
      if (state.state === GAME_STATES.PUNISHMENT_RESULT) {
        spunHandled = true;
        overlayEl.classList.remove('hidden');
        showFinalResult(state.gameProgress.wheelResult.text);
      }
    }
  };

  if (initialState.gameProgress?.wheelResult) {
    updateUI(initialState);
  }

  return {
    updateUI,
    onWheelResult,
    dispose: () => cancelIntro?.()
  };
}
