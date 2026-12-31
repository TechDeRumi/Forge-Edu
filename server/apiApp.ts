import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';

const getApiKey = (): string => (process.env.GEMINI_API_KEY || '').trim();

let cachedAi: GoogleGenAI | null = null;
let cachedAiKey = '';
let cachedAudioAi: GoogleGenAI | null = null;
let cachedAudioAiKey = '';

function getAi(): GoogleGenAI {
  const key = getApiKey();
  if (!cachedAi || cachedAiKey !== key) {
    cachedAi = new GoogleGenAI({
      apiKey: key || 'MISSING_KEY',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedAiKey = key;
  }
  return cachedAi;
}

function getAudioAi(): GoogleGenAI {
  const key = getApiKey();
  if (!cachedAudioAi || cachedAudioAiKey !== key) {
    cachedAudioAi = new GoogleGenAI({
      apiKey: key || 'MISSING_KEY',
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedAudioAiKey = key;
  }
  return cachedAudioAi;
}

const ALLOWED_LANGUAGES = ['English', 'Urdu', 'Turkish', 'Pashto', 'Arabic'] as const;
type AllowedLanguage = (typeof ALLOWED_LANGUAGES)[number];

const ALLOWED_CERT_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
] as const;
type AllowedCertMime = (typeof ALLOWED_CERT_MIME_TYPES)[number];

const MAX_CERT_BYTES = 5 * 1024 * 1024; // 5 MB

interface AskRequestBody {
  question?: unknown;
  lessonTitle?: unknown;
  lessonSummary?: unknown;
  transcriptText?: unknown;
  keyTakeaways?: unknown;
  programTitle?: unknown;
}

interface SpeakRequestBody {
  text?: unknown;
  style?: unknown;
}

interface TranslateRequestBody {
  title?: unknown;
  videoUrl?: unknown;
  notes?: unknown;
  transcript?: unknown;
  summary?: unknown;
  targetLanguage?: unknown;
}

interface GenerateQuizBody {
  courseTitle?: unknown;
  track?: unknown;
  description?: unknown;
  notes?: unknown;
}

interface AnalyzeCertificateBody {
  fileBase64?: unknown;
  mimeType?: unknown;
  mode?: unknown;
  courseTitle?: unknown;
}

function clampString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeMessage(msg: string): string {
  return msg
    .replace(/AIza[0-9A-Za-z\-_]{20,}/g, '[REDACTED]')
    .replace(/Bearer\s+[0-9A-Za-z\-_.]{12,}/gi, 'Bearer [REDACTED]')
    .replace(/sk-[0-9A-Za-z\-_]{16,}/g, '[REDACTED]')
    .slice(0, 320);
}

function extractErrorDetails(err: unknown): { status: number; message: string } {
  const fallback = { status: 500, message: 'AI request failed. Please try again.' };
  if (!err || typeof err !== 'object') return fallback;
  const record = err as { status?: unknown; code?: unknown; message?: unknown };
  const rawStatus =
    typeof record.status === 'number'
      ? record.status
      : typeof record.code === 'number'
      ? record.code
      : 500;
  const status = rawStatus >= 400 && rawStatus <= 599 ? rawStatus : 500;
  const rawMsg =
    typeof record.message === 'string' && record.message.trim()
      ? record.message.trim()
      : fallback.message;
  return { status, message: sanitizeMessage(rawMsg) };
}

function hasValidMagicBytes(buf: Buffer, mime: AllowedCertMime): boolean {
  if (buf.length < 12) return false;
  if (mime === 'image/png') {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }
  if (mime === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === 'image/webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (mime === 'application/pdf') {
    return buf.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  return false;
}

function normalizeHexColor(value: unknown, fallback = '#5045C8'): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^[0-9a-fA-F]{6}$/.test(trimmed)) return `#${trimmed.toUpperCase()}`;
  return fallback;
}

// Lightweight sliding-window rate limiter per client IP
const rateBuckets = new Map<string, number[]>();
function createRateLimiter(bucketName: string, maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
    const key = `${bucketName}:${ip}`;
    const now = Date.now();
    const cutoff = now - windowMs;
    const prev = (rateBuckets.get(key) || []).filter((ts) => ts > cutoff);
    if (prev.length >= maxRequests) {
      const retrySec = Math.max(1, Math.ceil((prev[0] + windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retrySec));
      res.status(429).json({
        error: `Too many requests. Please wait ${retrySec}s and try again.`,
      });
      return;
    }
    prev.push(now);
    rateBuckets.set(key, prev);

    // Opportunistic prune so memory stays bounded
    if (rateBuckets.size > 5000) {
      for (const [k, list] of rateBuckets.entries()) {
        if (list.length === 0 || list[list.length - 1] <= cutoff) {
          rateBuckets.delete(k);
        }
      }
    }
    next();
  };
}

function extractYouTubeId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase();
    if (host === 'youtu.be' || host.endsWith('.youtu.be')) {
      const id = parsed.pathname.slice(1).split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host.endsWith('.youtube.com')) {
      if (parsed.pathname.startsWith('/embed/')) {
        const id = parsed.pathname.split('/embed/')[1]?.split('/')[0] || '';
        return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
      }
      if (parsed.pathname.startsWith('/shorts/')) {
        const id = parsed.pathname.split('/shorts/')[1]?.split('/')[0] || '';
        return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
      }
      const id = parsed.searchParams.get('v') || '';
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    return null;
  } catch {
    return null;
  }
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function formatSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

async function tryFetchYouTubeCaptions(
  videoUrl: string
): Promise<Array<{ timeLabel: string; text: string }> | null> {
  const videoId = extractYouTubeId(videoUrl);
  if (!videoId) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5500);
  try {
    const watchResp = await fetch(`https://www.youtube.com/watch?v=${videoId}&hl=en`, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
    });
    if (!watchResp.ok) return null;
    const html = await watchResp.text();
    const match = html.match(/"captionTracks":(\[[\s\S]*?\])/);
    if (!match) return null;

    let tracks: Array<{ baseUrl?: string; languageCode?: string }> = [];
    try {
      tracks = JSON.parse(match[1]);
    } catch {
      return null;
    }
    if (!Array.isArray(tracks) || tracks.length === 0) return null;

    const chosen = tracks.find((t) => t.languageCode?.startsWith('en')) || tracks[0];
    if (!chosen?.baseUrl) return null;

    const parsedTrackUrl = new URL(chosen.baseUrl);
    if (
      parsedTrackUrl.protocol !== 'https:' ||
      !parsedTrackUrl.hostname.toLowerCase().endsWith('youtube.com')
    ) {
      return null;
    }

    const capResp = await fetch(parsedTrackUrl.toString(), {
      signal: controller.signal,
    });
    if (!capResp.ok) return null;
    const xml = await capResp.text();

    const segments: Array<{ timeLabel: string; text: string }> = [];
    const regex = /<text[^>]*start="([^"]+)"[^>]*>([\s\S]*?)<\/text>/g;
    let m: RegExpExecArray | null;
    let bucketStart = -1;
    let bucketText: string[] = [];

    while ((m = regex.exec(xml)) !== null) {
      const start = Number(m[1]) || 0;
      const clean = decodeHtmlEntities(m[2].replace(/<[^>]+>/g, ''));
      if (!clean) continue;
      if (bucketStart < 0) bucketStart = start;
      bucketText.push(clean);
      if (bucketText.join(' ').length >= 160 || start - bucketStart >= 22) {
        segments.push({
          timeLabel: formatSec(bucketStart),
          text: bucketText.join(' ').trim(),
        });
        bucketStart = -1;
        bucketText = [];
        if (segments.length >= 28) break;
      }
    }
    if (bucketText.length > 0 && segments.length < 28) {
      segments.push({
        timeLabel: formatSec(Math.max(0, bucketStart)),
        text: bucketText.join(' ').trim(),
      });
    }

    return segments.length > 0 ? segments : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function parseJsonObject<T>(raw: string): T | null {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate) as T;
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(candidate.slice(start, end + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

export function createApiApp(): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Defense-in-depth HTTP security headers (iframe-compatible)
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  // Global rate limiter for API routes
  const apiLimiter = createRateLimiter('api', 120, 60_000);
  const aiLimiter = createRateLimiter('ai', 20, 60_000);
  const streamLimiter = createRateLimiter('stream', 10, 60_000);
  app.use('/api', apiLimiter);

  // Larger JSON body ONLY for multimodal certificate/badge upload analysis
  app.post(
    '/api/certificate/analyze',
    aiLimiter,
    express.json({ limit: '8mb' }),
    async (req: Request, res: Response) => {
      if (!getApiKey()) {
        res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
        return;
      }

      const body = (req.body || {}) as AnalyzeCertificateBody;
      const rawMime = clampString(body.mimeType, 40).toLowerCase() as AllowedCertMime;
      if (!ALLOWED_CERT_MIME_TYPES.includes(rawMime)) {
        res.status(400).json({
          error: 'Unsupported file type. Upload a PNG, JPG, WebP image, or PDF document.',
        });
        return;
      }

      const rawBase64 = typeof body.fileBase64 === 'string' ? body.fileBase64.trim() : '';
      const cleanBase64 = rawBase64.replace(/^data:[^;]+;base64,/i, '').replace(/\s+/g, '');
      if (!cleanBase64 || !/^[A-Za-z0-9+/=]+$/.test(cleanBase64)) {
        res.status(400).json({ error: 'Invalid uploaded file encoding.' });
        return;
      }

      const decoded = Buffer.from(cleanBase64, 'base64');
      if (decoded.length === 0 || decoded.length > MAX_CERT_BYTES) {
        res.status(400).json({ error: 'Uploaded file must be between 1 byte and 5 MB.' });
        return;
      }

      if (!hasValidMagicBytes(decoded, rawMime)) {
        res.status(400).json({
          error: 'File content does not match the declared PNG, JPG, WebP, or PDF format.',
        });
        return;
      }

      const mode = body.mode === 'badge' ? 'badge' : 'certificate';
      const courseTitle = clampString(body.courseTitle, 140);

      const prompt = [
        `Analyze this uploaded ${mode} carefully.`,
        'Extract all printed details so we can auto-fill the credential designer form.',
        courseTitle ? `Target course context: ${courseTitle}` : '',
        'Choose the dominant brand/border color as a 6-digit hex code (#RRGGBB).',
        'If a field is not explicitly printed on the image/document, infer a crisp, sensible value matching the issuer branding.',
        'For issuerType, pick one of: "trainer", "school", "company", "forge".',
      ]
        .filter(Boolean)
        .join('\n');

      try {
        const interaction = await getAi().interactions.create({
          model: 'gemini-helium',
          input: [
            {
              type: rawMime === 'application/pdf' ? 'document' : 'image',
              mime_type: rawMime,
              data: cleanBase64,
            },
            {
              type: 'text',
              text: prompt,
            },
          ],
          system_instruction:
            'You are a credential design analyst. Extract accurate text, branding color, issuer, title, seal text, and signer details from uploaded certificates and digital badges.',
          generation_config: { thinking_level: 'minimal' },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                issuerName: { type: 'string', description: 'Organization, school, company, or trainer name' },
                issuerType: {
                  type: 'string',
                  enum: ['trainer', 'school', 'company', 'forge'],
                },
                certificateTitle: { type: 'string', description: 'Main heading/title of the certificate' },
                badgeLabel: { type: 'string', description: 'Short badge title/designation' },
                subtitle: { type: 'string', description: 'Citation or award statement sentence' },
                accentColor: { type: 'string', description: 'Dominant brand hex color like #5045C8' },
                sealText: { type: 'string', description: 'Short seal/stamp label e.g. VERIFIED 2026' },
                signerName: { type: 'string', description: 'Name of authorizing signer if present' },
                signerTitle: { type: 'string', description: 'Role/title of authorizing signer if present' },
                summaryNote: { type: 'string', description: 'One short sentence summarizing what was detected' },
              },
              required: [
                'issuerName',
                'issuerType',
                'certificateTitle',
                'badgeLabel',
                'subtitle',
                'accentColor',
                'sealText',
                'summaryNote',
              ],
            },
          },
          store: false,
        });

        const parsed = parseJsonObject<{
          issuerName?: string;
          issuerType?: string;
          certificateTitle?: string;
          badgeLabel?: string;
          subtitle?: string;
          accentColor?: string;
          sealText?: string;
          signerName?: string;
          signerTitle?: string;
          summaryNote?: string;
        }>(interaction.output_text || '');

        if (!parsed) {
          res.status(502).json({
            error: 'Could not read details from that upload. Try a clearer image or PDF.',
          });
          return;
        }

        const safeIssuerType =
          parsed.issuerType === 'school' ||
          parsed.issuerType === 'company' ||
          parsed.issuerType === 'trainer' ||
          parsed.issuerType === 'forge'
            ? parsed.issuerType
            : 'company';

        res.json({
          extracted: {
            issuerName: clampString(parsed.issuerName, 120),
            issuerType: safeIssuerType,
            certificateTitle: clampString(parsed.certificateTitle, 100),
            badgeLabel: clampString(parsed.badgeLabel, 60),
            subtitle: clampString(parsed.subtitle, 220),
            accentColor: normalizeHexColor(parsed.accentColor, '#5045C8'),
            sealText: clampString(parsed.sealText, 40),
            signerName: clampString(parsed.signerName, 80),
            signerTitle: clampString(parsed.signerTitle, 80),
          },
          summaryNote:
            clampString(parsed.summaryNote, 220) ||
            `Extracted ${mode} branding and text fields.`,
        });
      } catch (err) {
        const { status, message } = extractErrorDetails(err);
        console.error('Certificate analyze error:', status, message);
        res.status(status).json({ error: message });
      }
    }
  );

  // Strict 1 MB limit for all other JSON API endpoints
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, aiConfigured: Boolean(getApiKey()) });
  });

  app.post('/api/ai-trainer/ask', aiLimiter, async (req: Request, res: Response) => {
    if (!getApiKey()) {
      res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      return;
    }

    const body = (req.body || {}) as AskRequestBody;
    const question = clampString(body.question, 600);
    if (question.length < 2) {
      res.status(400).json({ error: 'Please enter a valid question for the AI trainer.' });
      return;
    }

    const lessonTitle = clampString(body.lessonTitle, 160) || 'Current Lesson';
    const programTitle = clampString(body.programTitle, 160) || 'Forge Program';
    const lessonSummary = clampString(body.lessonSummary, 800);
    const transcriptText = clampString(body.transcriptText, 2400);
    const keyTakeaways = Array.isArray(body.keyTakeaways)
      ? body.keyTakeaways
          .filter((item): item is string => typeof item === 'string')
          .map((item) => item.trim().slice(0, 240))
          .slice(0, 6)
          .join('\n- ')
      : '';

    const systemInstruction = [
      'You are an executive business school AI Trainer teaching inside the Forge virtual campus.',
      'Speak directly to the learner in a warm, clear, practical tone (avoid markdown headings or filler).',
      'Keep answers concise (2 to 4 crisp sentences, or up to 3 short numbered action steps when asked for how-to guidance).',
      'Ground your answer in the lesson context below and connect ideas to real workplace execution.',
      `Program: ${programTitle}`,
      `Lesson: ${lessonTitle}`,
      lessonSummary ? `Summary: ${lessonSummary}` : '',
      keyTakeaways ? `Key Takeaways:\n- ${keyTakeaways}` : '',
      transcriptText ? `Lesson Transcript:\n${transcriptText}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const interaction = await getAi().interactions.create({
        model: 'gemini-helium',
        input: question,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'minimal' },
        store: false,
      });

      const answer = (interaction.output_text || '').trim();
      if (!answer) {
        res.status(502).json({ error: 'AI trainer returned an empty response.' });
        return;
      }

      res.json({ answer });
    } catch (err) {
      const { status, message } = extractErrorDetails(err);
      console.error('AI trainer ask error:', status, message);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai-trainer/speak', aiLimiter, async (req: Request, res: Response) => {
    if (!getApiKey()) {
      res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      return;
    }

    const body = (req.body || {}) as SpeakRequestBody;
    const text = clampString(body.text, 1500);
    if (text.length < 2) {
      res.status(400).json({ error: 'Narration text is required.' });
      return;
    }

    const style =
      clampString(body.style, 180) ||
      'Warm, confident executive instructor teaching clearly at a natural studio pace';

    try {
      const interaction = await getAudioAi().interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text,
            annotations: [{ type: 'speech_metadata', style }],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ language: 'en-US', voice: 'Kore' }],
        },
        store: false,
      });

      const audioBase64 = interaction.output_audio?.data;
      if (!audioBase64) {
        res.status(502).json({ error: 'No audio data was returned by the voice synthesizer.' });
        return;
      }

      res.json({
        audioBase64,
        mimeType: 'audio/wav',
      });
    } catch (err) {
      const { status, message } = extractErrorDetails(err);
      console.error('AI trainer speak error:', status, message);
      res.status(status).json({ error: message });
    }
  });

  // Multilingual Video & Reading Translation (word-for-word) & Summary
  app.post('/api/video/translate', aiLimiter, async (req: Request, res: Response) => {
    if (!getApiKey()) {
      res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      return;
    }

    const body = (req.body || {}) as TranslateRequestBody;
    const rawLang = clampString(body.targetLanguage, 20) as AllowedLanguage;
    if (!ALLOWED_LANGUAGES.includes(rawLang)) {
      res.status(400).json({
        error: `Language must be one of: ${ALLOWED_LANGUAGES.join(', ')}.`,
      });
      return;
    }

    const title = clampString(body.title, 180) || 'Video Lesson';
    const videoUrl = clampString(body.videoUrl, 500);
    const notes = clampString(body.notes, 2000);
    const pastedTranscript = clampString(body.transcript, 9000);
    const summaryInput = clampString(body.summary, 1500);
    const rtl = rawLang === 'Urdu' || rawLang === 'Pashto' || rawLang === 'Arabic';

    let sourceUsed: 'captions' | 'transcript' | 'notes' = 'notes';
    let sourceSegments: Array<{ timeLabel: string; text: string }> = [];

    if (pastedTranscript.length >= 20) {
      sourceUsed = 'transcript';
      const lines = pastedTranscript
        .split(/\n+/)
        .map((l) => l.trim())
        .filter(Boolean);
      sourceSegments = lines.slice(0, 28).map((line, idx) => {
        const tm = line.match(/^(\d{1,2}:\d{2})\s*[-—:]?\s*(.*)$/);
        if (tm && tm[2]) return { timeLabel: tm[1], text: tm[2].trim() };
        return { timeLabel: formatSec(idx * 25), text: line };
      });
    } else if (videoUrl.startsWith('https://')) {
      const fetched = await tryFetchYouTubeCaptions(videoUrl);
      if (fetched && fetched.length > 0) {
        sourceUsed = 'captions';
        sourceSegments = fetched;
      }
    }

    if (sourceSegments.length === 0) {
      sourceUsed = 'notes';
      const combined = [title, summaryInput, notes].filter(Boolean).join('. ');
      const sentences = combined
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 2)
        .slice(0, 12);
      sourceSegments =
        sentences.length > 0
          ? sentences.map((s, i) => ({ timeLabel: formatSec(i * 30), text: s }))
          : [{ timeLabel: '00:00', text: title }];
    }

    const scriptInstruction =
      rawLang === 'Urdu'
        ? 'Write ALL translated fields, summary, keyPoints, and vocabulary meanings in natural, accurate Urdu script (اردو).'
        : rawLang === 'Pashto'
        ? 'Write ALL translated fields, summary, keyPoints, and vocabulary meanings in natural, accurate Pashto script (پښتو).'
        : rawLang === 'Arabic'
        ? 'Write ALL translated fields, summary, keyPoints, and vocabulary meanings in clear, accurate Modern Standard Arabic (العربية).'
        : rawLang === 'Turkish'
        ? 'Write ALL translated fields, summary, keyPoints, and vocabulary meanings in clear, natural Turkish (Türkçe).'
        : 'Write ALL translated fields, summary, keyPoints, and vocabulary meanings in clear, crisp English.';

    const prompt = [
      `Target language: ${rawLang}`,
      scriptInstruction,
      'You are an expert educational translator. Translate EVERY segment accurately, preserving every word, number, and meaning with zero omissions.',
      `Lesson Title: ${title}`,
      'Source segments to translate:',
      JSON.stringify(sourceSegments),
    ].join('\n');

    try {
      const interaction = await getAi().interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'You produce accurate, complete word-for-word educational translations and return strict JSON only.',
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              keyPoints: { type: 'array', items: { type: 'string' } },
              vocabulary: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    term: { type: 'string' },
                    meaning: { type: 'string' },
                  },
                  required: ['term', 'meaning'],
                },
              },
              segments: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    timeLabel: { type: 'string' },
                    original: { type: 'string' },
                    translated: { type: 'string' },
                  },
                  required: ['timeLabel', 'original', 'translated'],
                },
              },
            },
            required: ['summary', 'keyPoints', 'vocabulary', 'segments'],
          },
        },
        store: false,
      });

      const parsed = parseJsonObject<{
        summary?: string;
        keyPoints?: string[];
        vocabulary?: Array<{ term?: string; meaning?: string }>;
        segments?: Array<{ timeLabel?: string; original?: string; translated?: string }>;
      }>(interaction.output_text || '');

      if (!parsed || !parsed.summary || !Array.isArray(parsed.segments)) {
        res.status(502).json({
          error: 'Translation service returned an unexpected format. Please try again.',
        });
        return;
      }

      res.json({
        language: rawLang,
        rtl,
        sourceUsed,
        summary: String(parsed.summary).trim(),
        keyPoints: Array.isArray(parsed.keyPoints)
          ? parsed.keyPoints.map((k) => String(k).trim()).filter(Boolean).slice(0, 6)
          : [],
        vocabulary: Array.isArray(parsed.vocabulary)
          ? parsed.vocabulary
              .map((v) => ({
                term: String(v?.term || '').trim(),
                meaning: String(v?.meaning || '').trim(),
              }))
              .filter((v) => v.term && v.meaning)
              .slice(0, 10)
          : [],
        segments: parsed.segments.map((s, idx) => ({
          timeLabel: String(s?.timeLabel || sourceSegments[idx]?.timeLabel || '00:00'),
          original: String(s?.original || sourceSegments[idx]?.text || ''),
          translated: String(s?.translated || ''),
        })),
      });
    } catch (err) {
      const { status, message } = extractErrorDetails(err);
      console.error('Video translate error:', status, message);
      res.status(status).json({ error: message });
    }
  });

  // Fast AI Final Quiz Draft Generator for Trainers / Schools / Companies
  app.post('/api/quiz/generate', aiLimiter, async (req: Request, res: Response) => {
    if (!getApiKey()) {
      res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      return;
    }

    const body = (req.body || {}) as GenerateQuizBody;
    const courseTitle = clampString(body.courseTitle, 160);
    const track = clampString(body.track, 60);
    const description = clampString(body.description, 1200);
    const notes = clampString(body.notes, 3000);

    if (courseTitle.length < 2) {
      res.status(400).json({ error: 'Course title is required to generate quiz questions.' });
      return;
    }

    const prompt = [
      'Create a 4-question multiple choice final assessment quiz to verify practical learner mastery.',
      'Each question must have exactly 4 distinct options, a 0-based correctIndex (0, 1, 2, or 3), and a crisp 1-sentence explanation.',
      `Course Title: ${courseTitle}`,
      track ? `Track: ${track}` : '',
      description ? `Description: ${description}` : '',
      notes ? `Lesson / Topic Notes: ${notes}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const interaction = await getAi().interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'You design fair, clear, practical course assessment questions and return strict JSON only.',
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    question: { type: 'string' },
                    options: {
                      type: 'array',
                      items: { type: 'string' },
                    },
                    correctIndex: { type: 'integer' },
                    explanation: { type: 'string' },
                  },
                  required: ['question', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['questions'],
          },
        },
        store: false,
      });

      const parsed = parseJsonObject<{
        questions?: Array<{
          question?: string;
          options?: string[];
          correctIndex?: number;
          explanation?: string;
        }>;
      }>(interaction.output_text || '');

      if (!parsed || !Array.isArray(parsed.questions) || parsed.questions.length === 0) {
        res.status(502).json({ error: 'Could not generate quiz questions. Please try again.' });
        return;
      }

      const questions = parsed.questions.slice(0, 6).map((q, idx) => {
        const opts = Array.isArray(q.options)
          ? q.options.map((o) => String(o).trim().slice(0, 180)).slice(0, 4)
          : [];
        while (opts.length < 4) opts.push(`Option ${opts.length + 1}`);
        const rawIdx = Number(q.correctIndex);
        const correctIndex = Number.isFinite(rawIdx) && rawIdx >= 0 && rawIdx < 4 ? Math.floor(rawIdx) : 0;
        return {
          id: `q_${Date.now()}_${idx}`,
          question: String(q.question || '').trim().slice(0, 300),
          options: opts,
          correctIndex,
          explanation: String(q.explanation || '').trim().slice(0, 300),
        };
      });

      res.json({ questions });
    } catch (err) {
      const { status, message } = extractErrorDetails(err);
      console.error('Quiz generate error:', status, message);
      res.status(status).json({ error: message });
    }
  });

  // ------------------------------------------------------------------
  // RTMP Live Streaming Support (Livepeer / Mux / Cloudflare / Manual)
  // ------------------------------------------------------------------
  function getStreamProviderConfig() {
    const livepeerKey = (process.env.LIVEPEER_API_KEY || '').trim();
    const muxId = (process.env.MUX_TOKEN_ID || '').trim();
    const muxSecret = (process.env.MUX_TOKEN_SECRET || '').trim();
    const cfAccountId = (process.env.CLOUDFLARE_ACCOUNT_ID || '').trim();
    const cfToken = (process.env.CLOUDFLARE_STREAM_TOKEN || '').trim();
    const customRtmpBase = (process.env.RTMP_INGEST_URL || '').trim();

    if (livepeerKey) {
      return {
        provider: 'livepeer' as const,
        providerConfigured: true,
        rtmpIngestBase: customRtmpBase || 'rtmp://rtmp.livepeer.com/live',
        supportsHls: true,
      };
    }
    if (muxId && muxSecret) {
      return {
        provider: 'mux' as const,
        providerConfigured: true,
        rtmpIngestBase: customRtmpBase || 'rtmps://global-live.mux.com:443/app',
        supportsHls: true,
      };
    }
    if (cfAccountId && cfToken) {
      return {
        provider: 'cloudflare' as const,
        providerConfigured: true,
        rtmpIngestBase: customRtmpBase || 'rtmps://live.cloudflare.com:443/live/',
        supportsHls: true,
      };
    }
    return {
      provider: 'manual' as const,
      providerConfigured: Boolean(customRtmpBase),
      rtmpIngestBase: customRtmpBase,
      supportsHls: true,
    };
  }

  function generateForgeStreamKey(): string {
    const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
    const part = (len: number) =>
      Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    return `frg_live_${part(6)}_${part(10)}`;
  }

  app.get('/api/stream/config', (_req: Request, res: Response) => {
    res.json(getStreamProviderConfig());
  });

  app.post('/api/stream/create', streamLimiter, async (req: Request, res: Response) => {
    const title = clampString((req.body as { title?: unknown })?.title, 120) || 'Forge Live Session';
    const cfg = getStreamProviderConfig();

    try {
      if (cfg.provider === 'livepeer') {
        const key = (process.env.LIVEPEER_API_KEY || '').trim();
        const resp = await fetch('https://livepeer.studio/api/stream', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${key}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ name: title }),
        });
        if (!resp.ok) {
          const text = await resp.text();
          res.status(resp.status).json({ error: `Livepeer error: ${sanitizeMessage(text)}` });
          return;
        }
        const data = (await resp.json()) as {
          streamKey?: string;
          playbackId?: string;
        };
        res.json({
          provider: 'livepeer',
          providerConfigured: true,
          rtmpIngestUrl: cfg.rtmpIngestBase,
          streamKey: data.streamKey || '',
          playbackUrl: data.playbackId
            ? `https://livepeercdn.studio/hls/${data.playbackId}/index.m3u8`
            : '',
          note: 'Stream provisioned via Livepeer Studio. Paste the RTMP URL and Stream Key into OBS Studio or StreamYard.',
        });
        return;
      }

      if (cfg.provider === 'mux') {
        const id = (process.env.MUX_TOKEN_ID || '').trim();
        const secret = (process.env.MUX_TOKEN_SECRET || '').trim();
        const basic = Buffer.from(`${id}:${secret}`).toString('base64');
        const resp = await fetch('https://api.mux.com/video/v1/live-streams', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${basic}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            playback_policy: ['public'],
            new_asset_settings: { playback_policy: ['public'] },
          }),
        });
        if (!resp.ok) {
          const text = await resp.text();
          res.status(resp.status).json({ error: `Mux error: ${sanitizeMessage(text)}` });
          return;
        }
        const json = (await resp.json()) as {
          data?: { stream_key?: string; playback_ids?: Array<{ id?: string }> };
        };
        const playbackId = json.data?.playback_ids?.[0]?.id || '';
        res.json({
          provider: 'mux',
          providerConfigured: true,
          rtmpIngestUrl: cfg.rtmpIngestBase,
          streamKey: json.data?.stream_key || '',
          playbackUrl: playbackId ? `https://stream.mux.com/${playbackId}.m3u8` : '',
          note: 'Stream provisioned via Mux Live. Paste the RTMP URL and Stream Key into OBS Studio or StreamYard.',
        });
        return;
      }

      if (cfg.provider === 'cloudflare') {
        const accountId = (process.env.CLOUDFLARE_ACCOUNT_ID || '').trim();
        const token = (process.env.CLOUDFLARE_STREAM_TOKEN || '').trim();
        const resp = await fetch(
          `https://api.cloudflare.com/client/v4/accounts/${accountId}/stream/live_inputs`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ meta: { name: title }, recording: { mode: 'automatic' } }),
          }
        );
        if (!resp.ok) {
          const text = await resp.text();
          res.status(resp.status).json({ error: `Cloudflare Stream error: ${sanitizeMessage(text)}` });
          return;
        }
        const json = (await resp.json()) as {
          result?: {
            uid?: string;
            rtmps?: { url?: string; streamKey?: string };
          };
        };
        const uid = json.result?.uid || '';
        res.json({
          provider: 'cloudflare',
          providerConfigured: true,
          rtmpIngestUrl: json.result?.rtmps?.url || cfg.rtmpIngestBase,
          streamKey: json.result?.rtmps?.streamKey || '',
          playbackUrl: uid
            ? `https://videodelivery.net/${uid}/manifest/video.m3u8`
            : '',
          note: 'Stream provisioned via Cloudflare Stream. Paste the RTMPS URL and Stream Key into OBS Studio or StreamYard.',
        });
        return;
      }

      res.json({
        provider: 'manual',
        providerConfigured: Boolean(cfg.rtmpIngestBase),
        rtmpIngestUrl: cfg.rtmpIngestBase || '',
        streamKey: generateForgeStreamKey(),
        playbackUrl: '',
        note: cfg.rtmpIngestBase
          ? 'Using your configured RTMP_INGEST_URL. Add your HLS (.m3u8) or YouTube/Vimeo/Twitch live playback URL below.'
          : 'No cloud RTMP provider API key is set on the server yet. Paste your own RTMP ingest URL + HLS (.m3u8) playback URL (or a YouTube Live / Vimeo Live / Twitch URL), or add LIVEPEER_API_KEY / MUX_TOKEN_ID / CLOUDFLARE_STREAM_TOKEN to server env for 1-click provisioning.',
      });
    } catch (err) {
      const { status, message } = extractErrorDetails(err);
      console.error('Stream create error:', status, message);
      res.status(status).json({ error: message });
    }
  });

  // Safe JSON error handler for malformed payloads / oversized bodies
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err && typeof err === 'object' && 'type' in err) {
      const type = String((err as { type?: unknown }).type || '');
      if (type === 'entity.too.large') {
        res.status(413).json({ error: 'Uploaded payload is too large. Please keep files under 5 MB.' });
        return;
      }
      if (type === 'entity.parse.failed') {
        res.status(400).json({ error: 'Invalid JSON request body.' });
        return;
      }
    }
    next(err);
  });

  return app;
}
