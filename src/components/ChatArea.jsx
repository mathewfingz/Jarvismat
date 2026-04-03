import { useEffect, useRef } from 'react';

export default function ChatArea({ messages, transcript }) {
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, transcript]);

  return (
    <div className="chat-area">
      {messages.map((msg, i) => (
        <div key={i} className={`chat-message ${msg.role}`}>
          {msg.text}
        </div>
      ))}
      {transcript && (
        <div className="chat-message jarvis" style={{ opacity: 0.6 }}>
          {transcript}
          <span style={{ animation: 'pulse-dot 1s infinite' }}>_</span>
        </div>
      )}
      <div ref={endRef} />
    </div>
  );
}
