import { useState } from 'react';

export default function BottomBar({ isListening, onToggleMic, onSendText, status }) {
  const [input, setInput] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    onSendText(input.trim());
    setInput('');
  };

  return (
    <div className="hud-bottom">
      <button
        className={`mic-button ${isListening ? 'active' : ''}`}
        onClick={onToggleMic}
        disabled={status !== 'connected'}
        title={isListening ? 'Stop listening' : 'Start listening'}
      >
        {isListening ? '■' : '🎤'}
      </button>
      <form onSubmit={handleSubmit} style={{ flex: 1, maxWidth: 500 }}>
        <input
          className="text-input"
          type="text"
          placeholder={status === 'connected' ? 'Type a message...' : 'Connect first...'}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={status !== 'connected'}
        />
      </form>
    </div>
  );
}
