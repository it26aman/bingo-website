const { v4: uuidv4 } = require('uuid');
const Game = require('../models/Game');
const Room = require('../models/Room');
const { getIO } = require('../socket');

/**
 * Generate a standard 5x5 bingo card.
 * Columns: B(1-15), I(16-30), N(31-45), G(46-60), O(61-75)
 * Returns a flat 25-element array; index 12 (center) is FREE (0).
 */
const generateBingoCard = () => {
  const ranges = [
    [1, 15],   // B
    [16, 30],  // I
    [31, 45],  // N
    [46, 60],  // G
    [61, 75],  // O
  ];

  const card = [];
  for (let col = 0; col < 5; col++) {
    const [min, max] = ranges[col];
    const pool = [];
    for (let n = min; n <= max; n++) pool.push(n);

    // Fisher-Yates shuffle, take first 5
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    card.push(pool.slice(0, 5));
  }

  // Transpose: card is currently col-major, convert to row-major flat array
  const flat = [];
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      flat.push(card[col][row]);
    }
  }

  // Center square (index 12) is FREE
  flat[12] = 0;
  return flat;
};

const createGame = async (req, res) => {
  try {
    const { roomId } = req.body;

    if (!roomId) {
      return res.status(400).json({ error: 'roomId is required' });
    }

    const room = await Room.findOne({ roomId });
    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    if (room.hostId !== req.user.userId) {
      return res.status(403).json({ error: 'Only the host can start a game' });
    }

    const gameId = uuidv4();
    const hostCard = generateBingoCard();

    const players = room.players.map((p) => ({
      userId: p.userId,
      username: p.username,
      card: p.userId === req.user.userId ? hostCard : generateBingoCard(),
      markedNumbers: [],
      isReady: false,
    }));

    const game = await Game.create({
      gameId,
      roomId,
      players,
      calledNumbers: [],
      currentNumber: null,
      winner: { userId: null, username: null },
      status: 'active',
      hostId: req.user.userId,
    });

    await Room.findOneAndUpdate({ roomId }, { gameId, status: 'playing' });

    return res.status(201).json({ game });
  } catch (err) {
    console.error('createGame error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const getGame = async (req, res) => {
  try {
    const game = await Game.findOne({ gameId: req.params.gameId });
    if (!game) {
      return res.status(404).json({ error: 'Game not found' });
    }
    return res.json({ game });
  } catch (err) {
    console.error('getGame error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const callNumber = async (req, res) => {
  try {
    const { gameId } = req.params;
    const game = await Game.findOne({ gameId });

    if (!game) {
      return res.status(404).json({ error: 'Game not found' });
    }

    if (game.hostId !== req.user.userId) {
      return res.status(403).json({ error: 'Only the host can call numbers' });
    }

    if (game.status !== 'active') {
      return res.status(400).json({ error: 'Game is not active' });
    }

    // Build pool of uncalled numbers (1-75)
    const uncalled = [];
    for (let n = 1; n <= 75; n++) {
      if (!game.calledNumbers.includes(n)) uncalled.push(n);
    }

    if (uncalled.length === 0) {
      return res.status(400).json({ error: 'All numbers have been called' });
    }

    const number = uncalled[Math.floor(Math.random() * uncalled.length)];
    game.calledNumbers.push(number);
    game.currentNumber = number;
    await game.save();

    try {
      getIO().to(gameId).emit('game:number-called', { number, calledNumbers: game.calledNumbers });
    } catch (_) {
      // Socket.IO may not be initialized in test environments
    }

    return res.json({ number, calledNumbers: game.calledNumbers });
  } catch (err) {
    console.error('callNumber error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = { createGame, getGame, callNumber, generateBingoCard };
