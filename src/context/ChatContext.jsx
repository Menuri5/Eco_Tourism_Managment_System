
import {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
} from 'react';

import { useAuth } from './AuthContext';
import { chatResponses, defaultResponse } from '../data/chatResponses';

import {
  sendChatMessage,
  sendAuthenticatedChatMessage,
  fetchChatHistory,
  clearChatHistory,
} from '../api/api';

const ChatContext = createContext(null);

const WELCOME =
  "Hello! 🌿 I'm your EcoLanka assistant. Ask me about destinations, wildlife, guides, or conservation campaigns!";

const createMessage = (sender, text) => ({
  id: crypto.randomUUID(),
  sender,
  text,
  timestamp: new Date().toISOString(),
});

const welcomeMessages = () => [
  createMessage('bot', WELCOME),
];

// Offline fallback for guest visitors.
const cannedReply = (text) => {
  const lowerText = text.toLowerCase();

  const match = chatResponses.find((response) =>
    response.keywords.some((keyword) =>
      lowerText.includes(keyword)
    )
  );

  return match ? match.response : defaultResponse;
};

// Convert frontend messages into public API history.
const toHistory = (messages) =>
  messages
    .filter((message) => !message.pending)
    .map((message) => ({
      role: message.sender === 'user'
        ? 'user'
        : 'assistant',
      content: message.text,
    }));

// Convert database records into frontend messages.
const mapHistory = (history) =>
  history.map((item) => ({
    id: item.id,
    sender: item.sender,
    text: item.message,
    timestamp: item.created_at,
  }));

export function ChatProvider({ children }) {
  const { user, isAuthenticated, loading } = useAuth();

  const userId =
    !loading && isAuthenticated ? user?.id : null;

  // Reset chat state when the authenticated account changes.
  const sessionKey = loading
    ? 'auth-loading'
    : userId
      ? `user-${userId}`
      : 'guest';

  return (
    <ChatSessionProvider
      key={sessionKey}
      userId={userId}
      authLoading={loading}
      sessionKey={sessionKey}
    >
      {children}
    </ChatSessionProvider>
  );
}

