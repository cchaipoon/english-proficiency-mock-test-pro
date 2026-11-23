import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import {
  evaluateWritingLocally,
  evaluateSpeakingLocally,
  generateQuickFeedbackLocally,
} from './src/utils/localEvaluator';
import { resolveBuyMeACoffeeUrl, DEFAULT_BUYMEACOFFEE_USERNAME } from './src/config/supportConfig';
import {
  ACADEMIC_SET_COUNT,
  GT_SET_COUNT,
  TOTAL_SET_COUNT,
  LEGAL_DISCLAIMER_TEXT,
} from './src/config/examCatalogConfig';

dotenv.config();

const app = express();
const PORT = 3000;

// Hide Express server fingerprint
app.disable('x-powered-by');

// Tight JSON payload limit to prevent memory/CPU exhaustion
app.use(express.json({ limit: '100kb' }));

// Defense-in-depth HTTP security headers (iframe-compatible for preview embedding)
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), payment=(), microphone=(self)');
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// Bounded in-memory rate limiter for evaluation endpoints (60 req / min per IP)
const EVAL_RATE_WINDOW_MS = 60_000;
const EVAL_RATE_MAX_REQUESTS = 60;
const evalRateBuckets = new Map<string, { count: number; resetAt: number }>();

function evaluationRateLimiter(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const forwarded = req.headers['x-forwarded-for'];
  const rawIp =
    (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : '') ||
    req.socket.remoteAddress ||
    'unknown';
  const now = Date.now();

  if (evalRateBuckets.size > 5000) {
    for (const [key, entry] of evalRateBuckets.entries()) {
      if (entry.resetAt <= now) evalRateBuckets.delete(key);
    }
  }

  const existing = evalRateBuckets.get(rawIp);
  if (!existing || existing.resetAt <= now) {
    evalRateBuckets.set(rawIp, { count: 1, resetAt: now + EVAL_RATE_WINDOW_MS });
    return next();
  }

  if (existing.count >= EVAL_RATE_MAX_REQUESTS) {
    return res.status(429).json({
      error: 'Too many evaluation requests. Please wait a minute and try again.',
    });
  }

  existing.count += 1;
  return next();
}

const ALLOWED_TASK_TYPES = new Set(['task1', 'task2', 'chart', 'letter', 'essay']);
const ALLOWED_LETTER_STYLES = new Set(['Formal', 'Semi-Formal', 'Informal']);
const MAX_ESSAY_LENGTH = 25_000;
const MAX_QUICK_TEXT_LENGTH = 5_000;
const MAX_SPEAKING_ITEMS = 30;
const MAX_SPEAKING_ANSWER_LENGTH = 10_000;

// Health check (100% zero-cost local rubric mode — no external paid APIs)
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    zeroCostLocalMode: true,
    externalPaidApisEnabled: false,
    timestamp: new Date().toISOString(),
  });
});

// Google Play Store - Digital Asset Links (Trusted Web Activity verification)
app.get(['/.well-known/assetlinks.json', '/assetlinks.json'], (req, res) => {
  const assetLinksPath = path.join(process.cwd(), 'public', '.well-known', 'assetlinks.json');
  if (fs.existsSync(assetLinksPath)) {
    res.setHeader('Content-Type', 'application/json');
    return res.sendFile(assetLinksPath);
  }
  return res.json([
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: 'com.engmocktest.proficiency.pro',
        sha256_cert_fingerprints: [
          '14:6D:E9:7F:02:CD:EA:9F:AE:A0:EC:3B:9C:5F:A7:28:B1:0F:70:92:5D:87:69:B8:26:0C:6D:E9:7F:02:CD:EA',
        ],
      },
    },
  ]);
});

