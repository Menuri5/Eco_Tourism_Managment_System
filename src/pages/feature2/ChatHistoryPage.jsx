import React, { useState } from 'react';
import { useChat } from '../../context/ChatContext';
import { useAuth } from '../../context/AuthContext';
import {
  HiOutlinePaperAirplane,
  HiOutlineTrash,
  HiOutlinePlus,
  HiOutlineChatBubbleLeftRight,
} from 'react-icons/hi2';

export default function ChatHistoryPage() {
  const {
    messages,
    sendMessage,
    conversations,
    conversationId,
    isTyping,
    isLoadingHistory,
    newConversation,
    loadConversation,
    removeConversation,
  } = useChat();

  const { user } = useAuth();
  const [input, setInput] = useState('');

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim() || isTyping) return;

    sendMessage(input);
    setInput('');
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();

    if (!window.confirm('Delete this conversation permanently?')) return;

    await removeConversation(id);
  };

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto h-[calc(100vh-100px)] flex flex-col">
      <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800">
            Eco Assistant Chat
          </h1>
          <p className="text-gray-600">
            Your personal guide to sustainable travel.
          </p>
        </div>

        <button
          onClick={newConversation}
          className="flex items-center gap-2 bg-eco-ocean text-white px-4 py-2 rounded-lg hover:bg-cyan-800"
        >
          <HiOutlinePlus />
          New Chat
        </button>
      </div>

      <div className="flex-grow min-h-0 flex flex-col md:flex-row gap-4">
        {user && (
          <aside className="w-full md:w-72 bg-white rounded-xl shadow-md p-4 flex flex-col max-h-52 md:max-h-full">
            <h2 className="font-semibold text-gray-800 mb-3">
              Saved Conversations
            </h2>

            <div className="overflow-y-auto space-y-2">
              {isLoadingHistory && (
                <p className="text-sm text-gray-500">Loading conversations...</p>
              )}

              {!isLoadingHistory && conversations.length === 0 && (
                <p className="text-sm text-gray-500">
                  No saved conversations yet.
                </p>
              )}

              {conversations.map((conversation) => (
                <div
                  key={conversation.id}
                  onClick={() => loadConversation(conversation.id)}
                  className={`group flex items-center gap-2 p-3 rounded-lg cursor-pointer ${
                    String(conversationId) === String(conversation.id)
                      ? 'bg-cyan-50 border border-eco-ocean'
                      : 'bg-gray-50 hover:bg-gray-100'
                  }`}
                >
                  <HiOutlineChatBubbleLeftRight className="text-eco-ocean shrink-0" />

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">
                      {conversation.title}
                    </p>
                    <p className="text-xs text-gray-500">
                      {new Date(conversation.updated_at).toLocaleDateString()}
                    </p>
                  </div>

                  <button
                    onClick={(e) => handleDelete(e, conversation.id)}
                    title="Delete conversation"
                    className="text-red-400 hover:text-red-600 p-1"
                  >
                    <HiOutlineTrash />
                  </button>
                </div>
              ))}
            </div>
          </aside>
        )}

        <div className="flex-1 min-w-0 bg-white rounded-xl shadow-md flex flex-col overflow-hidden">
          <div className="flex-grow overflow-y-auto p-4 md:p-6 space-y-4">
            {messages.length === 0 ? (
              <div className="h-full flex items-center justify-center text-gray-400">
                Send a message to start chatting with Eco Assistant.
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.sender === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] md:max-w-[75%] rounded-2xl p-4 whitespace-pre-wrap ${
                      msg.sender === 'user'
                        ? 'bg-eco-ocean text-white rounded-tr-none'
                        : 'bg-gray-100 text-gray-800 rounded-tl-none'
                    }`}
                  >
                    {msg.text}
                    <span
                      className={`text-[10px] block mt-1 ${
                        msg.sender === 'user' ? 'text-cyan-200' : 'text-gray-400'
                      }`}
                    >
                      {new Date(msg.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
              ))
            )}

            {isTyping && (
              <p className="text-sm text-gray-400">Eco Assistant is typing...</p>
            )}
          </div>

          <div className="p-4 border-t border-gray-100 bg-gray-50">
            <form onSubmit={handleSend} className="relative">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about eco-friendly destinations..."
                className="w-full pl-4 pr-12 py-3 rounded-full border border-gray-300 focus:outline-none focus:border-eco-ocean focus:ring-1 focus:ring-eco-ocean"
              />

              <button
                type="submit"
                disabled={!input.trim() || isTyping}
                className="absolute right-2 top-1.5 p-2 bg-eco-ocean text-white rounded-full disabled:opacity-50 hover:bg-cyan-800"
              >
                <HiOutlinePaperAirplane className="-rotate-45" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {!user && (
        <p className="text-xs text-gray-500 mt-2">
          Sign in to save and access your chat conversations.
        </p>
      )}
    </div>
  );
}
