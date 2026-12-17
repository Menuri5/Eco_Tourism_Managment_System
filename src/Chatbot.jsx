
import { useState } from 'react';
import { supabase } from './supabaseClient';

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hello! Welcome to EcoLanka 🌿 How can I help you explore Sri Lanka?'
    }
  ]);
  const [loading, setLoading] = useState(false);

  async function sendMessage(e) {
    e.preventDefault();

    if (!message.trim() || loading) return;

    const question = message.trim();

    setMessages(prev => [
      ...prev,
      { role: 'user', text: question }
    ]);

    setMessage('');
    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke(
        'ecotourism-chatbot',
        {
          body: { message: question }
        }
      );

      if (error) throw error;

      if (data?.error) throw new Error(data.error);

      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          text: data.reply
        }
      ]);
    } catch (error) {
      console.error('Chatbot error:', error);

      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          text: 'Sorry, I could not answer right now. Please try again.'
        }
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      position: 'fixed',
      bottom: '25px',
      right: '25px',
      zIndex: 9999,
      fontFamily: 'Arial, sans-serif'
    }}>

      {open && (
        <div style={{
          width: '340px',
          height: '450px',
          background: 'white',
          borderRadius: '15px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          marginBottom: '12px'
        }}>

          <div style={{
            background: '#15803d',
            color: 'white',
            padding: '16px',
            fontWeight: 'bold'
          }}>
            🌿 EcoLanka AI Assistant
          </div>

          <div style={{
            flex: 1,
            padding: '12px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}>
            {messages.map((msg, index) => (
              <div
                key={index}
                style={{
                  alignSelf: msg.role === 'user'
                    ? 'flex-end'
                    : 'flex-start',
                  background: msg.role === 'user'
                    ? '#dcfce7'
                    : '#f1f5f9',
                  padding: '10px',
                  borderRadius: '10px',
                  maxWidth: '85%',
                  whiteSpace: 'pre-wrap'
                }}
              >
                {msg.text}
              </div>
            ))}

            {loading && (
              <div>Thinking... 🌿</div>
            )}
          </div>

          <form
            onSubmit={sendMessage}
            style={{
              display: 'flex',
              padding: '10px',
              borderTop: '1px solid #ddd',
              gap: '6px'
            }}
          >
            <input
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder="Ask about Sri Lanka..."
              style={{
                flex: 1,
                minWidth: 0,
                padding: '10px',
                border: '1px solid #ccc',
                borderRadius: '8px'
              }}
            />

            <button
              type="submit"
              disabled={loading || !message.trim()}
              style={{
                background: '#15803d',
                color: 'white',
                border: 'none',
                padding: '10px',
                borderRadius: '8px',
                cursor: 'pointer'
              }}
            >
              Send
            </button>
          </form>
        </div>
      )}

      <button
        onClick={() => setOpen(!open)}
        style={{
          background: '#15803d',
          color: 'white',
          border: 'none',
          borderRadius: '50%',
          width: '60px',
          height: '60px',
          fontSize: '25px',
          cursor: 'pointer',
          boxShadow: '0 4px 10px rgba(0,0,0,0.2)'
        }}
      >
        {open ? '✕' : '💬'}
      </button>

    </div>
  );
}
