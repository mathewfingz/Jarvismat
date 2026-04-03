import express from 'express';
import cors from 'cors';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer } from 'http';

const app = express();
app.use(cors());
app.use(express.json());

const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

const GEMINI_WS_URL = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent';

wss.on('connection', (clientWs) => {
  let geminiWs = null;
  let apiKey = null;

  clientWs.on('message', (raw) => {
    const msg = JSON.parse(raw);

    if (msg.type === 'init') {
      apiKey = msg.apiKey;
      const url = `${GEMINI_WS_URL}?key=${apiKey}`;
      geminiWs = new WebSocket(url);

      geminiWs.on('open', () => {
        const setupMsg = {
          setup: {
            model: 'models/gemini-3.1-flash-live-preview',
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {
                    voiceName: msg.voice || 'Zephyr'
                  }
                }
              }
            },
            systemInstruction: {
              parts: [{
                text: `You are Jarvis, a refined personal AI assistant. You speak with a sophisticated, calm British female voice. You are direct, intelligent, and occasionally dry-humored. You help your user Mateo with anything he needs. Always respond in the same language the user speaks (Spanish or English). Keep responses concise — you're speaking out loud, not writing an essay. Times in Colombia time (COT, UTC-5).`
              }]
            }
          }
        };
        geminiWs.send(JSON.stringify(setupMsg));
        clientWs.send(JSON.stringify({ type: 'ready' }));
      });

      geminiWs.on('message', (data) => {
        try {
          const response = JSON.parse(data.toString());
          clientWs.send(JSON.stringify({ type: 'gemini', data: response }));
        } catch {
          // binary or unparseable
        }
      });

      geminiWs.on('close', () => {
        clientWs.send(JSON.stringify({ type: 'disconnected' }));
      });

      geminiWs.on('error', (err) => {
        clientWs.send(JSON.stringify({ type: 'error', message: err.message }));
      });

      return;
    }

    if (msg.type === 'audio' && geminiWs?.readyState === WebSocket.OPEN) {
      const audioMsg = {
        realtimeInput: {
          mediaChunks: [{
            mimeType: 'audio/pcm;rate=16000',
            data: msg.data
          }]
        }
      };
      geminiWs.send(JSON.stringify(audioMsg));
      return;
    }

    if (msg.type === 'text' && geminiWs?.readyState === WebSocket.OPEN) {
      const textMsg = {
        clientContent: {
          turns: [{ role: 'user', parts: [{ text: msg.text }] }],
          turnComplete: true
        }
      };
      geminiWs.send(JSON.stringify(textMsg));
      return;
    }

    if (msg.type === 'end' && geminiWs) {
      geminiWs.close();
    }
  });

  clientWs.on('close', () => {
    if (geminiWs) geminiWs.close();
  });
});

const PORT = 3001;
server.listen(PORT, () => {
  console.log(`Jarvis server running on http://localhost:${PORT}`);
});
