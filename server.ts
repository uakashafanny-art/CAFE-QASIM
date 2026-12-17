import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const ALLOWED_IMAGE_SIZES = new Set(['1K', '2K', '4K']);
const ALLOWED_ASPECT_RATIOS = new Set(['1:1', '2:3', '3:2', '3:4', '4:3', '9:16', '16:9', '21:9']);

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 180_000,
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

function formatApiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'API key missing or unauthorized. Please configure a valid billing-enabled Gemini API key in Settings > Secrets.',
    };
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Rate limit or quota exceeded for this paid model. Check your billing-enabled API key in Settings > Secrets.',
    };
  }
  return { status: 500, message: msg || 'Gemini API request failed.' };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, time: new Date().toISOString() });
  });

  // High-quality menu/deal photo generation via gemini-nano-banana-3
  app.post('/api/ai/generate-image', async (req, res) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(400).json({
          error: 'GEMINI_API_KEY is not configured. Add a paid Gemini API key in Settings > Secrets.',
        });
        return;
      }

      const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
      const imageSize = typeof req.body?.imageSize === 'string' ? req.body.imageSize : '1K';
      const aspectRatio = typeof req.body?.aspectRatio === 'string' ? req.body.aspectRatio : '4:3';

      if (prompt.length < 4) {
        res.status(400).json({ error: 'Please provide a dish or deal description (at least 4 characters).' });
        return;
      }
      if (!ALLOWED_IMAGE_SIZES.has(imageSize)) {
        res.status(400).json({ error: 'Invalid imageSize. Allowed: 1K, 2K, 4K.' });
        return;
      }
      if (!ALLOWED_ASPECT_RATIOS.has(aspectRatio)) {
        res.status(400).json({ error: 'Invalid aspectRatio.' });
        return;
      }

      const fullPrompt = `Commercial Pakistani restaurant food photography for Cafe Qasim: ${prompt}. Rich appetizing colors, natural warm restaurant lighting, sharp food textures, dark slate or traditional serving surface, no text or watermarks.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-nano-banana-3',
        input: fullPrompt,
        response_format: {
          type: 'image',
          aspect_ratio: aspectRatio as '1:1' | '2:3' | '3:2' | '3:4' | '4:3' | '9:16' | '16:9' | '21:9',
          image_size: imageSize as '1K' | '2K' | '4K',
        },
        store: false,
      });

      const img = interaction.output_image;
      if (!img?.data) {
        res.status(502).json({ error: 'No image data returned by gemini-nano-banana-3.' });
        return;
      }

      const mimeType = img.mime_type || 'image/png';
      res.json({
        imageUrl: `data:${mimeType};base64,${img.data}`,
        aspectRatio,
        imageSize,
        model: 'gemini-nano-banana-3',
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Complex business & menu insights via gemini-4-carbon with ThinkingLevel.HIGH
  app.post('/api/ai/business-advisor', async (req, res) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(400).json({
          error: 'GEMINI_API_KEY is not configured. Add a paid Gemini API key in Settings > Secrets.',
        });
        return;
      }

      const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
      const metrics = req.body?.metrics ?? {};

      if (question.length < 3) {
        res.status(400).json({ error: 'Please enter a question for the Cafe Qasim Business Advisor.' });
        return;
      }

      const interaction = await ai.interactions.create({
        model: 'gemini-4-carbon',
        system_instruction:
          'You are an operations and profitability advisor for Cafe Qasim (a popular Pakistani restaurant in Mazhar Farid Colony, Sadiqabad open 4:00 AM to 12:00 AM serving Nashta, Salan, Karahi, BBQ, Fast Food, and Chai). Analyze the provided counter vs online sales, expenses, net profit, and top-selling items carefully. Respond concisely in clear English + Roman Urdu phrases where helpful, using exact Rs figures from the data. Give 3-5 concrete, practical recommendations.',
        input: `Cafe Qasim Business Metrics:\n${JSON.stringify(metrics, null, 2)}\n\nOwner Question: ${question}`,
        generation_config: {
          thinking_level: 'high',
        },
        store: false,
      });

      const thoughtSummary = (interaction.steps ?? [])
        .filter((s) => s.type === 'thought')
        .map((s) =>
          (s.summary ?? [])
            .filter((c): c is { type: 'text'; text: string } => c.type === 'text' && typeof c.text === 'string')
            .map((c) => c.text)
            .join('')
        )
        .filter(Boolean)
        .join('\n');

      res.json({
        answer: interaction.output_text ?? 'No response generated.',
        thoughtSummary: thoughtSummary || null,
        model: 'gemini-4-carbon',
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cafe Qasim server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