// Apple App Store - Universal Links & Web Credentials
app.get(['/.well-known/apple-app-site-association', '/apple-app-site-association'], (req, res) => {
  const applePath = path.join(process.cwd(), 'public', '.well-known', 'apple-app-site-association');
  if (fs.existsSync(applePath)) {
    res.setHeader('Content-Type', 'application/json');
    return res.sendFile(applePath);
  }
  return res.json({
    applinks: {
      apps: [],
      details: [
        {
          appID: 'TEAMID12345.com.engmocktest.proficiency.pro',
          paths: ['*'],
        },
      ],
    },
    webcredentials: {
      apps: ['TEAMID12345.com.engmocktest.proficiency.pro'],
    },
  });
});

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Privacy Policy Page (Required for Apple App Store & Google Play Store listings)
app.get('/privacy', (req, res) => {
  if (req.accepts(['html', 'json']) === 'json') {
    return res.json({
      appName: 'English Proficiency Mock Test Pro (IELTS® Format)',
      shortName: 'EngMock Pro',
      lastUpdated: '2026-11-23',
      dataStorage: 'All practice answers, essays, band estimates, and history logs are stored locally in your browser via localStorage.',
      microphoneUsage: 'Microphone access is optional and used strictly on-device for Speaking practice speech-to-text transcription. Audio streams are never uploaded or stored on any server.',
      localEvaluation: 'All Listening, Reading, Writing, and Speaking evaluations run 100% locally on your device using a free on-device rubric engine with zero external API calls.',
      disclaimer: LEGAL_DISCLAIMER_TEXT,
    });
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Privacy Policy - English Proficiency Mock Test Pro (IELTS® Format)</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #f5f5f4; color: #1c1917; margin: 0; padding: 2rem 1rem; line-height: 1.65; }
    .card { max-width: 760px; margin: 0 auto; background: #fff; border: 1px solid #e7e5e4; border-radius: 16px; padding: 2rem; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
    h1 { margin-top: 0; font-size: 1.6rem; color: #1c1917; }
    h2 { font-size: 1.1rem; margin-top: 1.5rem; color: #292524; }
    .badge { display: inline-block; background: #fee2e2; color: #b91c1c; font-weight: 700; font-size: 0.75rem; padding: 0.25rem 0.6rem; border-radius: 999px; margin-bottom: 0.75rem; }
    .disclaimer { margin-top: 1.75rem; padding: 1rem; background: #fafaf9; border: 1px solid #e7e5e4; border-radius: 12px; font-size: 0.85rem; color: #57534e; }
    a { color: #dc2626; font-weight: 600; text-decoration: none; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <div class="card">
    <span class="badge">EngMock Pro • Privacy Policy</span>
    <h1>Privacy Policy — English Proficiency Mock Test Pro (IELTS® Format)</h1>
    <p><strong>Effective Date:</strong> November 23, 2026</p>
    <h2>1. Local On-Device Storage</h2>
    <p>Practice test answers, drafted essays, target scores, and progress history are stored exclusively on your device using browser <code>localStorage</code>. We do not collect, sell, rent, or transmit personal user data.</p>
    <h2>2. Microphone &amp; Speech Recognition</h2>
    <p>Microphone access is requested only when you activate the Speaking practice module. Speech recognition runs through your browser's Web Speech API to transcribe responses locally; audio recordings are never uploaded or stored on any server.</p>
    <h2>3. 100% On-Device Practice Evaluation (Zero External APIs)</h2>
    <p>All Listening, Reading, Writing, and Speaking evaluations run directly in your browser using our free standardized 9-band on-device rubric engine. Your essays and spoken transcripts never leave your device and require no paid API calls or accounts.</p>
    <h2>4. Portable Backups &amp; Data Deletion</h2>
    <p>You can export or restore your local progress as a portable JSON file at any time, or clear your saved responses, scores, or attempt history using the in-app Reset Section or Clear History controls, or by clearing your browser storage.</p>
    <div class="disclaimer">${escapeHtmlAttr(LEGAL_DISCLAIMER_TEXT)}</div>
    <p style="margin-top: 1.5rem;"><a href="/">&larr; Return to English Proficiency Mock Test Pro</a> &nbsp;|&nbsp; <a href="/terms">Terms of Use</a> &nbsp;|&nbsp; <a href="/support">Support &amp; Help</a></p>
  </div>
</body>
</html>`);
});

// Terms of Use Page
app.get('/terms', (req, res) => {
  if (req.accepts(['html', 'json']) === 'json') {
    return res.json({
      appName: 'English Proficiency Mock Test Pro (IELTS® Format)',
      shortName: 'EngMock Pro',
      lastUpdated: '2026-11-23',
      catalogSize: {
        total: TOTAL_SET_COUNT,
        academic: ACADEMIC_SET_COUNT,
        generalTraining: GT_SET_COUNT,
      },
      permittedUse: 'Free personal exam preparation, classroom study, and non-commercial tutoring. Practice materials and unofficial scores may not be misrepresented as official IELTS® test papers or score reports.',
      voluntarySupport: 'Optional tips via Buy Me a Coffee are voluntary, processed solely by Buy Me a Coffee, generally non-refundable, and do not gate any app features.',
      disclaimer: LEGAL_DISCLAIMER_TEXT,
    });
  }
  const staticTermsPath = path.join(process.cwd(), 'public', 'terms', 'index.html');
  if (fs.existsSync(staticTermsPath)) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    const html = fs
      .readFileSync(staticTermsPath, 'utf-8')
      .replace(/href="\.\.\//g, 'href="/');
    return res.send(html);
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.send(`<!doctype html><html lang="en"><head><meta charset="UTF-8" /><title>Terms of Use</title></head><body><p>${escapeHtmlAttr(LEGAL_DISCLAIMER_TEXT)}</p><p><a href="/">Return</a></p></body></html>`);
});

// Support Page
app.get('/support', (req, res) => {
  const bmcUrl = resolveBuyMeACoffeeUrl(
    process.env.VITE_BUYMEACOFFEE_USERNAME || DEFAULT_BUYMEACOFFEE_USERNAME,
    process.env.VITE_BUYMEACOFFEE_URL
  );
  if (req.accepts(['html', 'json']) === 'json') {
    return res.json({
      appName: 'English Proficiency Mock Test Pro (IELTS® Format)',
      shortName: 'EngMock Pro',
      packageId: 'com.engmocktest.proficiency.pro',
      cost: '100% Free — No subscriptions, no accounts, and zero external API fees.',
      supportCreatorUrl: bmcUrl,
      supportTopics: [
        'Listening Multi-Voice Audio Playback & Browser Speech Synthesis',
        'Reading Passage Timers & Academic vs. General Training Scoring',
        '100% Free On-Device Writing & Speaking Rubric Assessment (Offline Ready)',
        'Installing as a Free PWA on iOS, Android, or Desktop',
      ],
      disclaimer: LEGAL_DISCLAIMER_TEXT,
    });
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Support - English Proficiency Mock Test Pro (IELTS® Format)</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #f5f5f4; color: #1c1917; margin: 0; padding: 2rem 1rem; line-height: 1.65; }
    .card { max-width: 760px; margin: 0 auto; background: #fff; border: 1px solid #e7e5e4; border-radius: 16px; padding: 2rem; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
    h1 { margin-top: 0; font-size: 1.6rem; color: #1c1917; }
    h2 { font-size: 1.1rem; margin-top: 1.5rem; color: #292524; }
    .badge { display: inline-block; background: #dbeafe; color: #1d4ed8; font-weight: 700; font-size: 0.75rem; padding: 0.25rem 0.6rem; border-radius: 999px; margin-bottom: 0.75rem; }
    ul { padding-left: 1.25rem; }
    li { margin-bottom: 0.5rem; }
    .support-box { margin-top: 1.5rem; padding: 1.25rem; background: #fffbeb; border: 1px solid #fde68a; border-radius: 12px; }
    .support-box h2 { margin-top: 0; font-size: 1.05rem; color: #1c1917; }
    .bmc-btn { display: inline-flex; align-items: center; gap: 0.5rem; margin-top: 0.5rem; padding: 0.65rem 1.15rem; border-radius: 10px; background: #FFDD00; color: #1c1917 !important; border: 1px solid #eab308; font-weight: 700; font-size: 0.9rem; text-decoration: none !important; }
    .bmc-btn:hover { background: #f2d100; }
    .disclaimer { margin-top: 1.75rem; padding: 1rem; background: #fafaf9; border: 1px solid #e7e5e4; border-radius: 12px; font-size: 0.85rem; color: #57534e; }
    a { color: #dc2626; font-weight: 600; text-decoration: none; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <div class="card">
    <span class="badge">EngMock Pro • Support Center</span>
    <h1>Support — English Proficiency Mock Test Pro (IELTS® Format)</h1>
    <p>English Proficiency Mock Test Pro is 100% free to use with all ${TOTAL_SET_COUNT.toLocaleString()} practice sets (${ACADEMIC_SET_COUNT} Academic &amp; ${GT_SET_COUNT} General Training) and on-device band scoring built in—no sign-up, subscription, or paid API keys required.</p>
    <h2>Frequently Asked Questions</h2>
    <ul>
      <li><strong>Listening Instructions &amp; Natural Speaker Accents:</strong> Every Listening section begins with realistic IELTS®-format pre-listening instructions and prioritizes your device&rsquo;s most natural voices. Switch between Mixed, British, American, or Australian speakers inside the audio bar.</li>
      <li><strong>Speaking Microphone Access:</strong> Allow microphone permissions when prompted by your browser. If your browser does not support Web Speech API dictation, you can type your response directly into the transcript box for instant evaluation.</li>
      <li><strong>Free On-Device Band Estimates:</strong> Writing and Speaking evaluations run 100% locally in your browser using our standardized 9-band rubric engine, so they work offline and never incur API charges.</li>
      <li><strong>Portable Progress Backups &amp; PWA Install:</strong> Export or import your local progress anytime as JSON from the Progress Dashboard, or install as a free Progressive Web App (PWA) at $0 cost.</li>
    </ul>
    <div class="support-box">
      <h2>Support This Free Project</h2>
      <p style="margin: 0.35rem 0 0.75rem; font-size: 0.92rem; color: #44403c;">This practice platform is 100% free forever with zero ads or subscriptions. If it helped your exam preparation, you can optionally support its creator with a coffee.</p>
      <a class="bmc-btn" href="${escapeHtmlAttr(bmcUrl)}" target="_blank" rel="noopener noreferrer">&#9749; Buy Me a Coffee</a>
    </div>
    <div class="disclaimer">${escapeHtmlAttr(LEGAL_DISCLAIMER_TEXT)}</div>
    <p style="margin-top: 1.5rem;"><a href="/">&larr; Return to English Proficiency Mock Test Pro</a> &nbsp;|&nbsp; <a href="/privacy">Privacy Policy</a> &nbsp;|&nbsp; <a href="/terms">Terms of Use</a></p>
  </div>
</body>
</html>`);
});

// App Deployment Status - Live Manifest & Package Status
app.get('/api/deploy/status', (req, res) => {
  res.json({
    appName: 'English Proficiency Mock Test Pro (IELTS® Format)',
    shortName: 'EngMock Pro',
    version: '2.0.0',
    catalog: {
      totalSets: TOTAL_SET_COUNT,
      academicSets: ACADEMIC_SET_COUNT,
      generalTrainingSets: GT_SET_COUNT,
    },
    googlePlay: {
      packageName: 'com.engmocktest.proficiency.pro',
      appTitle: `EngMock Pro: ${TOTAL_SET_COUNT.toLocaleString()} Practice Tests`,
      category: 'Education',
      contentRating: 'Everyone',
      targetSdk: 34,
      minSdk: 21,
      twaVerified: true,
      assetLinksUrl: '/.well-known/assetlinks.json',
      bubblewrapReady: true,
    },
    appleAppStore: {
      bundleId: 'com.engmocktest.proficiency.pro',
      appTitle: 'EngMock Pro - Practice Sets',
      primaryCategory: 'Education',
      secondaryCategory: 'Reference',
      ageRating: '4+',
      iosTarget: '16.0+',
      microphonePermission: 'Required for simulated Speaking Module practice sessions (virtual assessor dialogue recording)',
      universalLinksUrl: '/.well-known/apple-app-site-association',
      capacitorReady: true,
    },
    pwa: {
      standalone: true,
      serviceWorker: true,
      offlineSupported: true,
      icons: ['/pwa-192x192.png', '/pwa-512x512.png', '/pwa-maskable-512x512.png', '/apple-touch-icon.png'],
    },
    legal: {
      privacyUrl: '/privacy',
      termsUrl: '/terms',
      supportUrl: '/support',
      disclaimer: LEGAL_DISCLAIMER_TEXT,
    },
  });
});

// Zero-Cost Local Writing Evaluation Endpoint (no external paid APIs)
app.post('/api/evaluate/writing', evaluationRateLimiter, (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const {
      taskType = 'task1',
      testType = 'Academic',
      promptText,
      essay,
      timingSeconds,
      letterStyle,
      letterBulletPoints,
      sampleBand8Response,
    } = body;

    if (typeof essay !== 'string' || essay.trim().length < 15) {
      return res.status(400).json({
        error: 'Essay content is too short for a writing assessment (minimum 15-20 words).',
      });
    }
    if (essay.length > MAX_ESSAY_LENGTH) {
      return res.status(400).json({
        error: `Essay exceeds the maximum allowed length of ${MAX_ESSAY_LENGTH} characters.`,
      });
    }

    const safeTaskType =
      typeof taskType === 'string' && ALLOWED_TASK_TYPES.has(taskType)
        ? (taskType as 'task1' | 'task2' | 'chart' | 'letter' | 'essay')
        : 'task1';
    const safeLetterStyle =
      typeof letterStyle === 'string' && ALLOWED_LETTER_STYLES.has(letterStyle)
        ? (letterStyle as 'Formal' | 'Semi-Formal' | 'Informal')
        : undefined;
    const safeBullets = Array.isArray(letterBulletPoints)
      ? letterBulletPoints
          .filter((b): b is string => typeof b === 'string')
          .slice(0, 10)
          .map((b) => b.slice(0, 300))
      : undefined;

    const result = evaluateWritingLocally({
      taskType: safeTaskType,
      testType: testType === 'General Training' ? 'General Training' : 'Academic',
      promptText: typeof promptText === 'string' ? promptText.slice(0, 4000) : undefined,
      essay,
      timingSeconds:
        typeof timingSeconds === 'number' && Number.isFinite(timingSeconds) && timingSeconds >= 0
          ? Math.min(timingSeconds, 7200)
          : undefined,
      letterStyle: safeLetterStyle,
      letterBulletPoints: safeBullets,
      sampleBand8Response:
        typeof sampleBand8Response === 'string' ? sampleBand8Response.slice(0, 8000) : undefined,
    });

    return res.json(result);
  } catch (err) {
    console.error('Writing evaluation error:', err);
    return res.status(500).json({
      error: 'Failed to evaluate writing submission.',
    });
  }
});

// Zero-Cost Local Speaking Evaluation Endpoint (no external paid APIs)
app.post('/api/evaluate/speaking', evaluationRateLimiter, (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const { part, items } = body;

    if (!Array.isArray(items) || items.length === 0 || items.length > MAX_SPEAKING_ITEMS) {
      return res.status(400).json({
        error: `Please provide between 1 and ${MAX_SPEAKING_ITEMS} speaking responses for evaluation.`,
      });
    }

    const sanitizedItems = items
      .filter((it): it is Record<string, unknown> => !!it && typeof it === 'object')
      .map((it) => ({
        question: typeof it.question === 'string' ? it.question.slice(0, 1000) : '',
        answer:
          typeof it.answer === 'string' ? it.answer.slice(0, MAX_SPEAKING_ANSWER_LENGTH) : '',
        notes: typeof it.notes === 'string' ? it.notes.slice(0, 2000) : undefined,
      }))
      .filter((it) => it.answer.trim().length > 0);

    if (sanitizedItems.length === 0) {
      return res.status(400).json({ error: 'No valid speaking responses provided for evaluation.' });
    }

    const safePart =
      typeof part === 'number' && (part === 1 || part === 2 || part === 3) ? part : undefined;

    const result = evaluateSpeakingLocally({ part: safePart, items: sanitizedItems });
    return res.json(result);
  } catch (err) {
    console.error('Speaking evaluation error:', err);
    return res.status(500).json({
      error: 'Failed to evaluate speaking responses.',
    });
  }
});

// Zero-Cost Local Quick Real-Time Writing Coaching Endpoint (no external paid APIs)
app.post('/api/evaluate/quick-feedback', evaluationRateLimiter, (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const { text, context, testType = 'Academic', taskType = 'essay', letterStyle } = body;
    if (typeof text !== 'string' || text.trim().length < 5) {
      return res.json({ suggestions: [] });
    }

    const safeTaskType =
      typeof taskType === 'string' && ALLOWED_TASK_TYPES.has(taskType)
        ? (taskType as 'task1' | 'task2' | 'chart' | 'letter' | 'essay')
        : 'essay';
    const safeLetterStyle =
      typeof letterStyle === 'string' && ALLOWED_LETTER_STYLES.has(letterStyle)
        ? (letterStyle as 'Formal' | 'Semi-Formal' | 'Informal')
        : undefined;

    const result = generateQuickFeedbackLocally({
      text: text.slice(0, MAX_QUICK_TEXT_LENGTH),
      context: typeof context === 'string' ? context.slice(0, 300) : undefined,
      testType: testType === 'General Training' ? 'General Training' : 'Academic',
      taskType: safeTaskType,
      letterStyle: safeLetterStyle,
    });
    return res.json(result);
  } catch {
    return res.json({
      suggestions: ['Focus on maintaining clear grammatical agreement and varied vocabulary.'],
    });
  }
});

// Vite middleware in dev or static serving in prod
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    // Serve a zero-WebSocket /@vite/client shim while HMR is disabled so CSS
    // injection (updateStyle/removeStyle) works with zero WebSocket console errors.
    app.get('/@vite/client', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      return res.send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    decline: noop,
    invalidate: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export function injectQuery(url) {
  return url;
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.use((req, res) => {
      if (req.path.startsWith('/api/')) {
        return res.status(404).json({ error: 'Not found' });
      }
      return res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`English Proficiency Mock Test Pro (IELTS® Format) server running on http://localhost:${PORT}`);
  });
}

startServer();
