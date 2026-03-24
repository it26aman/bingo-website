const { Server } = require('socket.io');
const Game = require('./models/Game');

let io;

/**
 * Validate a bingo claim for a player.
 * Checks all rows, columns, and diagonals of the 5x5 card.
 * Index 12 (center) is FREE and treated as always marked.
 */
const validateBingo = (card, markedNumbers) => {
  const marked = new Set(markedNumbers);

  const isMarked = (index) => card[index] === 0 || marked.has(card[index]);

  // Rows
  for (let row = 0; row < 5; row++) {
    const start = row * 5;
    if ([0, 1, 2, 3, 4].every((col) => isMarked(start + col))) return true;
  }

  // Columns
  for (let col = 0; col < 5; col++) {
    if ([0, 1, 2, 3, 4].every((row) => isMarked(row * 5 + col))) return true;
  }

  // Main diagonal (top-left to bottom-right)
  if ([0, 6, 12, 18, 24].every(isMarked)) return true;

  // Anti-diagonal (top-right to bottom-left)
  if ([4, 8, 12, 16, 20].every(isMarked)) return true;

  return false;
};

const initializeSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // Player joins a game room
    socket.on('joinGame', ({ gameId, userId, username }) => {
      socket.join(gameId);
      socket.data.gameId = gameId;
      socket.data.userId = userId;
      socket.data.username = username;

      io.to(gameId).emit('player:status-changed', {
        userId,
        username,
        status: 'connected',
      });
    });

    // Host calls a number
    socket.on('callNumber', async ({ gameId, number }) => {
      try {
        const game = await Game.findOne({ gameId });
        if (!game || game.status !== 'active') return;

        if (!game.calledNumbers.includes(number)) {
          game.calledNumbers.push(number);
          game.currentNumber = number;
          await game.save();
        }

        io.to(gameId).emit('game:number-called', {
          number,
          calledNumbers: game.calledNumbers,
        });
      } catch (err) {
        console.error('callNumber socket error:', err);
      }
    });

    // Player marks a number on their card
    socket.on('markNumber', async ({ gameId, userId, number }) => {
      try {
        const game = await Game.findOne({ gameId });
        if (!game || game.status !== 'active') return;

        const player = game.players.find((p) => p.userId === userId);
        if (!player) return;

        if (!player.markedNumbers.includes(number)) {
          player.markedNumbers.push(number);
          await game.save();
        }

        io.to(gameId).emit('game:player-marked', {
          userId,
          username: player.username,
          number,
        });
      } catch (err) {
        console.error('markNumber socket error:', err);
      }
    });

    // Player claims bingo
    socket.on('checkBingo', async ({ gameId, userId }) => {
      try {
        const game = await Game.findOne({ gameId });
        if (!game || game.status !== 'active') return;

        const player = game.players.find((p) => p.userId === userId);
        if (!player) return;

        const isValid = validateBingo(player.card, player.markedNumbers);

        io.to(gameId).emit('game:bingo-claimed', {
          userId,
          username: player.username,
          isValid,
        });

        if (isValid) {
          game.status = 'finished';
          game.winner = { userId, username: player.username };
          await game.save();

          io.to(gameId).emit('game:winner-declared', {
            userId,
            username: player.username,
          });
        }
      } catch (err) {
        console.error('checkBingo socket error:', err);
      }
    });

    // Chat message
    socket.on('sendMessage', ({ gameId, userId, username, message }) => {
      io.to(gameId).emit('chat:message', {
        userId,
        username,
        message,
        timestamp: new Date().toISOString(),
      });
    });

    // Player left / disconnected
    socket.on('playerLeft', ({ gameId, userId, username }) => {
      socket.leave(gameId);
      io.to(gameId).emit('player:status-changed', {
        userId,
        username,
        status: 'disconnected',
      });
    });

    socket.on('disconnect', () => {
      const { gameId, userId, username } = socket.data;
      if (gameId && userId) {
        io.to(gameId).emit('player:status-changed', {
          userId,
          username,
          status: 'disconnected',
        });
      }
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
};

const getIO = () => {
  if (!io) throw new Error('Socket.IO not initialized');
  return io;
};

module.exports = { initializeSocket, getIO };
