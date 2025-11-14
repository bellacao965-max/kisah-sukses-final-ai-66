import express from 'express';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import OpenAI from 'openai';
import rateLimit from 'express-rate-limit';
import cors from 'cors';

dotenv.config();
const app = express();
const __dirname = path.resolve();

app.use(cors());
app.use(express.json({ limit: '300kb' }));

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

app.use(express.static(path.join(__dirname, 'public')));

app.get('/_health', (req, res) => res.json({ ok: true, ts: Date.now() }));

const OPENAI_KEY = process.env.OPENAI_API_KEY || '';
if (!OPENAI_KEY) {
  console.warn('Warning: OPENAI_API_KEY not set. Set it in environment variables.');
}
const client = new OpenAI({ apiKey: OPENAI_KEY });

app.post('/api/ai', async (req, res) => {
  try {
    const { prompt, temperature = 0.6, max_tokens = 400 } = req.body || {};
    if (!prompt || typeof prompt !== 'string' || prompt.trim().length < 3) {
      return res.status(400).json({ error: 'Prompt invalid or too short' });
    }
    if (!OPENAI_KEY) return res.status(500).json({ error: 'Server missing OpenAI API key' });

    const response = await client.responses.create({
      model: 'gpt-4o-mini',
      input: prompt,
      max_output_tokens: max_tokens,
      temperature
    });

    let text = '';
    try {
      if (response.output && Array.isArray(response.output)) {
        text = response.output.map(o => {
          if (typeof o === 'string') return o;
          if (o.content) {
            if (Array.isArray(o.content)) {
              return o.content.map(c => c.text || c['text'] || '').join('');
            }
            return o.content.text || '';
          }
          return '';
        }).join('\n');
      } else if (response.output_text) {
        text = response.output_text;
      } else {
        text = JSON.stringify(response);
      }
    } catch (err) {
      text = JSON.stringify(response);
    }
    res.json({ text });
  } catch (err) {
    console.error('AI error:', err);
    res.status(500).json({ error: 'AI failed', detail: err?.message || String(err) });
  }
});

app.get('*', (req, res) => {
  const indexPath = path.join(__dirname, 'public', 'index.html');
  if (fs.existsSync(indexPath)) return res.sendFile(indexPath);
  res.status(404).send('Not found');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Server running on port', PORT));
