import fs from 'fs';
import path from 'path';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { ensureDb, db } from './src/db.js';
import { generateTryOn } from './src/gemini.js';
import { generateVeoVideo } from './src/veo.js';
import { logTryon, logGeminiRaw } from './src/logger.js';
import mockImage from './mockBase64.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Config
const PORT = Number(process.env.PORT || 3080);
const MOCK_TRYON = String(process.env.MOCK_TRYON || '').trim() === '1';
const MOCK_DELAY_MIN_MS = Math.max(
  0,
  Number.isFinite(Number(process.env.MOCK_DELAY_MS_MIN))
    ? Number(process.env.MOCK_DELAY_MS_MIN)
    : 3000,
);
const MOCK_DELAY_MAX_MS = Math.max(
  MOCK_DELAY_MIN_MS,
  Number.isFinite(Number(process.env.MOCK_DELAY_MS_MAX))
    ? Number(process.env.MOCK_DELAY_MS_MAX)
    : 5000,
);
const BASE = (process.env.BASE_PATH || '').replace(/\/+$/, ''); // '' or '/tryon'
const UPLOAD_ROOT = process.env.UPLOAD_DIR || path.join(__dirname, 'uploads');
const CDN_ROOT =
  process.env.CDN_DIR || path.resolve(__dirname, '../../../own-cdn');
const CDN_ROOT_ABS = path.resolve(CDN_ROOT);
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const FRONTEND_DIST =
  process.env.FRONTEND_DIST || path.join(__dirname, '../frontend/dist');

fs.mkdirSync(UPLOAD_ROOT, { recursive: true });
fs.mkdirSync(CDN_ROOT_ABS, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });

ensureDb(path.join(DATA_DIR, 'tryon.sqlite'));

// Optionally seed a minimal catalog from a folder on first boot (MVP nicety)
// Looks in `SEED_CATALOG_DIR` (env) or `uploads-seed/` (next to backend)
function autoSeedCatalog() {
  try {
    const count = db().prepare('SELECT COUNT(1) AS c FROM catalog').get().c;
    const seedDir =
      process.env.SEED_CATALOG_DIR || path.join(__dirname, 'uploads-seed');
    if (count > 0) return; // already seeded by user
    if (!fs.existsSync(seedDir)) return; // nothing to seed
    const entries = fs.readdirSync(seedDir, { withFileTypes: true });
    const images = entries
      .filter((e) => e.isFile())
      .map((e) => ({
        name: e.name,
        path: path.join(seedDir, e.name),
        ext: path.extname(e.name).toLowerCase(),
      }))
      .filter((f) =>
        ['.png', '.jpg', '.jpeg', '.webp', '.gif'].includes(f.ext),
      );
    if (images.length === 0) return;
    const stmt = db().prepare(
      "INSERT INTO catalog(name, descr, prompt, file_path, created_at) VALUES (?, ?, ?, ?, datetime('now'))",
    );
    for (const img of images.slice(0, 12)) {
      // cap to keep it minimal
      const base = path
        .basename(img.name, img.ext)
        .replace(/[-_]+/g, ' ')
        .trim();
      stmt.run(capitalizeFirst(base || 'Item'), '', null, img.path);
    }
    console.log(
      `[tryon] Seeded ${Math.min(
        images.length,
        12,
      )} catalog item(s) from ${seedDir}`,
    );
  } catch (e) {
    console.warn('[tryon] catalog seed skipped:', String(e?.message || e));
  }
}

function capitalizeFirst(s) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

autoSeedCatalog();

const app = express();
app.disable('x-powered-by');
// 0) Log every request path early
app.use((req, _res, next) => {
  console.log('[REQ]', req.method, req.url);
  next();
});

app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Allow CORS in development for Vite
if (process.env.NODE_ENV !== 'production') {
  app.use(cors({ origin: true, credentials: true }));
}

