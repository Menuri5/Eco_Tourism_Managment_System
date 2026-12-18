const chat = require('../services/chatService');
const { sanitizeText } = require('../utils/sanitize');

/**
 * POST /api/chat
 *
 * Public, because the chat widget is on the public site. The route carries a
 * stricter rate limit than the rest of the API since every call spends provider
 * quota.
 *
 * Body: { message: string, history?: [{ role: 'user'|'assistant', content }] }
 */
const sendMessage = async (req, res) => {
  const { message: rawMessage, history: rawHistory } = req.body || {};
  const message = typeof rawMessage === 'string' ? sanitizeText(rawMessage, { multiline: true }) : rawMessage;
  // Earlier turns come from the browser, so they are cleaned the same way
  const history = Array.isArray(rawHistory)
    ? rawHistory.map((h) => (h && typeof h.content === 'string' ? { ...h, content: sanitizeText(h.content, { multiline: true }) } : h))
    : rawHistory;

  if (typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'Message is required' });
  }

  try {
    const result = await chat.reply(message, history, req.user || {});
    return res.json({ data: result });
  } catch (err) {
    const status = err.status || 500;
    // `configured` lets the frontend tell "no API key yet" apart from a real
    // outage, so it can fall back to the canned replies silently.
    return res.status(status).json({
      error: err.message,
      ...(status === 503 ? { configured: chat.isConfigured() } : {}),
    });
  }
};

/** GET /api/chat/status : whether the live assistant is available. */
const getStatus = (req, res) => res.json({
  data: { configured: chat.isConfigured(), model: chat.isConfigured() ? chat.MODEL : null },
});

module.exports = { sendMessage, getStatus };