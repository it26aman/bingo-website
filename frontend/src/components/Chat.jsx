import React, { useState, useRef, useEffect } from 'react';

function formatTime(iso) {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export default function Chat({ messages = [], onSendMessage, currentUsername }) {
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function handleSend() {
    const text = input.trim();
    if (!text) return;
    onSendMessage?.(text);
    setInput('');
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="chat-container">
      <div className="chat-messages">
        {messages.length === 0 && (
          <p className="chat-system-message">No messages yet. Say hello! 👋</p>
        )}

        {messages.map((msg, i) => {
          if (msg.system) {
            return (
              <div key={i} className="chat-system-message">
                {msg.text}
              </div>
            );
          }

          const isSelf =
            msg.self ||
            (currentUsername && msg.username === currentUsername);

          return (
            <div key={i} className="chat-message">
              <div className="chat-message-header">
                <span
                  className={`chat-message-user${isSelf ? ' self' : ''}`}
                >
                  {isSelf ? 'You' : msg.username || 'Player'}
                </span>
                {msg.time && (
                  <span className="chat-message-time">
                    {formatTime(msg.time)}
                  </span>
                )}
              </div>
              <div className="chat-message-text">{msg.text}</div>
            </div>
          );
        })}

        <div ref={bottomRef} />
      </div>

      <div className="chat-input-row">
        <input
          type="text"
          className="chat-input"
          placeholder="Type a message…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={300}
        />
        <button
          className="btn btn-primary btn-sm"
          onClick={handleSend}
          disabled={!input.trim()}
          aria-label="Send message"
        >
          ➤
        </button>
      </div>
    </div>
  );
}
