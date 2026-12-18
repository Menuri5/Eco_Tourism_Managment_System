const express = require('express');

const {
  sendMessage,
  getStatus,
  sendAuthenticatedMessage,
  getChatHistory,
  clearChatHistory,
} = require('../controllers/chatController');

const { chatLimiter } = require('../middleware/rateLimiter');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

// Existing public chatbot routes
router.get('/status', getStatus);
router.post('/', chatLimiter, sendMessage);

// Protected chat history routes
router.post(
  '/message',
  verifyToken,
  chatLimiter,
  sendAuthenticatedMessage
);

router.get(
  '/history',
  verifyToken,
  getChatHistory
);

router.delete(
  '/history',
  verifyToken,
  clearChatHistory
);

module.exports = router;