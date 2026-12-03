import { createContext, useContext, useState, useCallback, useRef } from 'react';
import { chatResponses, defaultResponse } from '../data/chatResponses';
import { sendChatMessage } from '../api/api';

/**
 * Chat Context
 * Provides global chatbot state (open/closed, messages) so the widget
 * persists across navigation without losing conversation history.
 *
 * Replies come from the live AI assistant at POST /api/chat, which is grounded
 * in the real destination, guide and campaign data. When that endpoint is not
 * configured or is unavailable, the keyword replies in src/data/chatResponses.js
 * are used instead, so the widget always answers something sensible.
 */
const ChatContext = createContext(null);

const WELCOME = 'Hello! 🌿 I\'m your EcoLanka assistant. Ask me about destinations, wildlife, guides, or conservation campaigns!';

/** The original keyword matcher, now the offline fallback. */
const cannedReply = (text) => {
  const lowerText = text.toLowerCase();
  const match = chatResponses.find((r) => r.keywords.some((kw) => lowerText.includes(kw)));
  return match ? match.response : defaultResponse;
};

/** Turns the UI's message list into the role/content history the API expects. */
const toHistory = (messages) =>
  messages
    .filter((m) => !m.pending)
    .map((m) => ({ role: m.sender === 'user' ? 'user' : 'assistant', content: m.text }));

export function ChatProvider({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'bot',
      text: WELCOME,
      timestamp: new Date().toISOString(),
    },
  ]);

  // Read inside the async send without making sendMessage depend on messages.
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  /** Toggle chatbot open/closed */
  const toggleChat = () => setIsOpen((prev) => !prev);

  /** Open the chatbot */
  const openChat = () => setIsOpen(true);

  /** Close the chatbot */
  const closeChat = () => setIsOpen(false);

  /**
   * Sends a user message and appends the assistant's reply.
   * Falls back to the canned keyword replies if the API is unavailable.
   */
  const sendMessage = useCallback(async (text) => {
    const trimmed = String(text || '').trim();
    if (!trimmed) return;

    const history = toHistory(messagesRef.current).slice(-10);

    const userMsg = {
      id: Date.now(),
      sender: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);

    let replyText;
    try {
      const result = await sendChatMessage(trimmed, history);
      replyText = result?.reply || cannedReply(trimmed);
    } catch {
      // Rate limited, offline, or an unexpected failure: still answer.
      replyText = cannedReply(trimmed);
    }

    setMessages((prev) => [
      ...prev,
      {
        id: Date.now() + 1,
        sender: 'bot',
        text: replyText,
        timestamp: new Date().toISOString(),
      },
    ]);
    setIsTyping(false);
  }, []);

  /** Clear chat history and reset to welcome message */
  const clearChat = () => {
    setIsTyping(false);
    setMessages([
      {
        id: Date.now(),
        sender: 'bot',
        text: 'Chat cleared! 🌿 How can I help you explore Sri Lanka?',
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  return (
    <ChatContext.Provider
      value={{ isOpen, messages, isTyping, toggleChat, openChat, closeChat, sendMessage, clearChat }}
    >
      {children}
    </ChatContext.Provider>
  );
}

/**
 * Hook to access chat context.
 * @returns {{ isOpen, messages, isTyping, toggleChat, openChat, closeChat, sendMessage, clearChat }}
 */
export function useChat() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
}

export default ChatContext;
