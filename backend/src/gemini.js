import fs from 'fs';
import path from 'path';

// Uses Node 18+ global fetch

export async function generateTryOn({
  modelId,
  apiKey,
  promptXml,
  inputImage,
  catalogImgs = [],
}) {
  if (!apiKey) throw new Error('Missing GEMINI_API_KEY');
  const parts = [];
  parts.push({ text: promptXml });
  console.log('[image_gen] complete_prompt:', promptXml);
  parts.push({
    inlineData: {
      mimeType: inputImage?.mimeType || 'image/jpeg',
      data: Buffer.from(inputImage.buffer).toString('base64'),
    },
  });
  for (const ci of catalogImgs) {
    try {
      const bin = fs.readFileSync(ci.path);
      const mime = mimeFromPath(ci.path) || 'image/png';
      parts.push({
        inlineData: { mimeType: mime, data: bin.toString('base64') },
      });
    } catch {
      console.error(
        'could not read catalog image to send to image model',
        ci.path,
      );
    }
  }

  const body = { contents: [{ role: 'user', parts }] };
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  // Simple retry for transient upstream errors
  const attempts = 2;
  let lastErr = null;
  for (let i = 0; i < attempts; i++) {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const text = await r.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
    if (!r.ok) {
      const detail = data?.error?.message || `HTTP ${r.status}`;
      const e = new Error(`Gemini API error: ${detail}`);
      e.raw = data || text;
      e.status = r.status;
      lastErr = e;
      // Retry on 5xx only
      if (r.status >= 500 && r.status < 600 && i < attempts - 1) {
        await wait(400 * (i + 1));
        console.log(
          '[image_gen] retrying gemini api call',
          i + 1,
          'of',
          attempts,
        );
        continue;
      }
      console.error(
        '[image_gen] gemini api call failed',
        i + 1,
        'of',
        attempts,
        e,
      );
      throw e;
    }

    // Extract image
    const partsOut =
      data?.candidates?.[0]?.content?.parts ||
      data?.candidates?.[0]?.contents?.[0]?.parts ||
      [];
    const finishReason =
      data?.candidates?.[0]?.finishReason ||
      data?.candidates?.[0]?.finish_reason ||
      null;
    const usage = data?.usageMetadata || data?.usage_metadata || null;
    let image = extractInline(partsOut);
    if (!image) {
      const file = extractFile(partsOut);
      if (file?.fileUri) {
        const fetched = await fetch(appendKey(file.fileUri, apiKey));
        const arr = await fetched.arrayBuffer();
        const buf = Buffer.from(arr);
        const mime = file.mimeType || 'image/png';
        image = { data: buf.toString('base64'), mimeType: mime };
      }
    }
    if (image) {
      const dataUrl = `data:${image.mimeType || 'image/png'};base64,${image.data}`;
      return { imageDataUrl: dataUrl, raw: data, finishReason, usage };
    }
    return { imageDataUrl: null, raw: data, finishReason, usage };
  }
  throw lastErr || new Error('Unknown error');
}

function extractInline(parts) {
  for (const p of parts) {
    if (p?.inlineData?.data)
      return {
        data: p.inlineData.data,
        mimeType: p.inlineData.mimeType || 'image/png',
      };
    if (p?.inline_data?.data)
      return {
        data: p.inline_data.data,
        mimeType: p.inline_data.mime_type || 'image/png',
      };
  }
  return null;
}
function extractFile(parts) {
  for (const p of parts) {
    if (p?.fileData?.fileUri)
      return { fileUri: p.fileData.fileUri, mimeType: p.fileData.mimeType };
    if (p?.file_data?.file_uri)
      return { fileUri: p.file_data.file_uri, mimeType: p.file_data.mime_type };
  }
  return null;
}
function appendKey(url, key) {
  if (!url) return url;
  if (url.includes('key=')) return url;
  return (
    url + (url.includes('?') ? '&' : '?') + 'key=' + encodeURIComponent(key)
  );
}
function mimeFromPath(p) {
  const ext = path.extname(p).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.gif') return 'image/gif';
  return null;
}

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
