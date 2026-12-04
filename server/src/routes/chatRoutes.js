const express = require('express');
const { sendMessage, getStatus } = require('../controllers/chatController');
const { chatLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.get('/status', getStatus);
router.post('/', chatLimiter, sendMessage);

module.exports = router;
