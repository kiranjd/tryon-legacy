import fs from 'fs';
import path from 'path';

const LOG_DIR = process.env.LOG_DIR || path.join(process.cwd(), 'logs');
fs.mkdirSync(LOG_DIR, { recursive: true });

function logLine(type, payload) {
  try {
    const day = new Date().toISOString().slice(0, 10);
    const file = path.join(LOG_DIR, `tryon-${day}.log`);
    const line =
      JSON.stringify({ ts: new Date().toISOString(), type, ...payload }) + '\n';
    fs.appendFile(file, line, () => {});
  } catch {}
}

export function logTryon(event) {
  // event: {status, reason, promptLen, selections, client, meta, error, finishReason }
  logLine('tryon', event);
}

export function logGeminiRaw(kind, body) {
  try {
    const fname = path.join(
      LOG_DIR,
      `${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.json`,
    );
    fs.writeFile(fname, JSON.stringify(body, null, 2), () => {});
  } catch {}
}