// Body limits kept small; we accept images via multipart
app.use(express.json({ limit: '2mb' }));

// Router mounted at BASE_PATH for clean reverse-proxying
const root = express.Router();
app.use('/', root);

// Health
root.get('/api/health', (req, res) => {
  const hasServerKey = !!process.env.GEMINI_API_KEY;
  const clientKey = req.headers['x-api-key'];
  res.json({
    ok: hasServerKey || !!clientKey,
    model: process.env.MODEL_ID || 'gemini-2.5-flash-image-preview',
    needsApiKey: !hasServerKey,
    hasApiKey: hasServerKey || !!clientKey,
  });
});

// Static serving for uploads (read-only)
root.use(
  '/uploads',
  express.static(UPLOAD_ROOT, {
    fallthrough: true,
    index: false,
    immutable: false,
  }),
);

root.use(
  '/cdn',
  express.static(CDN_ROOT_ABS, {
    fallthrough: true,
    index: false,
    immutable: false,
  }),
);

// Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const dir = path.join(UPLOAD_ROOT, day);
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = (path.extname(file.originalname || '') || '.jpg').toLowerCase();
    const id =
      Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
    cb(null, `item_${id}${ext}`);
  },
});
const upload = multer({ storage });
const cdnUpload = multer({ storage: multer.memoryStorage() });

// Catalog: list
root.get('/api/catalog', (req, res) => {
  try {
    const rows = db()
      .prepare(
        'SELECT id, name, descr, prompt, file_path FROM catalog ORDER BY id DESC LIMIT 200',
      )
      .all();
    const items = rows.map((r) => {
      const rel = r.file_path
        ? path.relative(UPLOAD_ROOT, r.file_path).split(path.sep).join('/')
        : null;
      const url = rel ? `/uploads/${rel}` : null;
      return { id: r.id, name: r.name, desc: r.descr, prompt: r.prompt, url };
    });
    res.json({ items });
  } catch (e) {
    res.status(200).json({
      items: [],
      error: 'list_failed',
      detail: String(e?.message || e),
    });
  }
});

// CDN: upload file(s)
root.post('/api/cdn/upload', cdnUpload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ ok: false, error: 'missing_file' });
    }

    const requested = String(req.body?.path || req.body?.target || '').trim();
    const segments = (requested || req.file.originalname || '')
      .split(/[\\/]+/)
      .filter(Boolean);

    if (
      segments.length === 0 ||
      segments.some((seg) => seg === '.' || seg === '..')
    ) {
      return res.status(400).json({ ok: false, error: 'invalid_path' });
    }

    const sanitizedRelative = segments.join('/');

    if (!sanitizedRelative) {
      return res
        .status(400)
        .json({ ok: false, error: 'missing_target_name' });
    }

    const fullPath = path.resolve(CDN_ROOT_ABS, sanitizedRelative);
    const rootPrefix = CDN_ROOT_ABS.endsWith(path.sep)
      ? CDN_ROOT_ABS
      : CDN_ROOT_ABS + path.sep;
    if (
      fullPath !== CDN_ROOT_ABS &&
      !fullPath.startsWith(rootPrefix)
    ) {
      return res.status(400).json({ ok: false, error: 'invalid_path' });
    }

    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, req.file.buffer);
    const relPath = path
      .relative(CDN_ROOT_ABS, fullPath)
      .split(path.sep)
      .join('/');

    res.json({
      ok: true,
      path: relPath,
      bytes: req.file.size,
      url: `/cdn/${relPath}`,
    });
  } catch (e) {
    res.status(500).json({
      ok: false,
      error: 'cdn_upload_failed',
      detail: String(e?.message || e),
    });
  }
});

