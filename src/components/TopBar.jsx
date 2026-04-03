import { useState, useEffect } from 'react';

export default function TopBar({ status }) {
  const [time, setTime] = useState('');
  const [date, setDate] = useState('');

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const opts = { timeZone: 'America/Bogota' };
      setTime(now.toLocaleTimeString('en-US', {
        ...opts, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
      }));
      setDate(now.toLocaleDateString('en-US', {
        ...opts, weekday: 'short', day: '2-digit', month: 'short', year: 'numeric'
      }).toUpperCase());
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="hud-topbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <h1>Jarvis</h1>
        <div className={`status-dot ${status === 'connected' ? '' : 'offline'}`} />
        <span style={{ fontSize: '0.65rem', color: 'var(--text-dim)', letterSpacing: 1 }}>
          {status.toUpperCase()}
        </span>
      </div>
      <div style={{ textAlign: 'right' }}>
        <div className="time-display">{time}</div>
        <div style={{ fontSize: '0.6rem', color: 'var(--text-dim)', letterSpacing: 2 }}>{date}</div>
      </div>
    </div>
  );
}
