import {
  ANSWERS,
  AVATAR_ACCESSORIES,
  AVATAR_COLORS,
  GAME_CONFIG,
  GAME_STATES,
  POLL_OPTIONS,
  REACTION_EMOJIS,
  ROLES
} from '../../shared/constants.js';
import { SOCKET_EVENTS } from '../../shared/event-names.js';
import { transitionGameState } from './game-state.js';
import { generateSessionToken } from './game-rules.js';
import { punishmentManager } from '../managers/punishment-manager.js';
import { timerManager } from '../managers/timer-manager.js';

const BOT_NAMES = ['Bot Andi', 'Bot Budi', 'Bot Citra', 'Bot Doni', 'Bot Eka'];

const BOT_QUESTIONS = [
  'Apakah kamu pernah ketiduran pas lagi meeting atau kelas online?',
  'Apakah kamu tim bubur ayam diaduk?',
  'Apakah kamu pernah pura-pura sibuk biar nggak disuruh-suruh?',
  'Apakah kamu pernah salah kirim chat ke grup keluarga?',
  'Apakah kamu suka makan mi instan pakai nasi?',
  'Apakah kamu pernah lupa nama orang yang baru saja kenalan?',
  'Apakah kamu pernah stalking mantan pakai akun kedua?',
  'Apakah kamu sering bilang "OTW" padahal baru bangun tidur?',
  'Apakah kamu pernah ketawa padahal nggak ngerti ceritanya?',
  'Apakah kamu pernah nyanyi keras-keras pas lagi mandi?'
];

export function fillRoomWithBots(room) {
  let added = 0;
  for (let i = 0; i < GAME_CONFIG.MAX_PLAYERS; i += 1) {
    if (room.players[i] === null) {
      const slotNumber = i + 1;
      const acc = AVATAR_ACCESSORIES[slotNumber % AVATAR_ACCESSORIES.length]?.id || 'none';
      const color = AVATAR_COLORS[slotNumber % AVATAR_COLORS.length] || '#3b82f6';
      room.players[i] = {
        id: `P${slotNumber}`,
        slotIndex: slotNumber,
        name: BOT_NAMES[i] || `Bot ${slotNumber}`,
        sessionToken: generateSessionToken(),
        socketId: `bot-socket-${room.roomCode}-${slotNumber}`,
        ready: true,
        connected: true,
        spectatorOnly: false,
        isBot: true,
        avatar: { color, accessory: acc }
      };
      added += 1;
    } else if (room.players[i] && !room.players[i].ready) {
      room.players[i].ready = true;
    }
  }

  // Tambahkan 5 Bot Penonton untuk simulasi live polling
  room.testSpectatorBots = true;
  for (let s = 1; s <= 5; s += 1) {
    const token = `bot-spec-${room.roomCode}-${s}`;
    if (!room.spectators.has(token)) {
      room.spectators.set(token, {
        name: `Bot Penonton ${s}`,
        ip: `bot-ip-${s}`,
        sessionToken: token,
        socketId: null,
        connected: true,
        isBot: true
      });
    }
  }

  if (room.punishments.length < GAME_CONFIG.MIN_PUNISHMENTS) {
    const defaults = ['Push up 5 kali', 'Nyanyi lagu anak-anak 10 detik'];
    for (const item of defaults) {
      if (room.punishments.length < GAME_CONFIG.MIN_PUNISHMENTS) {
        room.punishments.push(item);
      }
    }
  }

  return added;
}

export function createBotSpectatorTestRoom(roomManager, spectatorName, socketId, clientIp) {
  const { room } = roomManager.createRoom('Bot Host', `bot-host-${Date.now()}`, clientIp);
  room.host.isBot = true;
  room.host.connected = true;

  fillRoomWithBots(room);
  const spectator = roomManager.addOrReuseSpectator(room, spectatorName, socketId, clientIp);
  return { room, spectator };
}

export function createBotHostTestRoom(roomManager, playerManager, playerName, socketId, clientIp) {
  const { room } = roomManager.createRoom('Bot Host', `bot-host-${Date.now()}`, clientIp);
  room.host.isBot = true;
  room.host.connected = true;

  const added = playerManager.addPlayer(room, playerName, socketId);
  const player = added.player;
  roomManager.bindSocket(socketId, room.roomCode, ROLES.PLAYER, player.slotIndex, player.sessionToken);

  fillRoomWithBots(room);
  return { room, player };
}

