/**
 * Mode Record / Studio Promo:
 * - Kamera otomatis (Manual / Orbit / Sinematik)
 * - Pose panggung cepat (Normal / Selebrasi)
 * - Clean HUD (sembunyikan seluruh UI tombol saat merekam layar)
 * - Rekam Canvas 3D langsung ke file video (.webm) jika didukung browser
 */
export function createRecordModeController(stage) {
  let isOpen = false;
  let isCleanHud = false;
  let cameraMode = 'off';
  let mediaRecorder = null;
  let recordedChunks = [];
  let recordTimerId = null;
  let recordSeconds = 0;
  let toastTimeoutId = null;
  let lastTouchEnd = 0;

  const panel = document.createElement('div');
  panel.id = 'record-studio-panel';
  panel.className = 'record-panel hidden';
  panel.innerHTML = `
    <div class="record-panel-row">
      <span class="record-badge">🎬 Mode Record</span>
      <div class="record-seg" role="group" aria-label="Mode Kamera">
        <button type="button" class="rec-btn is-active" data-cam="off">Manual</button>
        <button type="button" class="rec-btn" data-cam="orbit">Orbit</button>
        <button type="button" class="rec-btn" data-cam="cinematic">Sinematik</button>
      </div>
      <div class="record-actions">
        <button type="button" class="rec-btn" id="rec-pose-wave" title="Pose Normal / Melambai">👋 Normal</button>
        <button type="button" class="rec-btn" id="rec-pose-party" title="Semua Karakter Selebrasi">🎉 Pesta</button>
        <button type="button" class="rec-btn rec-btn-clean" id="rec-toggle-clean" title="Sembunyikan semua tombol UI">👁️ Clean UI</button>
        <button type="button" class="rec-btn rec-btn-capture" id="rec-toggle-capture" title="Rekam Canvas 3D">🔴 Rekam</button>
        <button type="button" class="rec-btn rec-btn-close" id="rec-close-panel" title="Tutup Mode Record">✕</button>
      </div>
    </div>
  `;

  const toast = document.createElement('div');
  toast.id = 'record-toast';
  toast.className = 'record-toast hidden';

  document.body.appendChild(panel);
  document.body.appendChild(toast);

  const camButtons = Array.from(panel.querySelectorAll('[data-cam]'));
  const waveBtn = panel.querySelector('#rec-pose-wave');
  const partyBtn = panel.querySelector('#rec-pose-party');
  const cleanBtn = panel.querySelector('#rec-toggle-clean');
  const captureBtn = panel.querySelector('#rec-toggle-capture');
  const closeBtn = panel.querySelector('#rec-close-panel');

  const showToast = (msg, durationMs = 2600) => {
    toast.textContent = msg;
    toast.classList.remove('hidden');
    if (toastTimeoutId) clearTimeout(toastTimeoutId);
    toastTimeoutId = setTimeout(() => {
      toast.classList.add('hidden');
    }, durationMs);
  };

  const setCameraMode = (mode) => {
    cameraMode = mode;
    stage.setCinematicMode(mode);
    camButtons.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.cam === mode);
    });
  };

  const setCleanHud = (enabled) => {
    isCleanHud = Boolean(enabled);
    document.body.classList.toggle('record-clean-hud', isCleanHud);
    panel.classList.toggle('is-hidden-clean', isCleanHud);
    if (isCleanHud) {
      showToast('Clean UI aktif — Ketuk layar 2× atau tekan H untuk kembali', 2800);
    }
  };

  const formatDuration = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const stopCanvasRecording = () => {
    if (recordTimerId) {
      clearInterval(recordTimerId);
      recordTimerId = null;
    }
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.stop();
    }
    captureBtn.classList.remove('is-recording');
    captureBtn.textContent = '🔴 Rekam';
  };

  const startCanvasRecording = () => {
    const canvas = stage.rendererWrap?.renderer?.domElement;
    if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      showToast('Browser tidak mendukung rekam canvas langsung. Pakai Screen Recorder + Clean UI!', 3500);
      return;
    }

    const mimeTypes = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
      'video/mp4'
    ];
    const mimeType = mimeTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';

    try {
      const stream = canvas.captureStream(30);
      recordedChunks = [];
      mediaRecorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) recordedChunks.push(e.data);
      };

      mediaRecorder.onstop = () => {
        if (!recordedChunks.length) return;
        const type = mediaRecorder.mimeType || 'video/webm';
        const ext = type.includes('mp4') ? 'mp4' : 'webm';
        const blob = new Blob(recordedChunks, { type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `tanya-jawab-promo-${Date.now()}.${ext}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        showToast('Video canvas tersimpan!', 2400);
      };

      mediaRecorder.start(250);
      recordSeconds = 0;
      captureBtn.classList.add('is-recording');
      captureBtn.textContent = `⏹️ 00:00`;
      recordTimerId = setInterval(() => {
        recordSeconds += 1;
        captureBtn.textContent = `⏹️ ${formatDuration(recordSeconds)}`;
      }, 1000);
      showToast('Merekam canvas 3D...', 1800);
    } catch {
      showToast('Gagal memulai perekaman canvas. Gunakan Screen Recorder + Clean UI.', 3200);
    }
  };

  camButtons.forEach((btn) => {
    btn.addEventListener('click', () => setCameraMode(btn.dataset.cam));
  });

  waveBtn.addEventListener('click', () => {
    stage.animController.clearAll();
    showToast('Pose karakter direset ke normal', 1400);
  });

  partyBtn.addEventListener('click', () => {
    for (const char of stage.characterManager.getAllCharacters()) {
      if (char.visible) {
        stage.animController.triggerAnimation(char.id, 'celebrate', 6.0);
      }
    }
    showToast('Semua karakter selebrasi!', 1400);
  });

  cleanBtn.addEventListener('click', () => setCleanHud(!isCleanHud));

  captureBtn.addEventListener('click', () => {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      stopCanvasRecording();
    } else {
      startCanvasRecording();
    }
  });

  closeBtn.addEventListener('click', () => close());

  const onKeyDown = (e) => {
    if (!isOpen) return;
    if (
      (e.key === 'h' || e.key === 'H') &&
      document.activeElement?.tagName !== 'INPUT' &&
      document.activeElement?.tagName !== 'TEXTAREA'
    ) {
      setCleanHud(!isCleanHud);
    }
  };

  const onDblClick = () => {
    if (isOpen && isCleanHud) {
      setCleanHud(false);
    }
  };

  const onTouchEnd = (e) => {
    if (!isOpen || !isCleanHud || e.changedTouches?.length !== 1) return;
    const now = Date.now();
    if (now - lastTouchEnd < 320) {
      setCleanHud(false);
      lastTouchEnd = 0;
    } else {
      lastTouchEnd = now;
    }
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('dblclick', onDblClick);
  window.addEventListener('touchend', onTouchEnd, { passive: true });

  const open = () => {
    isOpen = true;
    panel.classList.remove('hidden');
    if (cameraMode === 'off') {
      setCameraMode('orbit');
    }
  };

  const close = () => {
    isOpen = false;
    setCleanHud(false);
    setCameraMode('off');
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      stopCanvasRecording();
    }
    panel.classList.add('hidden');
  };

  const dispose = () => {
    close();
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('dblclick', onDblClick);
    window.removeEventListener('touchend', onTouchEnd);
    panel.remove();
    toast.remove();
  };

  return {
    open,
    close,
    setCleanHud,
    setCameraMode,
    dispose
  };
}