// Catalog: upload new item
root.post('/api/catalog/upload', upload.single('item_file'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Missing item_file' });
    const name = String(req.body?.name || 'Item');
    const descr = String(req.body?.desc || '');
    const filePath = req.file.path;
    const stmt = db().prepare(
      "INSERT INTO catalog(name, descr, prompt, file_path, created_at) VALUES (?, ?, ?, ?, datetime('now'))",
    );
    stmt.run(name, descr, null, filePath);
    const id = db().prepare('SELECT last_insert_rowid() AS id').get().id;
    const rel = path.relative(UPLOAD_ROOT, filePath).split(path.sep).join('/');
    const url = `/uploads/${rel}`;
    res.json({ ok: true, item: { id, name, desc: descr, url } });
  } catch (e) {
    res.status(200).json({
      ok: false,
      error: 'upload_failed',
      detail: String(e?.message || e),
    });
  }
});

// Catalog: delete item
root.delete('/api/catalog/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id))
      return res.status(400).json({ ok: false, error: 'invalid_id' });
    const row = db()
      .prepare('SELECT id, file_path FROM catalog WHERE id = ?')
      .get(id);
    if (!row) return res.status(404).json({ ok: false, error: 'not_found' });
    db().prepare('DELETE FROM catalog WHERE id = ?').run(id);
    if (row.file_path && fs.existsSync(row.file_path)) {
      try {
        fs.unlinkSync(row.file_path);
      } catch {}
    }
    res.json({ ok: true, id });
  } catch (e) {
    res.status(200).json({
      ok: false,
      error: 'delete_failed',
      detail: String(e?.message || e),
    });
  }
});

