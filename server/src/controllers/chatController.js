
const chat = require('../services/chatService');
const chatHistory = require('../services/chatHistoryService');

/**
 * Existing public chatbot endpoint.
 * POST /api/chat
 */
const sendMessage = async (req, res) => {
  const { message, history } = req.body || {};

  if (typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({
      error: 'Message is required',
    });
  }

  try {
    const result = await chat.reply(
      message,
      history,
      req.user || {}
    );

    return res.json({ data: result });
  } catch (err) {
    const status = err.status || 500;

    return res.status(status).json({
      error: err.message,
      ...(status === 503
        ? { configured: chat.isConfigured() }
        : {}),
    });
  }
};

/**
 * Existing chatbot status endpoint.
 * GET /api/chat/status
 */
const getStatus = (req, res) =>
  res.json({
    data: {
      configured: chat.isConfigured(),
      model: chat.isConfigured() ? chat.MODEL : null,
    },
  });

/**
 * Protected chatbot endpoint.
 * POST /api/chat/message
 */
const sendAuthenticatedMessage = async (req, res) => {
  const { message } = req.body || {};
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      error: 'Authentication required',
    });
  }

  if (typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({
      error: 'Message is required',
    });
  }

  try {
    const savedHistory = await chatHistory.getHistory(userId);

    const history = savedHistory.map((item) => ({
      role: item.sender === 'bot' ? 'assistant' : 'user',
      content: item.message,
    }));

    const result = await chat.reply(
      message.trim(),
      history,
      req.user
    );

    await chatHistory.saveConversation(
      userId,
      message,
      result.reply
    );

    return res.json({ data: result });
  } catch (err) {
    const status = err.status || 500;

    return res.status(status).json({
      error: status === 500
        ? 'Failed to process chat message'
        : err.message,
      ...(status === 503
        ? { configured: chat.isConfigured() }
        : {}),
    });
  }
};

/**
 * Retrieve authenticated user's chat history.
 * GET /api/chat/history
 */
const getChatHistory = async (req, res) => {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      error: 'Authentication required',
    });
  }

  try {
    const history = await chatHistory.getHistory(userId);

    return res.json({ data: history });
  } catch (err) {
    return res.status(500).json({
      error: 'Failed to retrieve chat history',
    });
  }
};

/**
 * Clear authenticated user's chat history.
 * DELETE /api/chat/history
 */
const clearChatHistory = async (req, res) => {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      error: 'Authentication required',
    });
  }

  try {
    await chatHistory.clearHistory(userId);

    return res.json({
      success: true,
      message: 'Chat history cleared successfully',
    });
  } catch (err) {
    return res.status(500).json({
      error: 'Failed to clear chat history',
    });
  }
};

module.exports = {
  sendMessage,
  getStatus,
  sendAuthenticatedMessage,
  getChatHistory,
  clearChatHistory,
};
