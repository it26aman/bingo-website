const mongoose = require('mongoose');

const roomPlayerSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    username: { type: String, required: true },
    isConnected: { type: Boolean, default: true },
  },
  { _id: false }
);

const roomSchema = new mongoose.Schema({
  roomId: { type: String, required: true, unique: true },
  invitationCode: { type: String, required: true, unique: true },
  hostId: { type: String, required: true },
  hostUsername: { type: String, required: true },
  players: [roomPlayerSchema],
  maxPlayers: { type: Number, default: 4 },
  gameId: { type: String, default: null },
  status: { type: String, enum: ['waiting', 'playing', 'finished'], default: 'waiting' },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Room', roomSchema);