// Try-on endpoint (multipart or JSON)
root.post('/api/tryon', upload.single('photo'), async (req, res) => {
  const wantDebug =
    String(req.query.debug || '') === '1' || req.headers['x-debug'] === '1';
  const wantMock =
    MOCK_TRYON ||
    String(req.query.mock || '') === '1' ||
    req.headers['x-mock'] === '1';
  const jobId =
    Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  let promptXml = '';
  try {
    const isJson = (req.headers['content-type'] || '')
      .toLowerCase()
      .includes('application/json');
    let selections = [];
    let prompt = '';
    let mode = 'jewelry'; // 'jewelry' or 'style'
    let inputImage = null; // { buffer, mimeType }

    // Accept client-provided API key (header or body), fallback to env
    const clientApiKey = req.headers['x-api-key'] || req.body?.apiKey || null;
    const apiKey = clientApiKey || process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(400).json({
        error: 'API key required',
        code: 'missing_api_key',
        userMessage: 'Please add your Gemini API key in Settings to use this app.'
      });
    }

    if (req.file) {
      inputImage = {
        buffer: fs.readFileSync(req.file.path),
        mimeType: req.file.mimetype || 'image/jpeg',
      };
    }

    if (isJson) {
      const {
        selections: sel,
        prompt: p,
        image_base64,
        mime_type,
        mode: m,
      } = req.body || {};
      selections = Array.isArray(sel) ? sel : [];
      prompt = String(p || '');
      mode = String(m || '').toLowerCase() === 'style' ? 'style' : 'jewelry';
      if (!inputImage && image_base64) {
        const b64 = String(image_base64).startsWith('data:')
          ? String(image_base64).split(',')[1]
          : String(image_base64);
        inputImage = {
          buffer: Buffer.from(b64, 'base64'),
          mimeType: mime_type || 'image/jpeg',
        };
      }
    } else {
      // multipart fields
      try {
        selections = JSON.parse(req.body?.selections || '[]');
      } catch {
        selections = [];
      }
      prompt = String(req.body?.prompt || '');
      mode =
        String(req.body?.mode || '').toLowerCase() === 'style'
          ? 'style'
          : 'jewelry';
    }

    if (!wantMock) {
      if (!inputImage)
        return res.status(400).json({ error: 'Missing photo upload' });
      if (!Array.isArray(selections)) selections = [];
      // Only enforce jewelry selection in jewelry mode; style mode is independent
      if (mode !== 'style' && selections.length === 0)
        return res.status(400).json({ error: 'No jewelry items selected' });
    } else {
      if (!Array.isArray(selections)) selections = [];
    }

    // Fetch catalog images for selected ids
    const ids = selections
      .map((x) => x?.id)
      .filter((v) => Number.isFinite(Number(v)));
    let catalogImgs = [];
    if (ids.length) {
      const inClause = ids.map(() => '?').join(',');
      const rows = db()
        .prepare(
          `SELECT id, descr, file_path FROM catalog WHERE id IN (${inClause})`,
        )
        .all(...ids);
      catalogImgs = rows.filter(
        (r) => r.file_path && fs.existsSync(r.file_path),
      );
    }

    const userExtra = (prompt || '').trim();
    const xmlItems = selections
      .map((it) => {
        const idAttr = it?.id != null ? ` id="${String(it.id)}"` : '';
        const desc = String(it?.desc || it?.description || it?.name || '');
        return `  <item><description>${escapeXml(desc)}</description></item>`;
      })
      .join('\n');
    // Tighter, reliable prompt template for photorealistic previews
    const isStyleMode = mode === 'style';
    const goalLine = isStyleMode
      ? `  Goal: Apply the requested artistic style to the SAME image\n`
      : `  Goal: Produce ONE photorealistic preview of the SAME person wearing ONLY the listed jewelry items.\n`;
    promptXml =
      `<tryon>\n` +
      ` <instructions>\n` +
      goalLine +
      `  Requirements:\n` +
      `  - Preserve identity, skin tone, pose, expression, hair, clothing and background.\n` +
      `  - Respect anatomy and occlusion (hair/hand/clothing).\n` +
      `  - Match scene lighting, color temperature, shadows and reflections.\n` +
      `  - Maintain realistic scale, placement and alignment; avoid distortion.\n` +
      `  - Do NOT add watermarks, extra jewelry, makeup or alter clothing.\n` +
      `  Output: Return ONE image only. No text.\n` +
      (userExtra ? `  User tweaks: ${escapeXml(userExtra)}\n` : '') +
      ` </instructions>\n` +
      ` <items>\n${xmlItems}\n </items>\n` +
      (isStyleMode
        ? ` <context>The first attachment is the user photo. Apply style per the user instructions.</context>\n`
        : ` <context>The first attachment is the user photo. Each catalog item image follows in the same order as listed.</context>\n`) +
      `</tryon>`;

    const result = await (wantMock
      ? mockTryOnResult()
      : generateTryOn({
          modelId: process.env.MODEL_ID || 'gemini-2.5-flash-image-preview',
          apiKey,
          promptXml,
          inputImage,
          catalogImgs: catalogImgs.map((r) => ({ path: r.file_path })),
        }));
    // Persist raw for troubleshooting
    if (result?.raw) logGeminiRaw('gemini_response', result.raw);
    // Persist request metadata for correlation
    logGeminiRaw('gemini_request_meta', {
      promptXml,
      selectionIds: ids,
      mime: inputImage?.mimeType || null,
    });

    if (!result?.imageDataUrl) {
      const reason = (result?.finishReason || '').toUpperCase();
      const policy =
        reason && reason.includes('PROHIBITED') ? 'policy_blocked' : null;
      const code = policy ? 'policy_blocked' : 'no_image';
      const userMessage = policy
        ? 'Blocked by the model for safety. Try rephrasing your instructions, avoiding sensitive terms, or use a different photo.'
        : 'The AI could not create a preview this time. Please try again, adjust selections, or add a small instruction.';
      logTryon({
        status: 'error',
        jobId,
        reason: policy || reason || 'no_image',
        promptLen: userExtra.length,
        promptXml,
        promptUser: userExtra,
        selections: ids,
        client: req.ip,
        meta: { mime: inputImage?.mimeType, usage: result?.usage || null },
      });
      const payload = {
        error: policy
          ? 'Request blocked by safety filters'
          : 'No image found in response',
        reason: result?.finishReason || null,
        jobId,
        code,
        userMessage,
      };
      if (wantDebug)
        payload.debug = { promptXml, usage: result?.usage || null };
      return res.status(policy ? 422 : 502).json(payload);
    }

    // Save generated image and expose a URL for reliable downloads
    let publicUrl = null;
    try {
      const dataUrl = result.imageDataUrl;
      const matches = dataUrl.match(/^data:(.+);base64,(.*)$/);
      if (matches && matches.length === 3) {
        const mimeType = matches[1];
        const base64Data = matches[2];
        const extension = (mimeType.split('/')[1] || 'png')
          .toLowerCase()
          .replace('jpeg', 'jpg');

        const day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        const dir = path.join(UPLOAD_ROOT, day);
        fs.mkdirSync(dir, { recursive: true });

        const filename = `generated_${jobId}.${extension}`;
        const filePath = path.join(dir, filename);

        fs.writeFileSync(filePath, base64Data, { encoding: 'base64' });
        const rel = path.relative(UPLOAD_ROOT, filePath).split(path.sep).join('/');
        publicUrl = `/uploads/${rel}`;
        logTryon({
          status: 'info',
          jobId,
          reason: 'save_generated',
          path: filePath,
        });
      } else {
        logTryon({
          status: 'warn',
          jobId,
          reason: 'save_generated_skipped',
          detail: 'Not a data URL',
        });
      }
    } catch (e) {
      logTryon({
        status: 'error',
        jobId,
        reason: 'save_generated_failed',
        error: String(e?.message || e),
      });
    }

    logTryon({
      status: 'ok',
      jobId,
      reason: 'ok',
      promptLen: userExtra.length,
      promptXml,
      promptUser: userExtra,
      selections: ids,
      client: req.ip,
      meta: { usage: result?.usage || null },
    });
    const snapshot = { prompt: userExtra, selectionIds: ids, ts: Date.now() };
    const ok = { imageDataUrl: result.imageDataUrl, jobId, snapshot };
    if (publicUrl) ok.fileUrl = publicUrl;
    if (wantDebug)
      ok.debug = {
        promptXml,
        finishReason: result?.finishReason || null,
        usage: result?.usage || null,
        mock: wantMock,
      };
    res.json(ok);
  } catch (e) {
    try {
      if (e && e.raw) logGeminiRaw('gemini_error', e.raw);
    } catch {}
    const msg = String(e?.message || e);
    let status = 502;
    let code = 'exception';
    let userMessage =
      'Something went wrong generating the preview. Please try again in a moment.';
    if (/Unable to process input image/i.test(msg)) {
      status = 422;
      code = 'invalid_image';
      userMessage =
        'We could not process your photo. Please upload a clear JPG/PNG (preferably >200KB) and try again.';
    } else if (/Missing GEMINI_API_KEY/i.test(msg)) {
      status = 500;
      code = 'server_config';
      userMessage =
        'Server configuration is incomplete. Please try again later.';
    } else if (/rate limit|quota|429/i.test(msg)) {
      status = 429;
      code = 'rate_limited';
      userMessage = 'The AI service is busy. Please wait a bit and try again.';
    }
    logTryon({
      status: 'error',
      jobId,
      reason: code,
      error: msg,
      client: req.ip,
    });
    const payload = { error: msg, jobId, code, userMessage };
    try {
      if (wantDebug) payload.debug = { promptXml };
    } catch {}
    res.status(status).json(payload);
  }
});

