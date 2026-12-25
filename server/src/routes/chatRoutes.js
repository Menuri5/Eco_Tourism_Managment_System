const express = require('express');

const {
  sendMessage,
  getStatus,
  listConversations,
  getConversation,
  deleteConversation,
} = require('../controllers/chatController');

const { chatLimiter } = require('../middleware/rateLimiter');
const { optionalAuth, verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/status', getStatus);

// Public AI chat; logged-in users are identified for saving history.
router.post('/', chatLimiter, optionalAuth, sendMessage);

// Saved conversations require login.
router.get('/conversations', verifyToken, listConversations);
router.get('/conversations/:id', verifyToken, getConversation);
router.delete('/conversations/:id', verifyToken, deleteConversation);

module.exports = router;