export function scheduleBotSpectatorVotes(io, room, expectedTurnIndex, roomManager) {
  if (!room.testSpectatorBots) return;

  for (let i = 1; i <= 5; i += 1) {
    setTimeout(() => {
      const latestRoom = roomManager.getRoom(room.roomCode);
      if (
        !latestRoom ||
        latestRoom.state !== GAME_STATES.ANSWERING ||
        latestRoom.gameProgress.currentTurnIndex !== expectedTurnIndex ||
        latestRoom.pausedByHostDisconnect
      ) {
        return;
      }

      const poll = latestRoom.gameProgress.poll;
      if (!poll?.active) return;

      const voterKey = `bot-spec-${latestRoom.roomCode}-${i}`;
      if (poll.voters.has(voterKey)) return;

      const pick = Math.random() < 0.55 ? POLL_OPTIONS.HONEST : POLL_OPTIONS.LIE;
      if (pick === POLL_OPTIONS.HONEST) poll.honestCount += 1;
      else poll.lieCount += 1;
      poll.voters.add(voterKey);

      const summary = {
        active: poll.active,
        honestCount: poll.honestCount,
        lieCount: poll.lieCount,
        totalVotes: poll.honestCount + poll.lieCount
      };

      io.to(latestRoom.roomCode).emit(SOCKET_EVENTS.POLL_UPDATE, summary);
      if (Math.random() < 0.45) {
        const emoji = REACTION_EMOJIS[Math.floor(Math.random() * REACTION_EMOJIS.length)];
        io.to(latestRoom.roomCode).emit(SOCKET_EVENTS.REACTION_BROADCAST, { emoji });
      }
      io.to(latestRoom.roomCode).emit(
        SOCKET_EVENTS.ROOM_STATE,
        roomManager.serializeRoomState(latestRoom)
      );
    }, 450 * i);
  }
}

export function scheduleBotHostAnswer(
  io,
  room,
  expectedTurnIndex,
  roomManager,
  startNextTurnFn,
  punishmentManager
) {
  setTimeout(() => {
    const latestRoom = roomManager.getRoom(room.roomCode);
    if (
      !latestRoom ||
      !latestRoom.host?.isBot ||
      latestRoom.state !== GAME_STATES.ANSWERING ||
      latestRoom.gameProgress.currentTurnIndex !== expectedTurnIndex ||
      latestRoom.gameProgress.answerLocked
    ) {
      return;
    }

    const r = Math.random();
    const answer = r < 0.42 ? ANSWERS.YES : r < 0.84 ? ANSWERS.NO : ANSWERS.SKIP;

    roomManager.touchRoom(latestRoom);
    latestRoom.gameProgress.answerLocked = true;
    latestRoom.gameProgress.lastAnswer = answer;

    const activePlayer = latestRoom.players[(latestRoom.gameProgress.activeSlot || 1) - 1];
    const allowPoll = answer === ANSWERS.YES || answer === ANSWERS.NO;
    latestRoom.gameProgress.poll = {
      active: allowPoll,
      honestCount: 0,
      lieCount: 0,
      voters: new Set(),
      voterIps: new Set()
    };

    latestRoom.gameProgress.questionHistory.push({
      turnNumber: latestRoom.gameProgress.currentTurnIndex + 1,
      playerName: activePlayer?.name || latestRoom.gameProgress.activePlayerId || '-',
      question: latestRoom.gameProgress.currentQuestion || '-',
      answer,
      poll: { honestCount: 0, lieCount: 0, totalVotes: 0 }
    });

    const animMap = {
      [ANSWERS.YES]: 'nod',
      [ANSWERS.NO]: 'shake',
      [ANSWERS.SKIP]: 'nervous'
    };

    io.to(latestRoom.roomCode).emit(SOCKET_EVENTS.CHARACTER_ANIMATION, {
      targetId: 'HOST',
      animation: animMap[answer]
    });

    if (answer === ANSWERS.SKIP) {
      latestRoom.gameProgress.skipCount += 1;
      io.to(latestRoom.roomCode).emit(SOCKET_EVENTS.SKIP_UPDATE, {
        skipCount: latestRoom.gameProgress.skipCount,
        maxSkips: GAME_CONFIG.MAX_SKIPS
      });

      if (latestRoom.gameProgress.skipCount >= GAME_CONFIG.MAX_SKIPS) {
        latestRoom.gameProgress.currentQuestion = null;
        latestRoom.gameProgress.poll.active = false;
        latestRoom.gameProgress.pendingTurnAdvance = false;
        transitionGameState(latestRoom, GAME_STATES.HOST_LOST);
        transitionGameState(latestRoom, GAME_STATES.WHEEL_READY);

        io.to(latestRoom.roomCode).emit(SOCKET_EVENTS.CHARACTER_ANIMATION, {
          targetId: 'HOST',
          animation: 'defeat'
        });
        io.to(latestRoom.roomCode).emit(SOCKET_EVENTS.ANSWER_RESULT, {
          answer,
          skipCount: latestRoom.gameProgress.skipCount,
          hostLost: true
        });
        io.to(latestRoom.roomCode).emit(SOCKET_EVENTS.GAME_OVER, {
          winner: 'PLAYERS',
          reason: 'MAX_SKIPS_REACHED',
          skipCount: latestRoom.gameProgress.skipCount
        });
        io.to(latestRoom.roomCode).emit(
          SOCKET_EVENTS.ROOM_STATE,
          roomManager.serializeRoomState(latestRoom)
        );

        scheduleBotHostWheelSpin(io, latestRoom, roomManager);
        return;
      }
    }

    latestRoom.gameProgress.completedTurns += 1;
    latestRoom.gameProgress.currentQuestion = null;
    latestRoom.gameProgress.pendingTurnAdvance = true;

    io.to(latestRoom.roomCode).emit(SOCKET_EVENTS.ANSWER_RESULT, {
      answer,
      activePlayerId: latestRoom.gameProgress.activePlayerId,
      skipCount: latestRoom.gameProgress.skipCount,
      hostLost: false
    });
    io.to(latestRoom.roomCode).emit(
      SOCKET_EVENTS.ROOM_STATE,
      roomManager.serializeRoomState(latestRoom)
    );

    if (allowPoll && latestRoom.testSpectatorBots) {
      scheduleBotSpectatorVotes(io, latestRoom, expectedTurnIndex, roomManager);
    }

    const advanceDelayMs = allowPoll ? 5000 : 1800;
    setTimeout(() => {
      const nextRoom = roomManager.getRoom(latestRoom.roomCode);
      if (
        nextRoom &&
        nextRoom.state === GAME_STATES.ANSWERING &&
        nextRoom.gameProgress.pendingTurnAdvance &&
        !nextRoom.pausedByHostDisconnect
      ) {
        startNextTurnFn(io, nextRoom);
      }
    }, advanceDelayMs);
  }, 2000);
}

