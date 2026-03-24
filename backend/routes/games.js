const express = require('express');
const router = express.Router();
const { createGame, getGame, callNumber } = require('../controllers/gameController');
const auth = require('../middleware/auth');

router.post('/create', auth, createGame);
router.get('/:gameId', auth, getGame);
router.post('/:gameId/call-number', auth, callNumber);

module.exports = router;
