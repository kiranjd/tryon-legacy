// Minimal, dependency-free helper for reliable image downloads on mobile.
// Strategy:
// - Prefer Web Share Level 2 (share file) when available — best UX on iOS/Android
// - Else attempt anchor download (works well on desktop/Android)
// - Fallback to opening the image in a new tab (works on iOS when download is flaky)

function isIOS() {
  const ua = navigator.userAgent || '';
  // iPadOS 13+ reports as Mac; detect touch-capable Macs
  const isTouchMac = ua.includes('Mac') && 'ontouchend' in document;
  return /iPad|iPhone|iPod/.test(ua) || isTouchMac;
}

function dataUrlToBlob(dataUrl) {
  const m = /^data:([^;]+);base64,(.*)$/i.exec(dataUrl || '');
  if (!m) return null;
  const mime = m[1] || 'application/octet-stream';
  const b64 = m[2] || '';
  const bin = atob(b64);
  const len = bin.length;
  const u8 = new Uint8Array(len);
  for (let i = 0; i < len; i++) u8[i] = bin.charCodeAt(i);
  return new Blob([u8], { type: mime });
}

async function getBlob(urlOrDataUrl) {
  if (!urlOrDataUrl) throw new Error('Missing URL');
  if (urlOrDataUrl.startsWith('data:')) {
    const b = dataUrlToBlob(urlOrDataUrl);
    if (!b) throw new Error('Invalid data URL');
    return b;
  }
  const res = await fetch(urlOrDataUrl);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.blob();
}

function supportsFileShare() {
  if (!navigator.share || !navigator.canShare) return false;
  try {
    const test = new File([new Blob(['x'], { type: 'text/plain' })], 'x.txt', {
      type: 'text/plain',
    });
    return navigator.canShare({ files: [test] });
  } catch {
    return false;
  }
}

function triggerAnchorDownload(href, filename) {
  const a = document.createElement('a');
  a.href = href;
  if (filename) a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export async function downloadOrShareImage({ url, filename = 'image.png', title = '', text = '', preferShare = false }) {
  const ios = isIOS();
  try {
    // Always fetch to a Blob so we can set a good filename and use either share or anchor reliably
    const blob = await getBlob(url);
    const extFromMime = (blob.type || '').split('/')[1] || 'png';
    const safeName = filename.includes('.') ? filename : `${filename}.${extFromMime}`;

    // Prefer Web Share Level 2 when available (especially good UX on iOS/Android)
    // Prefer share on iOS for the smoothest save-to-photos/files path.
    const wantShare = ios ? true : false;
    if (wantShare && supportsFileShare()) {
      const file = new File([blob], safeName, { type: blob.type || 'image/png' });
      const shareData = { files: [file] };
      if (title) shareData.title = title;
      if (text) shareData.text = text;
      if (navigator.canShare(shareData)) {
        await navigator.share(shareData);
        return { mode: 'share' };
      }
    }

    // Create object URL for download/open
    const objUrl = URL.createObjectURL(blob);
    try {
      // iOS: even with download support, behavior can be inconsistent (PWA/Firefox iOS issues).
      // Open in a new tab so users can Save Image; Android/desktop get direct download.
      if (ios) {
        window.open(objUrl, '_blank');
        return { mode: 'ios_open' };
      }
      // Non‑iOS: regular anchor download is reliable.
      triggerAnchorDownload(objUrl, safeName);
      return { mode: 'anchor' };
    } finally {
      // Revoke URL shortly after navigation click/new tab
      setTimeout(() => URL.revokeObjectURL(objUrl), 1500);
    }
  } catch (e) {
    // Last‑ditch fallback: navigate to original URL (may preview image)
    try { window.open(url, '_blank'); } catch {}
    return { mode: 'fallback', error: String(e?.message || e) };
  }
}
