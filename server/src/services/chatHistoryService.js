
const supabase = require('../config/supabaseClient');

/**
 * Persistent, user-specific chat history service.
 */

const TABLE = 'chat_messages';
const HISTORY_LIMIT = 100;

const validateUserId = (userId) => {
  if (typeof userId !== 'string' || !userId.trim()) {
    const error = new Error('Authenticated user is required');
    error.status = 401;
    throw error;
  }
};

const databaseError = (message) => {
  const error = new Error(message);
  error.status = 500;
  return error;
};

/**
 * Retrieve the user's latest chat messages,
 * returned in chronological order.
 */
const getHistory = async (userId) => {
  validateUserId(userId);

  const { data, error } = await supabase
    .from(TABLE)
    .select('id, sender, message, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(HISTORY_LIMIT);

  if (error) {
    throw databaseError('Failed to retrieve chat history');
  }

  return (data || []).reverse();
};

/**
 * Save a user message and its assistant reply.
 */
const saveConversation = async (userId, message, reply) => {
  validateUserId(userId);

  if (
    typeof message !== 'string' ||
    !message.trim() ||
    typeof reply !== 'string' ||
    !reply.trim()
  ) {
    const error = new Error('Message and reply are required');
    error.status = 400;
    throw error;
  }

  const now = Date.now();

  const messages = [
    {
      user_id: userId,
      sender: 'user',
      message: message.trim(),
      created_at: new Date(now).toISOString(),
    },
    {
      user_id: userId,
      sender: 'bot',
      message: reply.trim(),
      created_at: new Date(now + 1).toISOString(),
    },
  ];

  const { data, error } = await supabase
    .from(TABLE)
    .insert(messages)
    .select('id, sender, message, created_at');

  if (error) {
    throw databaseError('Failed to save chat messages');
  }

  return data || [];
};

/**
 * Delete only the authenticated user's chat history.
 */
const clearHistory = async (userId) => {
  validateUserId(userId);

  const { error } = await supabase
    .from(TABLE)
    .delete()
    .eq('user_id', userId);

  if (error) {
    throw databaseError('Failed to clear chat history');
  }

  return { success: true };
};

module.exports = {
  getHistory,
  saveConversation,
  clearHistory,
};
