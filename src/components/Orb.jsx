export default function Orb({ isListening, isSpeaking }) {
  const coreClass = [
    'orb-core',
    isListening && 'listening',
    isSpeaking && 'speaking'
  ].filter(Boolean).join(' ');

  return (
    <div className="orb-container">
      <div className={coreClass} />
      <div className="orb-ring" />
      <div className="orb-ring" />
      <div className="orb-ring" />
      <Waveform active={isListening || isSpeaking} />
    </div>
  );
}

function Waveform({ active }) {
  const bars = 32;
  return (
    <div className="waveform-bar">
      {Array.from({ length: bars }).map((_, i) => (
        <span
          key={i}
          style={{
            height: active
              ? `${4 + Math.random() * 32}px`
              : `${2 + Math.sin(i * 0.4) * 4}px`,
            opacity: active ? 0.8 : 0.3,
            transition: active ? 'height 0.08s' : 'height 0.5s'
          }}
        />
      ))}
    </div>
  );
}
