/**
 * ChatbotWidget component
 *
 * The floating EcoLanka assistant. All conversation state lives in ChatContext,
 * so the history survives navigation and is shared with the chat history page.
 * Replies come from the live AI assistant (POST /api/chat), which is grounded in
 * the real destinations, guides and campaigns; if that is unavailable the context
 * falls back to the built-in keyword replies.
 */
import React, { useState, useRef, useEffect } from 'react';
import { HiChatBubbleOvalLeftEllipsis, HiXMark, HiPaperAirplane, HiArrowsPointingOut } from 'react-icons/hi2';
import { useNavigate } from 'react-router-dom';
// icons: chat bubble icon, X (close) icon, paper airplane (send) icon
import { useChat } from '../context/ChatContext';

/**
 * Renders **bold** spans as real bold text.
 *
 * Both the canned replies and the AI's answers use light markdown, and showing
 * raw asterisks in a chat bubble looks broken. Split rather than injecting HTML,
 * so model output is never treated as markup.
 */
function FormattedText({ text }) {
  return String(text)
    .split(/(\*\*[^*]+\*\*)/g)
    .filter(Boolean)
    .map((part, i) => (part.startsWith('**') && part.endsWith('**')
      ? <strong key={i}>{part.slice(2, -2)}</strong>
      : <span key={i}>{part}</span>));
}

export default function ChatbotWidget() {
  const {
    isOpen,
    messages,
    isTyping,
    isLoadingHistory,
    isBusy,
    chatError,
    historyLoadFailed,
    retryHistory,
    sessionKey,
    openChat,
    closeChat,
    sendMessage,
  } = useChat();

  const navigate = useNavigate();

  const handleExpand = () => {
    closeChat();
    navigate('/chat-history');
  };

  // What the user is currently typing in the input box
  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    setInputValue('');
  }, [sessionKey]);

  // A reference to an empty invisible div at the bottom of the chat
  // used to auto-scroll to the latest message
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Every time messages change OR chat opens, scroll to bottom automatically
  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping, isOpen]);

  // Called when user submits the message form (presses Enter or clicks send)
  const handleSend = async (e) => {
    e.preventDefault();

    if (!inputValue.trim() || isBusy) return;

    const success = await sendMessage(inputValue);

    if (success) {
      setInputValue('');
    }
  };

  return (
    // Fixed position: stays in bottom-right corner even when page scrolls
    // z-50 = high stacking order, so it floats above everything else
    <div className="fixed bottom-6 right-6 z-50">

      {/* ---- STATE 1: Collapsed - just a round floating button ---- */}
      {!isOpen && (
        <button
          onClick={openChat} // clicking opens the chat window
          aria-label="Open EcoLanka Assistant"
          className="relative bg-eco-forest hover:bg-green-700 text-white rounded-full p-4 shadow-lg transition-transform hover:scale-105"
        >
          <HiChatBubbleOvalLeftEllipsis className="h-7 w-7" />

          {/* small green "online/notification" dot, top-right of the button */}
          {/* the ping animation makes it pulse outward, like a notification alert */}
          <span className="absolute top-1 right-1 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-200 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-green-400 border-2 border-eco-forest"></span>
          </span>
        </button>
      )}

      {/* ---- STATE 2: Expanded - full chat window ---- */}
      {isOpen && (
        <div className="bg-white rounded-xl shadow-2xl w-80 h-96 flex flex-col overflow-hidden border border-gray-200 animate-in slide-in-from-bottom-5">

          {/* Header bar with title + close button */}

          <div className="bg-eco-forest text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <HiChatBubbleOvalLeftEllipsis className="h-5 w-5" />
              <span className="font-semibold">EcoLanka Assistant</span>
            </div>

            <div className="flex items-center gap-2">

              {/* Expand chat button */}
              <button
                type="button"
                onClick={handleExpand}
                aria-label="Expand chat"
                title="Expand chat"
                className="hover:bg-green-700 p-1 rounded transition-colors"
              >
                <HiArrowsPointingOut className="h-5 w-5" />
              </button>

              {/* Close chat button */}
              <button
                type="button"
                onClick={closeChat}
                aria-label="Close chat"
                className="hover:bg-green-700 p-1 rounded transition-colors"
              >
                <HiXMark className="h-5 w-5" />
              </button>

            </div>
          </div>



          {/* Scrollable message list */}
          <div className="flex-1 p-4 overflow-y-auto bg-gray-50 flex flex-col gap-3 scrollbar-thin scrollbar-thumb-gray-300">
            {isLoadingHistory && (
              <div
                role="status"
                className="text-center text-sm text-gray-500 py-3"
              >
                Loading chat history...
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`max-w-[80%] rounded-lg p-3 text-sm whitespace-pre-wrap ${msg.sender === 'bot'
                  ? 'bg-white border border-gray-200 text-gray-800 self-start'  // bot message: white bubble, left side
                  : 'bg-eco-ocean text-white self-end'                          // user message: blue bubble, right side
                  }`}
              >
                <FormattedText text={msg.text} />
              </div>
            ))}

            {/* Three bouncing dots while the assistant is composing a reply */}
            {isTyping && (
              <div className="bg-white border border-gray-200 rounded-lg p-3 self-start flex gap-1" aria-label="Assistant is typing">
                <span className="h-2 w-2 bg-gray-400 rounded-full animate-bounce" />
                <span className="h-2 w-2 bg-gray-400 rounded-full animate-bounce [animation-delay:150ms]" />
                <span className="h-2 w-2 bg-gray-400 rounded-full animate-bounce [animation-delay:300ms]" />
              </div>
            )}

            {/* invisible anchor div — scrollIntoView() targets this to auto-scroll down */}


            {chatError && (
              <div
                role="alert"
                className="bg-red-50 border border-red-200
                          text-red-600 text-xs rounded-lg p-3"
              >
                <p>{chatError}</p>

                {historyLoadFailed && (
                  <button
                    type="button"
                    onClick={retryHistory}
                    disabled={isLoadingHistory}
                    className="mt-2 px-3 py-1.5 bg-eco-forest
                   text-white rounded-md text-xs
                   font-medium hover:bg-green-700
                   disabled:opacity-50"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}


            <div ref={messagesEndRef} />
          </div>

          {/* Input box + send button */}
          <div className="p-3 bg-white border-t border-gray-200">
            <form onSubmit={handleSend} className="relative">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)} // update state on every keystroke (controlled input)
                placeholder={
                  isLoadingHistory
                    ? 'Loading history...'
                    : isTyping
                      ? 'Thinking...'
                      : 'Type a message...'
                }
                disabled={isBusy}
                maxLength={1000}
                className="w-full pl-3 pr-10 py-2 bg-gray-100 border-transparent rounded-lg text-sm focus:ring-2 focus:ring-eco-forest focus:bg-white focus:border-transparent outline-none disabled:opacity-60"
              />
              <button
                type="submit"
                aria-label="Send message"
                disabled={!inputValue.trim() || isBusy}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-eco-forest disabled:text-gray-400 hover:text-green-700 transition-colors"
              >
                <HiPaperAirplane className="h-5 w-5" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
