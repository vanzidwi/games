import crypto from 'node:crypto';
import { GAME_CONFIG, GAME_STATES } from '../../shared/constants.js';

/**
 * Membuat kode room unik 6 karakter tanpa karakter ambigu (O, 0, I, 1).
 * @param {Set<string>} existingCodes
 * @returns {string}
 */
export function generateRoomCode(existingCodes) {
  const charset = GAME_CONFIG.ROOM_CODE_CHARSET;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    let code = '';
    for (let i = 0; i < GAME_CONFIG.ROOM_CODE_LENGTH; i += 1) {
      const idx = crypto.randomInt(0, charset.length);
      code += charset[idx];
    }
    if (!existingCodes.has(code)) {
      return code;
    }
  }
  throw new Error('Gagal membuat kode room unik.');
}

/**
 * Membuat token sesi acak yang aman.
 * @returns {string}
 */
export function generateSessionToken() {
  return crypto.randomBytes(16).toString('hex');
}

/**
 * Memeriksa apakah Host boleh memulai permainan.
 * Syarat:
 * - State WAITING atau LOBBY_READY
 * - 5 Player sudah bergabung
 * - Seluruh 5 Player berstatus SIAP dan terhubung
 * - Minimal 2 hukuman sudah dibuat Host
 */
export function canStartGame(room) {
  if (!room) return { ok: false, reason: 'Room tidak ditemukan.' };
  if (room.state !== GAME_STATES.WAITING && room.state !== GAME_STATES.LOBBY_READY) {
    return { ok: false, reason: 'Permainan sudah dimulai.' };
  }
  if (!room.host.connected) {
    return { ok: false, reason: 'Host tidak terhubung.' };
  }

  const joinedPlayers = room.players.filter((p) => p !== null);
  if (joinedPlayers.length < GAME_CONFIG.MAX_PLAYERS) {
    return {
      ok: false,
      reason: `Menunggu ${GAME_CONFIG.MAX_PLAYERS - joinedPlayers.length} Player lagi.`
    };
  }

  const allReady = joinedPlayers.every((p) => p.ready && p.connected);
  if (!allReady) {
    return { ok: false, reason: 'Semua Player harus terhubung dan berstatus SIAP.' };
  }

  if (room.punishments.length < GAME_CONFIG.MIN_PUNISHMENTS) {
    return {
      ok: false,
      reason: `Minimal harus ada ${GAME_CONFIG.MIN_PUNISHMENTS} hukuman sebelum mulai.`
    };
  }

  return { ok: true };
}

/**
 * Menghitung total hasil polling Jujur vs Bohong dari seluruh riwayat pertanyaan.
 */
export function getAggregatePollTotals(room) {
  const history = room?.gameProgress?.questionHistory || [];
  let honestCount = 0;
  let lieCount = 0;

  for (const item of history) {
    if (item?.poll) {
      honestCount += item.poll.honestCount || 0;
      lieCount += item.poll.lieCount || 0;
    }
  }

  return { honestCount, lieCount, totalVotes: honestCount + lieCount };
}

/**
 * Mengevaluasi hasil menang/kalah Host setelah permainan selesai:
 * - Jika skipCount >= MAX_SKIPS (2x), Host tetap kalah.
 * - Jika ada polling penonton (totalVotes > 0), Host menang jika Jujur >= Bohong,
 *   dan kalah jika Bohong lebih banyak dari Jujur.
 * - Jika tidak ada polling (totalVotes === 0), hasil hanya ditentukan oleh jumlah LEWATI.
 */
export function evaluateHostWinOutcome(room) {
  const { honestCount, lieCount, totalVotes } = getAggregatePollTotals(room);

  if (room.gameProgress.skipCount >= GAME_CONFIG.MAX_SKIPS) {
    return {
      hostWon: false,
      reason: 'MAX_SKIPS_REACHED',
      honestCount,
      lieCount,
      totalVotes
    };
  }

  if (totalVotes > 0 && lieCount > honestCount) {
    return {
      hostWon: false,
      reason: 'POLL_LIE_MAJORITY',
      honestCount,
      lieCount,
      totalVotes
    };
  }

  return {
    hostWon: true,
    reason: totalVotes > 0 ? 'POLL_HONEST_MAJORITY' : 'ALL_TURNS_COMPLETED',
    honestCount,
    lieCount,
    totalVotes
  };
}

/**
 * Menentukan apakah Host menang (10 giliran selesai dan memenuhi syarat kemenangan).
 */
export function isHostWinConditionMet(room) {
  if (room.gameProgress.completedTurns < GAME_CONFIG.TOTAL_QUESTIONS) {
    return false;
  }
  return evaluateHostWinOutcome(room).hostWon;
}