// Video generation endpoint (Veo)
root.post('/api/video', upload.single('photo'), async (req, res) => {
  const jobId =
    Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  try {
    const isJson = (req.headers['content-type'] || '')
      .toLowerCase()
      .includes('application/json');
    let prompt = '';
    let inputImage = null; // { buffer, mimeType }

    if (req.file) {
      inputImage = {
        buffer: fs.readFileSync(req.file.path),
        mimeType: req.file.mimetype || 'image/jpeg',
      };
    }
    if (isJson) {
      const { prompt: p, image_base64, mime_type } = req.body || {};
      prompt = String(p || '');
      if (!inputImage && image_base64) {
        const b64 = String(image_base64).startsWith('data:')
          ? String(image_base64).split(',')[1]
          : String(image_base64);
        inputImage = {
          buffer: Buffer.from(b64, 'base64'),
          mimeType: mime_type || 'image/jpeg',
        };
      }
    } else {
      prompt = String(req.body?.prompt || '');
    }

    if (!inputImage)
      return res.status(400).json({ error: 'Missing photo upload' });
    const videoModel =
      process.env.VIDEO_MODEL_ID || 'veo-3.0-fast-generate-preview';

    const result = await generateVeoVideo({
      apiKey: process.env.GEMINI_API_KEY,
      modelId: videoModel,
      prompt,
      inputImage,
      outDir: UPLOAD_ROOT,
    });

    const rel = path
      .relative(UPLOAD_ROOT, result.filePath)
      .split(path.sep)
      .join('/');
    const videoUrl = `/uploads/${rel}`;
    if (result?.raw) logGeminiRaw('veo_response', result.raw);
    logTryon({
      status: 'ok',
      jobId,
      reason: 'ok',
      promptLen: prompt.length,
      client: req.ip,
      meta: { kind: 'video', model: videoModel },
    });
    res.json({ ok: true, videoUrl, jobId });
  } catch (e) {
    try {
      if (e && e.raw) logGeminiRaw('veo_error', e.raw);
    } catch {}
    logTryon({
      status: 'error',
      jobId,
      reason: 'exception',
      error: String(e?.message || e),
      client: req.ip,
      meta: { kind: 'video' },
    });
    res.status(502).json({ error: String(e?.message || e), jobId });
  }
});

