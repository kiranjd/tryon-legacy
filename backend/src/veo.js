import fs from 'fs';
import path from 'path';

// Generate video using Veo 3 via Gemini API long-running operation
// Docs: https://ai.google.dev/gemini-api/docs/video
// Uses Node 18+ global fetch

export async function generateVeoVideo({
  apiKey,
  modelId,
  prompt,
  inputImage,
  outDir,
}) {
  if (!apiKey) throw new Error('Missing GEMINI_API_KEY');
  const model = modelId || 'veo-3.0-fast-generate-preview';
  const baseUrl = 'https://generativelanguage.googleapis.com/v1beta';

  // Build request using Gemini "contents" shape
  const parts = [];
  const promptText = String(prompt || '').slice(0, 4000);
  if (promptText) parts.push({ text: promptText });
  if (inputImage?.buffer) {
    parts.push({
      inlineData: {
        mimeType: inputImage?.mimeType || 'image/jpeg',
        data: Buffer.from(inputImage.buffer).toString('base64'),
      },
    });
  }
  const body = { contents: [{ role: 'user', parts }] };

  const startUrl = `${baseUrl}/models/${encodeURIComponent(model)}:predictLongRunning?key=${encodeURIComponent(apiKey)}`;
  const startResp = await fetch(startUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const startText = await startResp.text();
  let startData;
  try {
    startData = JSON.parse(startText);
  } catch {
    startData = null;
  }
  if (!startResp.ok) {
    const detail = startData?.error?.message || `HTTP ${startResp.status}`;
    const e = new Error(`Veo API error: ${detail}`);
    e.raw = startData || startText;
    e.status = startResp.status;
    throw e;
  }

  const opName = startData?.name || startData?.operation || null;
  if (!opName) {
    const e = new Error('Invalid Veo response: missing operation name');
    e.raw = startData || startText;
    throw e;
  }

  const opUrl = `${baseUrl}/${opName}`;
  const maxPollMs = 6 * 60 * 1000; // up to ~6 minutes
  const pollIntervalMs = 3000;
  const started = Date.now();
  let opData = null;
  for (;;) {
    if (Date.now() - started > maxPollMs) {
      const e = new Error('Veo operation timed out');
      e.raw = opData;
      throw e;
    }
    const r = await fetch(opUrl, { headers: { 'x-goog-api-key': apiKey } });
    const t = await r.text();
    let d;
    try {
      d = JSON.parse(t);
    } catch {
      d = null;
    }
    if (!r.ok) {
      const e = new Error(
        `Veo operation error: ${d?.error?.message || `HTTP ${r.status}`}`,
      );
      e.raw = d || t;
      e.status = r.status;
      throw e;
    }
    opData = d;
    if (d?.done) break;
    await wait(pollIntervalMs);
  }

  // Try to extract a downloadable video URL or bytes (support multiple shapes)
  const response = opData?.response || {};
  // 1) Newer Veo outputs
  const videos = response.generated_videos || response.generatedVideos || [];
  let videoObj = null;
  if (Array.isArray(videos) && videos.length) {
    const first = videos[0];
    videoObj = first?.video || first?.Video || first || null;
  }
  // 2) Candidate fileData
  if (!videoObj) {
    const cand = (response.candidates && response.candidates[0]) || null;
    const partsCand = cand?.content?.parts || [];
    const mediaPart = partsCand.find(
      (p) => p?.fileData || p?.video || p?.media || p?.inlineData,
    );
    if (mediaPart?.fileData) {
      videoObj = {
        uri: mediaPart.fileData.fileUri || mediaPart.fileData.uri || null,
      };
    } else if (mediaPart?.video) {
      videoObj = mediaPart.video;
    } else if (mediaPart?.media) {
      videoObj = mediaPart.media;
    } else if (mediaPart?.inlineData) {
      // Inline bytes case
      videoObj = {
        videoBytes: mediaPart.inlineData.data,
        mimeType: mediaPart.inlineData.mimeType,
      };
    }
  }

  let saveBuf = null;
  let mime = videoObj?.mimeType || 'video/mp4';
  let downloadUrl =
    videoObj?.fileUri ||
    videoObj?.uri ||
    videoObj?.downloadUri ||
    videoObj?.file_uri ||
    null;
  if (!downloadUrl) {
    // Some SDKs expose bytes directly; try common shapes
    const bytesB64 = videoObj?.videoBytes || videoObj?.video_bytes || null;
    if (bytesB64 && typeof bytesB64 === 'string') {
      try {
        saveBuf = Buffer.from(bytesB64, 'base64');
      } catch {}
    }
  }

  if (!saveBuf && downloadUrl) {
    // Append key if not present
    const finalUrl = downloadUrl.includes('key=')
      ? downloadUrl
      : downloadUrl +
        (downloadUrl.includes('?') ? '&' : '?') +
        'key=' +
        encodeURIComponent(apiKey);
    const fr = await fetch(finalUrl);
    if (!fr.ok) {
      const e = new Error(`Veo download error: HTTP ${fr.status}`);
      e.raw = await fr.text();
      throw e;
    }
    const arr = await fr.arrayBuffer();
    saveBuf = Buffer.from(arr);
    mime = fr.headers.get('content-type') || mime;
  }

  if (!saveBuf) {
    const e = new Error('Veo: no video found in response');
    e.raw = opData;
    throw e;
  }

  // Save to filesystem and return relative URL
  const day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const dir = path.join(outDir, day);
  fs.mkdirSync(dir, { recursive: true });
  const fid =
    Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  const ext = mimeToExt(mime) || '.mp4';
  const filePath = path.join(dir, `veo_${fid}${ext}`);
  fs.writeFileSync(filePath, saveBuf);

  return {
    filePath,
    mime,
    raw: { start: startData, operation: opData },
  };
}

function mimeToExt(m) {
  const mt = String(m || '').toLowerCase();
  if (mt.includes('mp4')) return '.mp4';
  if (mt.includes('webm')) return '.webm';
  if (mt.includes('mov')) return '.mov';
  return '.mp4';
}

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