export function scheduleBotQuestion(
  io,
  room,
  expectedTurnIndex,
  roomManager,
  startNextTurnFn,
  punishmentManager
) {
  setTimeout(() => {
    const latestRoom = roomManager.getRoom(room.roomCode);
    if (
      !latestRoom ||
      latestRoom.state !== GAME_STATES.ASKING ||
      latestRoom.gameProgress.currentTurnIndex !== expectedTurnIndex ||
      latestRoom.pausedByHostDisconnect
    ) {
      return;
    }

    const question = BOT_QUESTIONS[expectedTurnIndex % BOT_QUESTIONS.length];
    timerManager.clearQuestionTimer(latestRoom.roomCode);
    latestRoom.gameProgress.questionDeadline = null;
    latestRoom.gameProgress.currentQuestion = question;
    latestRoom.gameProgress.answerLocked = false;
    latestRoom.gameProgress.pendingTurnAdvance = false;

    latestRoom.gameProgress.poll = {
      active: false,
      honestCount: 0,
      lieCount: 0,
      voters: new Set(),
      voterIps: new Set()
    };

    transitionGameState(latestRoom, GAME_STATES.ANSWERING);

    io.to(latestRoom.roomCode).emit(SOCKET_EVENTS.QUESTION_RECEIVED, {
      activePlayerId: latestRoom.gameProgress.activePlayerId,
      slotIndex: latestRoom.gameProgress.activeSlot,
      question
    });

    io.to(latestRoom.roomCode).emit(SOCKET_EVENTS.CHARACTER_ANIMATION, {
      targetId: latestRoom.gameProgress.activePlayerId,
      animation: 'ask'
    });

    io.to(latestRoom.roomCode).emit(
      SOCKET_EVENTS.ROOM_STATE,
      roomManager.serializeRoomState(latestRoom)
    );

    if (latestRoom.host?.isBot && startNextTurnFn) {
      scheduleBotHostAnswer(
        io,
        latestRoom,
        expectedTurnIndex,
        roomManager,
        startNextTurnFn,
        punishmentManager
      );
    }
  }, 1500);
}

export function scheduleBotHostWheelSpin(io, room, roomManager, delayMs = 3500) {
  setTimeout(() => {
    const wheelRoom = roomManager.getRoom(room.roomCode);
    if (!wheelRoom || wheelRoom.state !== GAME_STATES.WHEEL_READY || wheelRoom.gameProgress.wheelSpun) {
      return;
    }
    wheelRoom.gameProgress.wheelSpun = true;
    transitionGameState(wheelRoom, GAME_STATES.WHEEL_SPINNING);
    const result = punishmentManager.pickRandomPunishment(wheelRoom);
    wheelRoom.gameProgress.wheelResult = {
      index: result.index,
      text: result.text,
      totalSectors: wheelRoom.punishments.length
    };
    io.to(wheelRoom.roomCode).emit(SOCKET_EVENTS.WHEEL_RESULT, wheelRoom.gameProgress.wheelResult);
    io.to(wheelRoom.roomCode).emit(
      SOCKET_EVENTS.ROOM_STATE,
      roomManager.serializeRoomState(wheelRoom)
    );

    setTimeout(() => {
      const doneRoom = roomManager.getRoom(wheelRoom.roomCode);
      if (doneRoom && doneRoom.state === GAME_STATES.WHEEL_SPINNING) {
        transitionGameState(doneRoom, GAME_STATES.PUNISHMENT_RESULT);
        roomManager.markRoomFinished(doneRoom);
        io.to(doneRoom.roomCode).emit(
          SOCKET_EVENTS.ROOM_STATE,
          roomManager.serializeRoomState(doneRoom)
        );
      }
    }, 4800);
  }, delayMs);
}