function ChatSessionProvider({
  children,
  userId,
  authLoading,
  sessionKey,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  const [isLoadingHistory, setIsLoadingHistory] =
    useState(Boolean(userId));

  const [chatError, setChatError] = useState(null);

  const [historyAttempt, setHistoryAttempt] = useState(0);
  const [historyLoadFailed, setHistoryLoadFailed] = useState(false);

  const [messages, setMessages] = useState(() =>
    userId || authLoading ? [] : welcomeMessages()
  );

  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  const mountedRef = useRef(false);
  const busyRef = useRef(false);
  const historyReadyRef = useRef(!userId);

  // Ignore responses belonging to an unmounted chat session.
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);


  // Retrieve saved history for the authenticated account.
  useEffect(() => {
    if (authLoading || !userId) return;

    let cancelled = false;

    historyReadyRef.current = false;
    setIsLoadingHistory(true);
    setHistoryLoadFailed(false);
    setChatError(null);

    const loadHistory = async () => {
      try {
        const history = await fetchChatHistory();

        if (cancelled) return;

        const savedMessages = mapHistory(history);

        setMessages(
          savedMessages.length
            ? savedMessages
            : welcomeMessages()
        );

        historyReadyRef.current = true;
      } catch (error) {
        if (cancelled) return;

        setHistoryLoadFailed(true);

        setChatError(
          error.message || 'Failed to load chat history.'
        );
      } finally {
        if (!cancelled) {
          setIsLoadingHistory(false);
        }
      }
    };

    loadHistory();

    return () => {
      cancelled = true;
    };
  }, [userId, authLoading, historyAttempt]);

  const retryHistory = useCallback(() => {
    if (
      authLoading ||
      !userId ||
      isLoadingHistory ||
      busyRef.current ||
      !historyLoadFailed
    ) {
      return;
    }

    setHistoryLoadFailed(false);
    setIsLoadingHistory(true);
    setChatError(null);
    setHistoryAttempt((previous) => previous + 1);
  }, [
    userId,
    authLoading,
    isLoadingHistory,
    historyLoadFailed,
  ]);


  const toggleChat = () =>
    setIsOpen((previous) => !previous);

  const openChat = () => setIsOpen(true);

  const closeChat = () => setIsOpen(false);

  const sendMessage = useCallback(async (text) => {
    const trimmed = String(text || '').trim();

    if (
      !trimmed ||
      authLoading ||
      busyRef.current ||
      !historyReadyRef.current
    ) {
      return false;
    }

    busyRef.current = true;
    setIsTyping(true);
    setChatError(null);

    const previousMessages = messagesRef.current;

    const userMessage = createMessage('user', trimmed);

    setMessages([...previousMessages, userMessage]);

    let saved = false;

    try {
      if (userId) {
        // Authenticated chat: the backend saves the conversation.
        const result =
          await sendAuthenticatedChatMessage(trimmed);

        if (!mountedRef.current) return false;

        if (!result?.reply) {
          throw new Error('No assistant reply received.');
        }

        saved = true;

        setMessages([
          ...previousMessages,
          userMessage,
          createMessage('bot', result.reply),
        ]);

        // Synchronize with the actual database records.
        try {
          const history = await fetchChatHistory();

          if (!mountedRef.current) return false;

          setMessages(mapHistory(history));
        } catch {
          if (mountedRef.current) {
            setChatError(
              'Message saved, but history could not be refreshed.'
            );
          }
        }
      } else {
        // Guest chat: preserve existing public API and fallback.
        const history =
          toHistory(previousMessages).slice(-10);

        let replyText;

        try {
          const result =
            await sendChatMessage(trimmed, history);

          replyText =
            result?.reply || cannedReply(trimmed);
        } catch {
          replyText = cannedReply(trimmed);
        }

        if (!mountedRef.current) return false;

        setMessages([
          ...previousMessages,
          userMessage,
          createMessage('bot', replyText),
        ]);
      }

      return true;
    } catch (error) {
      if (!mountedRef.current) return false;

      if (!saved) {
        setMessages(previousMessages);
      }

      setChatError(
        error.message || 'Failed to send message.'
      );

      return false;
    } finally {
      busyRef.current = false;

      if (mountedRef.current) {
        setIsTyping(false);
      }
    }
  }, [userId, authLoading]);

  const clearChat = useCallback(async () => {
    if (
      authLoading ||
      busyRef.current ||
      !historyReadyRef.current
    ) {
      return false;
    }

    busyRef.current = true;
    setIsClearing(true);
    setChatError(null);

    try {
      if (userId) {
        await clearChatHistory();
      }

      if (!mountedRef.current) return false;

      setMessages([
        createMessage(
          'bot',
          'Chat cleared! 🌿 How can I help you explore Sri Lanka?'
        ),
      ]);

      return true;
    } catch (error) {
      if (mountedRef.current) {
        setChatError(
          error.message || 'Failed to clear chat history.'
        );
      }

      return false;
    } finally {
      busyRef.current = false;

      if (mountedRef.current) {
        setIsClearing(false);
      }
    }
  }, [userId, authLoading]);

  const isBusy =
    authLoading ||
    isLoadingHistory ||
    isTyping ||
    isClearing ||
    !historyReadyRef.current;

  return (
    <ChatContext.Provider
      value={{
        isOpen,
        messages,
        isTyping,
        isLoadingHistory,
        isClearing,
        isBusy,
        chatError,
        historyLoadFailed,
        retryHistory,
        sessionKey,
        toggleChat,
        openChat,
        closeChat,
        sendMessage,
        clearChat,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);

  if (!context) {
    throw new Error(
      'useChat must be used within a ChatProvider'
    );
  }

  return context;
}

export default ChatContext;
