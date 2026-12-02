export const GAME_STATES = Object.freeze({
  WAITING: 'WAITING',
  LOBBY_READY: 'LOBBY_READY',
  ASKING: 'ASKING',
  ANSWERING: 'ANSWERING',
  HOST_LOST: 'HOST_LOST',
  WHEEL_READY: 'WHEEL_READY',
  WHEEL_SPINNING: 'WHEEL_SPINNING',
  PUNISHMENT_RESULT: 'PUNISHMENT_RESULT',
  HOST_WON: 'HOST_WON',
  FINISHED: 'FINISHED',
  CANCELLED: 'CANCELLED'
});

export const ROLES = Object.freeze({
  HOST: 'HOST',
  PLAYER: 'PLAYER',
  SPECTATOR: 'SPECTATOR',
  OVERLAY: 'OVERLAY'
});

export const ANSWERS = Object.freeze({
  YES: 'YA',
  NO: 'TIDAK',
  SKIP: 'LEWATI',
  REJECT: 'DITOLAK'
});

export const POLL_OPTIONS = Object.freeze({
  HONEST: 'JUJUR',
  LIE: 'BOHONG',
  AGREE: 'SETUJU',
  DISAGREE: 'TIDAK_SETUJU'
});

export const GAME_CONFIG = Object.freeze({
  MAX_PLAYERS: 5,
  TOTAL_PARTICIPANTS: 6,
  TOTAL_ROUNDS: 2,
  TOTAL_QUESTIONS: 10,
  QUESTIONS_PER_PLAYER: 2,
  // Revisi: Maksimal 2 kali LEWATI (LEWATI ke-2 = Host langsung kalah)
  MAX_SKIPS: 2,
  QUESTION_TIME_LIMIT_MS: 60000,
  HOST_RECONNECT_TIMEOUT_MS: 60000,
  LOBBY_RECONNECT_TIMEOUT_MS: 45000,
  MIN_PUNISHMENTS: 2,
  MAX_PUNISHMENTS: 12,
  MAX_NAME_LENGTH: 20,
  MAX_QUESTION_LENGTH: 300,
  MAX_PUNISHMENT_LENGTH: 120,
  ROOM_CODE_LENGTH: 6,
  // Menghindari karakter ambigu: O, 0, I, 1
  ROOM_CODE_CHARSET: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
});

export const GRAPHICS_QUALITY = Object.freeze({
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH'
});

export const CAMERA_PRESETS = Object.freeze({
  MENU: 'MENU',
  FREE: 'FREE',
  OVERVIEW: 'OVERVIEW',
  HOST_VIEW: 'HOST_VIEW',
  PLAYER_VIEW: 'PLAYER_VIEW'
});

export const AVATAR_COLORS = Object.freeze([
  '#dc2626',
  '#3b82f6',
  '#10b981',
  '#ec4899',
  '#8b5cf6',
  '#f97316',
  '#eab308',
  '#0f172a'
]);

export const AVATAR_ACCESSORIES = Object.freeze([
  { id: 'none', label: 'Polos' },
  { id: 'glasses', label: 'Kacamata' },
  { id: 'cap', label: 'Topi' },
  { id: 'crown', label: 'Mahkota' },
  { id: 'halo', label: 'Halo' },
  { id: 'horns', label: 'Tanduk' }
]);
// Ubah ke false sebelum publish untuk menonaktifkan tombol Mode Test Bot
export const ENABLE_TEST_BOTS = false;
// Ubah ke false sebelum publish untuk menonaktifkan tombol Mode Record
export const ENABLE_RECORD_MODE = false;

export const REACTION_EMOJIS = Object.freeze(['😂', '🔥', '😱', '🤥', '👏']);
