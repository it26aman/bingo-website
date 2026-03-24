const { v4: uuidv4 } = require('uuid');
const Room = require('../models/Room');
const { generateBingoCard } = require('./gameController');

/** Generate a 6-character alphanumeric invitation code */
const generateInvitationCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
};

const createRoom = async (req, res) => {
  try {
    const roomId = uuidv4();
    let invitationCode;
    let attempts = 0;

    // Retry on the rare collision
    while (attempts < 10) {
      invitationCode = generateInvitationCode();
      const existing = await Room.findOne({ invitationCode });
      if (!existing) break;
      attempts++;
    }

    const room = await Room.create({
      roomId,
      invitationCode,
      hostId: req.user.userId,
      hostUsername: req.user.username,
      players: [{ userId: req.user.userId, username: req.user.username, isConnected: true }],
      maxPlayers: req.body.maxPlayers || 4,
    });

    return res.status(201).json({ room });
  } catch (err) {
    console.error('createRoom error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const getRoom = async (req, res) => {
  try {
    const room = await Room.findOne({ roomId: req.params.roomId });
    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }
    return res.json({ room });
  } catch (err) {
    console.error('getRoom error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const joinRoom = async (req, res) => {
  try {
    const { invitationCode } = req.body;

    if (!invitationCode) {
      return res.status(400).json({ error: 'invitationCode is required' });
    }

    const room = await Room.findOne({ invitationCode: invitationCode.toUpperCase() });
    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    if (room.status !== 'waiting') {
      return res.status(400).json({ error: 'Room is no longer accepting players' });
    }

    if (room.players.length >= room.maxPlayers) {
      return res.status(400).json({ error: 'Room is full' });
    }

    const alreadyJoined = room.players.some((p) => p.userId === req.user.userId);
    if (!alreadyJoined) {
      room.players.push({ userId: req.user.userId, username: req.user.username, isConnected: true });
      await room.save();
    }

    return res.json({ room, bingoCard: generateBingoCard() });
  } catch (err) {
    console.error('joinRoom error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = { createRoom, getRoom, joinRoom };
