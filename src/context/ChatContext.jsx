import {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
} from 'react';
import { chatResponses, defaultResponse } from '../data/chatResponses';
import {
  sendChatMessage,
  fetchChatConversations,
  fetchChatConversation,
  deleteChatConversation,
} from '../api/api';
import { useAuth } from './AuthContext';

const ChatContext = createContext(null);

const WELCOME = "Hello! 🌿 I'm your EcoLanka assistant. Ask me about destinations, wildlife, guides, or conservation campaigns!";

const cannedReply = (text) => {
  const lowerText = text.toLowerCase();
  const match = chatResponses.find((r) =>
    r.keywords.some((kw) => lowerText.includes(kw))
  );
  return match ? match.response : defaultResponse;
};

const toHistory = (messages) =>
  messages
    .filter((m) => !m.pending)
    .map((m) => ({
      role: m.sender === 'user' ? 'user' : 'assistant',
      content: m.text,
    }));

const welcomeMessage = () => ({
  id: `welcome-${Date.now()}`,
  sender: 'bot',
  text: WELCOME,
  timestamp: new Date().toISOString(),
});

export function ChatProvider({ children }) {
  const { user, loading: authLoading } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState([welcomeMessage()]);
  const [conversationId, setConversationId] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  const loadConversations = useCallback(async () => {
    if (!user?.id) {
      setConversations([]);
      return [];
    }

    setIsLoadingHistory(true);
    try {
      const data = await fetchChatConversations();
      setConversations(data);
      return data;
    } catch (error) {
      console.error('Failed to load chat conversations:', error);
      return [];
    } finally {
      setIsLoadingHistory(false);
    }
  }, [user?.id]);

  useEffect(() => {
    if (authLoading) return;

    setConversationId(null);
    setMessages([welcomeMessage()]);

    if (user?.id) {
      loadConversations();
    } else {
      setConversations([]);
    }
  }, [user?.id, authLoading, loadConversations]);

  const toggleChat = () => setIsOpen((prev) => !prev);
  const openChat = () => setIsOpen(true);
  const closeChat = () => setIsOpen(false);

  const sendMessage = useCallback(async (text) => {
    const trimmed = String(text || '').trim();
    if (!trimmed || isTyping) return;

    const history = toHistory(messagesRef.current).slice(-10);

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);

    let replyText;
    try {
      const result = await sendChatMessage(
        trimmed,
        history,
        conversationId
      );

      replyText = result?.reply || cannedReply(trimmed);

      if (result?.conversationId) {
        setConversationId(result.conversationId);
      }

      if (user?.id && result?.conversationId) {
        await loadConversations();
      }
    } catch (error) {
      console.error('Chat message failed:', error);
      replyText = cannedReply(trimmed);
    } finally {
      setIsTyping(false);
    }

    setMessages((prev) => [
      ...prev,
      {
        id: `assistant-${Date.now()}`,
        sender: 'bot',
        text: replyText,
        timestamp: new Date().toISOString(),
      },
    ]);
  }, [conversationId, user?.id, isTyping, loadConversations]);

  const loadConversation = useCallback(async (id) => {
    if (!user?.id || !id) return;

    setIsLoadingHistory(true);
    try {
      const result = await fetchChatConversation(id);

      const loadedMessages = (result.messages || []).map((item) => ({
        id: item.id,
        sender: item.sender === 'user' ? 'user' : 'bot',
        text: item.message,
        timestamp: item.created_at,
      }));

      setConversationId(result.conversation.id);
      setMessages(loadedMessages.length ? loadedMessages : [welcomeMessage()]);
      setIsOpen(true);
      return true;
    } catch (error) {
      console.error('Failed to load conversation:', error);
      return false;
    } finally {
      setIsLoadingHistory(false);
    }
  }, [user?.id]);

  const newConversation = useCallback(() => {
    setConversationId(null);
    setMessages([welcomeMessage()]);
    setIsTyping(false);
  }, []);

  const removeConversation = useCallback(async (id) => {
    if (!user?.id || !id) return false;

    try {
      await deleteChatConversation(id);
      setConversations((prev) =>
        prev.filter((item) => String(item.id) !== String(id))
      );

      if (String(conversationId) === String(id)) {
        newConversation();
      }

      return true;
    } catch (error) {
      console.error('Failed to delete conversation:', error);
      return false;
    }
  }, [user?.id, conversationId, newConversation]);

  const clearChat = newConversation;

  return (
    <ChatContext.Provider
      value={{
        isOpen,
        messages,
        isTyping,
        conversationId,
        conversations,
        isLoadingHistory,
        toggleChat,
        openChat,
        closeChat,
        sendMessage,
        clearChat,
        newConversation,
        loadConversation,
        loadConversations,
        removeConversation,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
}

export default ChatContext;
