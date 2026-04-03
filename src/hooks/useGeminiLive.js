import { useState, useRef, useCallback } from 'react';

const SERVER_WS = `ws://${window.location.hostname}:3001/ws`;

export function useGeminiLive() {
  const [status, setStatus] = useState('disconnected');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [messages, setMessages] = useState([]);
  const [transcript, setTranscript] = useState('');

  const wsRef = useRef(null);
  const audioContextRef = useRef(null);
  const streamRef = useRef(null);
  const processorRef = useRef(null);
  const audioQueueRef = useRef([]);
  const isPlayingRef = useRef(false);

  const addMessage = useCallback((role, text) => {
    setMessages(prev => [...prev.slice(-20), { role, text, ts: Date.now() }]);
  }, []);

  const connect = useCallback((apiKey, voice = 'Zephyr') => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const ws = new WebSocket(SERVER_WS);
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(JSON.stringify({ type: 'init', apiKey, voice }));
      setStatus('connecting');
    };

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);

      if (msg.type === 'ready') {
        setStatus('connected');
      }

      if (msg.type === 'gemini') {
        handleGeminiResponse(msg.data);
      }

      if (msg.type === 'error') {
        setStatus('error');
        console.error('Gemini error:', msg.message);
      }

      if (msg.type === 'disconnected') {
        setStatus('disconnected');
      }
    };

    ws.onclose = () => setStatus('disconnected');
    ws.onerror = () => setStatus('error');
  }, []);

  const handleGeminiResponse = useCallback((data) => {
    if (data.serverContent) {
      const parts = data.serverContent.modelTurn?.parts || [];

      for (const part of parts) {
        if (part.text) {
          setTranscript(prev => prev + part.text);
        }
        if (part.inlineData) {
          const audioData = part.inlineData.data;
          audioQueueRef.current.push(audioData);
          playAudioQueue();
        }
      }

      if (data.serverContent.turnComplete) {
        setTranscript(prev => {
          if (prev.trim()) addMessage('jarvis', prev.trim());
          return '';
        });
        setIsSpeaking(false);
      }
    }
  }, [addMessage]);

  const playAudioQueue = useCallback(async () => {
    if (isPlayingRef.current) return;
    isPlayingRef.current = true;
    setIsSpeaking(true);

    while (audioQueueRef.current.length > 0) {
      const base64 = audioQueueRef.current.shift();
      await playBase64Audio(base64);
    }

    isPlayingRef.current = false;
    setIsSpeaking(false);
  }, []);

  const playBase64Audio = (base64) => {
    return new Promise((resolve) => {
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContext({ sampleRate: 24000 });
      }
      const ctx = audioContextRef.current;
      const raw = atob(base64);
      const bytes = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);

      const pcm16 = new Int16Array(bytes.buffer);
      const float32 = new Float32Array(pcm16.length);
      for (let i = 0; i < pcm16.length; i++) float32[i] = pcm16[i] / 32768;

      const buffer = ctx.createBuffer(1, float32.length, 24000);
      buffer.getChannelData(0).set(float32);

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.onended = resolve;
      source.start();
    });
  };

  const startListening = useCallback(async () => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { sampleRate: 16000, channelCount: 1, echoCancellation: true }
    });
    streamRef.current = stream;

    const audioCtx = new AudioContext({ sampleRate: 16000 });
    const source = audioCtx.createMediaStreamSource(stream);
    const processor = audioCtx.createScriptProcessor(4096, 1, 1);
    processorRef.current = { processor, audioCtx };

    processor.onaudioprocess = (e) => {
      const float32 = e.inputBuffer.getChannelData(0);
      const int16 = new Int16Array(float32.length);
      for (let i = 0; i < float32.length; i++) {
        int16[i] = Math.max(-32768, Math.min(32767, Math.floor(float32[i] * 32768)));
      }
      const base64 = btoa(String.fromCharCode(...new Uint8Array(int16.buffer)));
      wsRef.current?.send(JSON.stringify({ type: 'audio', data: base64 }));
    };

    source.connect(processor);
    processor.connect(audioCtx.destination);
    setIsListening(true);
  }, []);

  const stopListening = useCallback(() => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    if (processorRef.current) {
      processorRef.current.processor.disconnect();
      processorRef.current.audioCtx.close();
      processorRef.current = null;
    }
    setIsListening(false);
  }, []);

  const sendText = useCallback((text) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    addMessage('user', text);
    wsRef.current.send(JSON.stringify({ type: 'text', text }));
  }, [addMessage]);

  const disconnect = useCallback(() => {
    stopListening();
    wsRef.current?.send(JSON.stringify({ type: 'end' }));
    wsRef.current?.close();
    setStatus('disconnected');
  }, [stopListening]);

  return {
    status, isListening, isSpeaking, messages, transcript,
    connect, disconnect, startListening, stopListening, sendText
  };
}
