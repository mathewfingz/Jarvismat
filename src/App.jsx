import { useState, useEffect, useCallback } from 'react';
import { useGeminiLive } from './hooks/useGeminiLive';
import TopBar from './components/TopBar';
import Orb from './components/Orb';
import ChatArea from './components/ChatArea';
import PanelCard from './components/PanelCard';
import BottomBar from './components/BottomBar';
import './styles/hud.css';

const API_KEY_STORAGE = 'jarvis_gemini_key';
const VOICE = 'Zephyr';

export default function App() {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem(API_KEY_STORAGE) || '');
  const [showSetup, setShowSetup] = useState(false);
  const [weather, setWeather] = useState({ temp: '--', desc: 'Loading...' });

  const {
    status, isListening, isSpeaking, messages, transcript,
    connect, disconnect, startListening, stopListening, sendText
  } = useGeminiLive();

  useEffect(() => {
    if (apiKey) {
      connect(apiKey, VOICE);
    } else {
      setShowSetup(true);
    }
  }, [apiKey, connect]);

  useEffect(() => {
    fetchWeather();
    const id = setInterval(fetchWeather, 600000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.code === 'Space' && !e.target.matches('input, textarea')) {
        e.preventDefault();
        if (status === 'connected') {
          isListening ? stopListening() : startListening();
        }
      }
      if (e.code === 'Escape') disconnect();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [status, isListening, startListening, stopListening, disconnect]);

  const fetchWeather = async () => {
    try {
      const res = await fetch(
        'https://api.open-meteo.com/v1/forecast?latitude=10.96&longitude=-74.78&current=temperature_2m,weather_code&timezone=America/Bogota'
      );
      const data = await res.json();
      const codes = { 0: 'Clear', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 51: 'Light drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 80: 'Showers', 95: 'Thunderstorm' };
      setWeather({
        temp: `${Math.round(data.current.temperature_2m)}`,
        desc: codes[data.current.weather_code] || 'Unknown'
      });
    } catch {
      setWeather({ temp: '--', desc: 'Unavailable' });
    }
  };

  const handleToggleMic = useCallback(() => {
    isListening ? stopListening() : startListening();
  }, [isListening, startListening, stopListening]);

  const handleSaveKey = (e) => {
    e.preventDefault();
    const key = e.target.elements.key.value.trim();
    if (key) {
      localStorage.setItem(API_KEY_STORAGE, key);
      setApiKey(key);
      setShowSetup(false);
    }
  };

  if (showSetup) {
    return (
      <div style={{
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-deep)',
        fontFamily: "'JetBrains Mono', monospace"
      }}>
        <div className="hud-grid" />
        <form onSubmit={handleSaveKey} style={{
          background: 'var(--bg-panel)',
          border: '1px solid var(--cyan-dim)',
          borderRadius: 12,
          padding: 40,
          maxWidth: 440,
          width: '90%',
          zIndex: 1
        }}>
          <h1 style={{
            fontFamily: "'Orbitron', sans-serif",
            fontSize: '1.5rem',
            background: 'linear-gradient(135deg, var(--cyan), var(--blue))',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: 8
          }}>JARVIS</h1>
          <p style={{ color: 'var(--text-dim)', fontSize: '0.8rem', marginBottom: 24 }}>
            Enter your Google AI API key to activate voice
          </p>
          <input
            name="key"
            type="password"
            className="text-input"
            placeholder="AIza..."
            style={{ width: '100%', marginBottom: 16 }}
            defaultValue={apiKey}
          />
          <button type="submit" className="mic-button" style={{
            width: '100%',
            borderRadius: 22,
            height: 44,
            fontSize: '0.85rem'
          }}>
            INITIALIZE
          </button>
          <p style={{ color: 'var(--text-dim)', fontSize: '0.65rem', marginTop: 16, textAlign: 'center' }}>
            Get your key at aistudio.google.com
          </p>
        </form>
      </div>
    );
  }

  return (
    <>
      <div className="hud-grid" />
      <div className="scan-line" />
      <div className="arc-decoration top-left" />
      <div className="arc-decoration bottom-right" />

      <div className="hud-container">
        <TopBar status={status} />

        <div className="hud-left-panel">
          <PanelCard title="Location">
            <div className="value" style={{ fontSize: '1rem' }}>Barranquilla</div>
            <div className="label">Atlantico, Colombia</div>
          </PanelCard>
          <PanelCard title="Weather">
            <div className="value">{weather.temp}&deg;C</div>
            <div className="label">{weather.desc}</div>
          </PanelCard>
          <PanelCard title="Model">
            <div className="value" style={{ fontSize: '0.8rem' }}>Gemini 3.1</div>
            <div className="label">Flash Live + GPT-5.4</div>
          </PanelCard>
          <PanelCard title="System">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <StatusRow label="Gateway" ok={true} />
              <StatusRow label="Voice" ok={status === 'connected'} />
              <StatusRow label="Telegram" ok={true} />
            </div>
          </PanelCard>
        </div>

        <div className="hud-center">
          <Orb isListening={isListening} isSpeaking={isSpeaking} />
          <ChatArea messages={messages} transcript={transcript} />
        </div>

        <div className="hud-right-panel">
          <PanelCard title="Voice">
            <div className="value" style={{ fontSize: '0.8rem' }}>Zephyr</div>
            <div className="label">British Female</div>
          </PanelCard>
          <PanelCard title="Session">
            <div className="value" style={{ fontSize: '1rem' }}>{messages.length}</div>
            <div className="label">Messages this session</div>
          </PanelCard>
          <PanelCard title="Controls">
            <div className="label" style={{ lineHeight: 1.8 }}>
              <kbd style={kbdStyle}>SPACE</kbd> Push-to-talk<br/>
              <kbd style={kbdStyle}>ESC</kbd> Disconnect<br/>
              <kbd style={kbdStyle}>ENTER</kbd> Send text
            </div>
          </PanelCard>
          <PanelCard title="Agent">
            <div className="value" style={{ fontSize: '0.8rem' }}>Jarvis</div>
            <div className="label">OpenClaw Agent</div>
          </PanelCard>
        </div>

        <BottomBar
          isListening={isListening}
          onToggleMic={handleToggleMic}
          onSendText={sendText}
          status={status}
        />
      </div>
    </>
  );
}

const kbdStyle = {
  display: 'inline-block',
  background: 'var(--cyan-dim)',
  border: '1px solid var(--cyan-dim)',
  borderRadius: 3,
  padding: '1px 6px',
  fontSize: '0.6rem',
  fontFamily: "'Orbitron', sans-serif",
  marginRight: 6
};

function StatusRow({ label, ok }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.75rem' }}>
      <div style={{
        width: 6, height: 6, borderRadius: '50%',
        background: ok ? 'var(--success)' : 'var(--danger)',
        boxShadow: `0 0 8px ${ok ? 'var(--success)' : 'var(--danger)'}`
      }} />
      <span style={{ color: 'var(--text-dim)' }}>{label}</span>
    </div>
  );
}
