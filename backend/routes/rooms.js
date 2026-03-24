const express = require('express');
const router = express.Router();
const { createRoom, getRoom, joinRoom } = require('../controllers/roomController');
const auth = require('../middleware/auth');

router.post('/create', auth, createRoom);
router.get('/:roomId', auth, getRoom);
router.post('/join', auth, joinRoom);

module.exports = router;
