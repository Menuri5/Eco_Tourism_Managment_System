const chat = require('../services/chatService');
const supabase = require('../config/supabaseClient');
const { sanitizeText } = require('../utils/sanitize');

const cleanMessage = (value) =>
  typeof value === 'string'
    ? sanitizeText(value, { multiline: true })
    : '';

const sendMessage = async (req, res) => {
  const body = req.body || {};
  const message = cleanMessage(body.message);
  const rawHistory = Array.isArray(body.history) ? body.history : [];

  if (!message.trim()) {
    return res.status(400).json({ error: 'Message is required' });
  }

  try {
    // Guest users continue using the existing public chat.
    if (!req.user) {
      const history = rawHistory.map((item) => ({
        role: item?.role,
        content: cleanMessage(item?.content),
      }));

      const result = await chat.reply(message, history, {});
      return res.json({ data: result, conversationId: null });
    }

    const userId = req.user.id;
    let conversationId = body.conversationId
      ? Number(body.conversationId)
      : null;

    // Create a new conversation for the first message.
    if (conversationId === null) {
      const { data: conversation, error } = await supabase
        .from('chat_conversations')
        .insert([{
          user_id: userId,
          title: message.slice(0, 60),
        }])
        .select('id')
        .single();

      if (error) throw error;
      conversationId = conversation.id;
    } else {
      if (!Number.isSafeInteger(conversationId) || conversationId <= 0) {
        return res.status(400).json({ error: 'Invalid conversation ID' });
      }

      const { data: conversation, error } = await supabase
        .from('chat_conversations')
        .select('id')
        .eq('id', conversationId)
        .eq('user_id', userId)
        .maybeSingle();

      if (error) throw error;
      if (!conversation) {
        return res.status(404).json({ error: 'Conversation not found' });
      }
    }

    // Load previous messages belonging to this user's conversation.
    const { data: previousMessages, error: historyError } = await supabase
      .from('chat_messages')
      .select('sender, message')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: false })
      .limit(20);

    if (historyError) throw historyError;

    const history = (previousMessages || [])
      .reverse()
      .map((item) => ({
        role: item.sender === 'assistant' ? 'assistant' : 'user',
        content: item.message,
      }));

    const result = await chat.reply(message, history, req.user);

    // Save the successful user and assistant messages.
    const { error: saveError } = await supabase
      .from('chat_messages')
      .insert([
        { conversation_id: conversationId, user_id: userId, sender: 'user', message },
        {
          conversation_id: conversationId,
          user_id: userId,
          sender: 'assistant',
          message: cleanMessage(result.reply || result.message || ''),
        },
      ]);

    if (saveError) throw saveError;

    const { error: updateError } = await supabase
      .from('chat_conversations')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', conversationId)
      .eq('user_id', userId);

    if (updateError) throw updateError;

    return res.json({ data: result, conversationId });
  } catch (err) {
    const status = err.status || 500;
    return res.status(status).json({
      error: err.message,
      ...(status === 503 ? { configured: chat.isConfigured() } : {}),
    });
  }
};

const listConversations = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('chat_conversations')
      .select('id, title, created_at, updated_at')
      .eq('user_id', req.user.id)
      .order('updated_at', { ascending: false });

    if (error) throw error;
    return res.json({ data: data || [] });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

const getConversation = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid conversation ID' });
    }

    const { data: conversation, error } = await supabase
      .from('chat_conversations')
      .select('id, title, created_at, updated_at')
      .eq('id', id)
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (error) throw error;
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    const { data: messages, error: messagesError } = await supabase
      .from('chat_messages')
      .select('id, sender, message, created_at')
      .eq('conversation_id', id)
      .order('created_at', { ascending: true });

    if (messagesError) throw messagesError;

    return res.json({ data: { conversation, messages: messages || [] } });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

const deleteConversation = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid conversation ID' });
    }

    const { data, error } = await supabase
      .from('chat_conversations')
      .delete()
      .eq('id', id)
      .eq('user_id', req.user.id)
      .select('id')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    return res.json({ message: 'Conversation deleted successfully' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

const getStatus = (req, res) => res.json({
  data: {
    configured: chat.isConfigured(),
    model: chat.isConfigured() ? chat.MODEL : null,
  },
});

module.exports = {
  sendMessage,
  getStatus,
  listConversations,
  getConversation,
  deleteConversation,
};