// Serve frontend under /style-studio and /tryon; expose /assets globally
if (fs.existsSync(FRONTEND_DIST)) {
  const DIST_ASSETS = path.join(FRONTEND_DIST, 'assets');
  // Global assets so one build can serve multiple mounts
  root.use(
    '/assets',
    express.static(DIST_ASSETS, {
      immutable: true,
      maxAge: '7d',
      index: false,
    }),
  );

  // Style Studio
  root.use('/style-studio', express.static(FRONTEND_DIST, { index: false }));
  root.get(['/style-studio', '/style-studio/*'], (_req, res) => {
    res.sendFile(path.join(FRONTEND_DIST, 'index.html'));
  });

  // TryOn app
  root.use('/tryon', express.static(FRONTEND_DIST, { index: false }));
  root.get(['/tryon', '/tryon/*'], (_req, res) => {
    res.sendFile(path.join(FRONTEND_DIST, 'index.html'));
  });

  // Optional: de-weirdify /style-studio/tryon by redirecting to /tryon
  root.get('/style-studio/tryon*', (req, res) => {
    res.redirect(301, '/tryon');
  });
}

app.listen(PORT, () => {
  console.log(`[tryon] listening on http://localhost:${PORT}`);
});

async function mockTryOnResult() {
  // Random delay between configured min/max (defaults 3–5s)
  const span = Math.max(0, MOCK_DELAY_MAX_MS - MOCK_DELAY_MIN_MS);
  const delay = MOCK_DELAY_MIN_MS + Math.floor(Math.random() * (span + 1));
  await sleep(delay);
  // Support both default-exported string or a factory function returning the string
  const base64RedPng =
    typeof mockImage === 'function' ? mockImage() : mockImage;
  return {
    imageDataUrl: `data:image/png;base64,${base64RedPng}`,
    finishReason: 'mock',
    usage: null,
  };
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function escapeXml(s) {
  return String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
