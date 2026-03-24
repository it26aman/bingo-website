const mongoose = require('mongoose');

const playerSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    username: { type: String, required: true },
    card: { type: [Number], default: [] }, // 25-element flat array, index 12 is FREE (0)
    markedNumbers: { type: [Number], default: [] },
    isReady: { type: Boolean, default: false },
  },
  { _id: false }
);

const gameSchema = new mongoose.Schema({
  gameId: { type: String, required: true, unique: true },
  roomId: { type: String, required: true },
  players: [playerSchema],
  calledNumbers: { type: [Number], default: [] },
  currentNumber: { type: Number, default: null },
  winner: {
    userId: { type: String, default: null },
    username: { type: String, default: null },
  },
  status: { type: String, enum: ['waiting', 'active', 'finished'], default: 'waiting' },
  hostId: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Game', gameSchema);
