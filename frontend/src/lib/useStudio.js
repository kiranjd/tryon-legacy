import React from 'react';
import { generateStyle, pollJob } from './api.js';
import { track } from './analytics.js';

// Prompt templating that gives the model direct, precise directions.
// - Detects number of subjects automatically (we don’t run face-detection here).
// - Preserves identity and relative positions.
// - Supplies composition, lighting, palette, medium, and background hints.
const STYLE_DEFS = {
  cartoon: {
    desc: 'clean cartoon lines, bold colors, subtle cell shading',
    palette: 'vibrant but balanced, no neon bloom',
    lighting: 'soft even studio light',
    texture: 'flat ink + vector-like fill',
    bg: 'simple gradient or soft abstract shapes',
    framing: 'tight portrait (head-and-shoulders)'
  },
  oil_painting: {
    desc: 'renaissance oil painting, rich impasto brushwork, old-master technique',
    palette: 'deep warm earth tones with subtle cool highlights',
    lighting: 'Rembrandt key + gentle rim',
    texture: 'visible canvas grain + layered paint',
    bg: 'classical dark studio backdrop',
    framing: 'half-length portrait'
  },
  cyberpunk: {
    desc: 'futuristic cyberpunk aesthetic with holographic accents',
    palette: 'teal-magenta neon with controlled bloom',
    lighting: 'night city glow with rim highlights',
    texture: 'clean digital, no heavy artifacting',
    bg: 'neon city bokeh or signage, shallow depth',
    framing: 'portrait or mid-shot'
  },
  watercolor: {
    desc: 'soft watercolor wash, gentle bleeding edges',
    palette: 'pastel hues with light warm accents',
    lighting: 'diffused daylight',
    texture: 'cold-press paper grain',
    bg: 'airy watercolor wash only',
    framing: 'portrait bust'
  },
  // — India-forward —
  bollywood_glam: {
    desc: 'glamorous Bollywood editorial beauty look',
    palette: 'rich warm skintones with jewel accents',
    lighting: 'cinematic soft key + hair light',
    texture: 'beauty-grade finish (no plastic skin)',
    bg: 'studio glow or soft bokeh',
    framing: 'tight beauty portrait'
  },
  poster_90s_bollywood: {
    desc: 'hand-painted 1990s Indian film poster aesthetic with dramatic expressions',
    palette: 'saturated primaries with vintage warmth',
    lighting: 'theatrical poster lighting',
    texture: 'hand-painted strokes + subtle halftone',
    bg: 'paper poster backdrop with light wear',
    framing: 'hero poster crop'
  },
  tollywood_mass: {
    desc: 'South Indian mass-film poster energy, dynamic pose and power',
    palette: 'hyper-vibrant with controlled neon',
    lighting: 'hard rim lights + lens flares',
    texture: 'clean poster finish',
    bg: 'action poster gradients and sparks',
    framing: 'mid-shot power pose'
  },
  kollywood_thriller: {
    desc: 'neon thriller poster, rain-soaked night mood',
    palette: 'teal/magenta with cool steel accents',
    lighting: 'moody contrast with reflections',
    texture: 'wet surfaces, light bloom',
    bg: 'rainy city alley with bokeh',
    framing: 'mid to wide, cinematic'
  },
  mughal_miniature: {
    desc: 'Mughal miniature style with ornate patterns and flat perspective',
    palette: 'jewel tones: emerald, ruby, sapphire, gold accents',
    lighting: 'even illumination (painting)',
    texture: 'aged parchment with fine linework',
    bg: 'decorative borders and motifs',
    framing: 'full figure or bust in profile'
  },
  rajasthani_miniature: {
    desc: 'Rajput miniature style, intricate borders and motifs',
    palette: 'warm ochres and vermilion with turquoise accents',
    lighting: 'even (painting)',
    texture: 'handmade paper grain',
    bg: 'ornamental floral borders',
    framing: 'bust or seated figure'
  },
  tanjore_gold: {
    desc: 'Thanjavur painting with embossed gold look and devotional finery',
    palette: 'deep reds/greens with gold leaf highlights',
    lighting: 'iconic frontal illumination',
    texture: 'embossed gold and lacquered paint',
    bg: 'arched temple motif',
    framing: 'frontal formal portrait'
  },
  madhubani_folk: {
    desc: 'Madhubani folk art with dense symbolic motifs',
    palette: 'earthy reds, yellows, greens, black linework',
    lighting: 'flat (painting)',
    texture: 'hand-painted matte',
    bg: 'patterned folk borders',
    framing: 'bust with motifs around'
  },
  gond_forest: {
    desc: 'Gond art with dotted/linear patterns and stylized forms',
    palette: 'bright contrasting primaries',
    lighting: 'flat (painting)',
    texture: 'fine pattern lines and dots',
    bg: 'patterned foliage shapes',
    framing: 'bust or full figure'
  },
  warli_minimal: {
    desc: 'Warli tribal minimal figures, white on earthy brown',
    palette: 'white pigment on terracotta background',
    lighting: 'flat',
    texture: 'mud wall matte texture',
    bg: 'geometric tribal motifs only',
    framing: 'silhouette composition'
  },
  kalamkari_textile: {
    desc: 'Kalamkari textile art with flowing florals',
    palette: 'natural-dye palette (indigo, madder, mustard)',
    lighting: 'flat',
    texture: 'fabric weave',
    bg: 'textile floral field',
    framing: 'bust framed by florals'
  },
  pattachitra_classic: {
    desc: 'Pattachitra with bold outlines and mythic composition',
    palette: 'saturated warm tones with black linework',
    lighting: 'flat',
    texture: 'palm-leaf/paper grain',
    bg: 'decorative border panels',
    framing: 'bust or full figure'
  },
  haldi_glow: {
    desc: 'Indian wedding haldi ceremony warmth and candid joy',
    palette: 'turmeric yellows, marigold orange, warm skin',
    lighting: 'soft golden daylight',
    texture: 'clean photo with gentle bloom',
    bg: 'marigold garlands and festive drape',
    framing: 'tight candid portrait'
  },
  sangeet_glitter: {
    desc: 'Sangeet party sparkle and mirrorwork shimmer',
    palette: 'jewel tones with silver mirror glints',
    lighting: 'party lights bokeh',
    texture: 'clean with subtle grain',
    bg: 'dance-floor lights and bokeh',
    framing: 'mid-shot dance vibe'
  },
  barat_blast: {
    desc: 'Baraat celebration energy and motion',
    palette: 'vibrant warm colors',
    lighting: 'sunny or golden-hour with motion blur',
    texture: 'clean energetic',
    bg: 'confetti/sparklers, festive crowd',
    framing: 'mid-wide with motion cues'
  },
  diwali_neon: {
    desc: 'Festival of lights with neon diyas and night glow',
    palette: 'warm golds with magenta/teal accents',
    lighting: 'nighttime neon + candle glow',
    texture: 'clean with mild bloom',
    bg: 'diyas, lanterns, fireworks bokeh',
    framing: 'portrait with lights behind'
  },
  holi_color_burst: {
    desc: 'Holi color powder explosion and joy',
    palette: 'bright multi-color powder',
    lighting: 'bright daylight',
    texture: 'crisp detail with frozen particles',
    bg: 'soft crowd/street blur',
    framing: 'mid-shot with dynamic action'
  },
  navratri_mirrorwork: {
    desc: 'Navratri garba night with mirrorwork costumes',
    palette: 'colorful traditional attire with silver mirror highlights',
    lighting: 'warm festive lights',
    texture: 'clean with sparkle',
    bg: 'garba venue lights',
    framing: 'mid-shot dance motion'
  },
  durga_puja_pandal: {
    desc: 'Durga Puja pandal ambience with ornate decor',
    palette: 'golden warm tones with red accents',
    lighting: 'soft golden ambient',
    texture: 'clean with gentle bloom',
    bg: 'pandal decor glow',
    framing: 'portrait with shallow depth'
  },
  onam_pookalam: {
    desc: 'Onam pookalam floral symmetry',
    palette: 'fresh flower hues (marigold, rose, jasmine)',
    lighting: 'soft daylight',
    texture: 'clean natural',
    bg: 'floral rangoli behind subject',
    framing: 'top-down or portrait with ring of flowers'
  },
  eid_festive: {
    desc: 'Eid evening elegance with lantern glow',
    palette: 'emerald, ivory, gold accents',
    lighting: 'soft lantern/candle light',
    texture: 'clean with soft bloom',
    bg: 'lanterns and crescent/star motifs',
    framing: 'portrait with gentle vignette'
  },
  cricket_ipl_fan: {
    desc: 'Cricket fan poster energy',
    palette: 'team-color accent (no logos)',
    lighting: 'stadium lights with rim',
    texture: 'poster-sharp',
    bg: 'stadium light bokeh and particles',
    framing: 'mid-shot celebration pose'
  },
  monsoon_mood: {
    desc: 'Monsoon reflections and moody blue-green tone',
    palette: 'cool blues/greens with warm skin contrast',
    lighting: 'soft overcast with specular rain highlights',
    texture: 'wet surfaces and subtle grain',
    bg: 'rainy street reflections',
    framing: 'mid-shot with umbrella or reflections'
  },
  street_food_cinema: {
    desc: 'Street food stall cinema look',
    palette: 'tungsten warm with colorful signage',
    lighting: 'practical lights + steam haze',
    texture: 'cinematic with shallow depth',
    bg: 'desi signboards and bokeh',
    framing: 'mid-shot environmental portrait'
  },
  auto_rickshaw_pop: {
    desc: 'Auto rickshaw pop-art colors and playful graphics',
    palette: 'hand-painted signboard colors',
    lighting: 'bright clean',
    texture: 'graphic poster edges',
    bg: 'rickshaw motifs and decals',
    framing: 'portrait with graphic frame'
  },
  retro_vhs_doordarshan: {
    desc: 'Retro Doordarshan TV vibe with VHS character',
    palette: 'slightly desaturated warm tones',
    lighting: 'soft studio or living-room',
    texture: 'scanlines, chromatic aberration, mild bloom',
    bg: 'retro TV frame or living-room set',
    framing: 'portrait with vintage vignette'
  },
  desi_hiphop_lofi: {
    desc: 'Urban desi hip-hop lofi mood',
    palette: 'muted cools with neon accents',
    lighting: 'moody side light and signage',
    texture: 'fine film grain',
    bg: 'alley/rooftop/studio with graphic type shapes',
    framing: 'mid-shot attitude pose'
  },
  y2k_desi: {
    desc: 'Y2K chrome gradients and holographic jelly UI shapes',
    palette: 'iridescent purples, blues, chrome',
    lighting: 'sparkly glam',
    texture: 'glossy plastic + specular highlights',
    bg: 'holographic gradients and shapes',
    framing: 'portrait with playful tilt'
  }
};

const BASE_TEMPLATE = (
  [
    '[SUBJECT]',
    'Detect the number of human subjects; keep all subjects. Never remove, add, or duplicate people.',
    'Preserve identity: face features, skin tone, hair, accessories. Keep clothing items unless style dictates a costume reinterpretation.',
    'Maintain relative positions, height differences, and gaze direction.',
    '',
    '[COMPOSITION]',
    'Framing: {framing}. If there are 2 subjects, place them side-by-side at equal prominence; for 3–4, stagger gently; for 5+, use a medium-wide composition.',
    'Crop with breathing room; avoid cutting off heads or hands.',
    '',
    '[STYLE]',
    'Apply: {desc}. Palette: {palette}. Lighting: {lighting}. Medium/texture: {texture}.',
    '',
    '[BACKGROUND]',
    'Background: {bg}. Keep it coherent and unobtrusive; no readable text or logos.',
    '',
    '[QUALITY]',
    'High detail, clean edges, flattering skin, natural hands, 4k upscale aesthetic.',
    '',
    '[SAFETY]',
    'No brand logos, no watermarks, no copyrighted characters.'
  ].join(' ')
);

function compilePrompt(styleId, overrides = {}) {
  const def = STYLE_DEFS[styleId] || {
    desc: 'cinematic portrait retouch',
    palette: 'balanced natural colors',
    lighting: 'soft key + rim',
    texture: 'clean digital',
    bg: 'simple studio gradient',
    framing: 'portrait bust'
  };
  const ctx = { ...def, ...overrides };
  return BASE_TEMPLATE
    .replace('{framing}', ctx.framing)
    .replace('{desc}', ctx.desc)
    .replace('{palette}', ctx.palette)
    .replace('{lighting}', ctx.lighting)
    .replace('{texture}', ctx.texture)
    .replace('{bg}', ctx.bg);
}

export function useStudio() {
  const [state, setState] = React.useState(() => ({ key: 'idle' }));
  const [error, setError] = React.useState('');

  function prettyErrorMessage(err) {
    const fallback = 'Something went wrong. Please try again.';
    if (!err) return fallback;
    const msg = String(err?.message || err);
    // Timeout from poll
    if (msg === 'timeout') return 'This is taking too long. Please retry.';
    // Try to parse JSON blobs coming from the server
    try {
      const j = JSON.parse(msg);
      const code = j.code || j.error_code || j.status;
      const reason = j.reason || j.error_reason;
      const userMsg = j.userMessage || j.user_message || j.message || j.error;
      if (
        (reason && /safety|prohibited|policy/i.test(String(reason))) ||
        (code && /policy|blocked|safety/i.test(String(code))) ||
        (userMsg && /safety|policy|blocked/i.test(String(userMsg)))
      ) {
        return 'Blocked by safety filters. Try a different photo or style.';
      }
      const text = userMsg || reason || code;
      if (text) return String(text).slice(0, 200);
    } catch {}
    // Heuristic cleanups
    if (/Invalid response/i.test(msg)) return 'Server error. Please retry.';
    if (/policy|blocked|safety/i.test(msg))
      return 'Blocked by safety filters. Try a different photo or style.';
    // Trim long server payloads
    return msg.length > 200 ? msg.slice(0, 200) + '…' : msg;
  }

  // Restore only the selected style between refreshes
  React.useEffect(() => {
    try {
      const style = localStorage.getItem('studio_style');
      if (style) setState((s) => ({ ...s, style }));
    } catch {}
    // Proactively clear any legacy session cache if present
    try {
      sessionStorage.removeItem('studio_last');
    } catch {}
  }, []);

  // Persist only the selected style (no images/results)
  React.useEffect(() => {
    try {
      if (state?.style) localStorage.setItem('studio_style', state.style);
    } catch {}
  }, [state?.style]);

  const onImageSelected = (file, src) => {
    if (!file || !src) return;
    setError('');
    // If a style was picked earlier (during idle), jump straight to ready
    setState((prev) => {
      if (prev?.style) return { key: 'ready', file, src, style: prev.style };
      return { key: 'imageSelected', file, src };
    });
    try {
      track('upload_done', { size: file.size, mime: file.type });
    } catch {}
  };

  const onStyleSelected = (style) => {
    if (!style) return;
    setError('');
    const f = state.file,
      src = state.src;
    try {
      track('style_select', { styleId: style, hasPhoto: Boolean(src) });
    } catch {}
    // Allow selection even during idle to avoid double-select after upload
    if (state.key === 'idle') {
      setState({ ...state, style });
      return;
    }
    // If we already have a result, keep showing it while updating the style selection
    if (state.key === 'result') {
      setState({ ...state, style });
      return;
    }
    // Any other state (e.g., ready after Try another): preserve existing result
    if (src) {
      setState({
        key: 'ready',
        file: f,
        src,
        style,
        resultUrl: state.resultUrl,
        lastDurationMs: state.lastDurationMs,
        resultStyle: state.resultStyle,
      });
    } else {
      setState({ ...state, style });
    }
  };

  const canGenerate =
    state.key === 'ready' || state.key === 'result' || state.key === 'error';

  const generate = async () => {
    if (!canGenerate) return;
    setError('');
    const { file, src, style } = state;
    setState({ key: 'generating', file, src, style });
    try {
      track('generate_start', { styleId: style });
    } catch {}
    const form = new FormData();
    if (file) form.append('photo', file, file.name || 'photo.jpg');
    form.append('selections', JSON.stringify([]));
    form.append('prompt', compilePrompt(style));
    form.append('mode', 'style');
    const t0 = Date.now();
    try {
      const j = await generateStyle(form);
      if (j?.job_id && !j?.result_url) {
        // poll
        const url = await pollUntil(j.job_id);
        // Persist the style used for this result so UI doesn't change when selecting a new style later
        setState({ key: 'result', file, src, style, resultStyle: style, resultUrl: url, lastDurationMs: Date.now() - t0 });
        track('generation_succeeded', { style, duration_ms: Date.now() - t0 });
        track('generate_success', { styleId: style, ms: Date.now() - t0 });
        return;
      }
      if (j?.result_url) {
        setState({ key: 'result', file, src, style, resultStyle: style, resultUrl: j.result_url, lastDurationMs: Date.now() - t0 });
        track('generation_succeeded', { style, duration_ms: Date.now() - t0 });
        track('generate_success', { styleId: style, ms: Date.now() - t0 });
        return;
      }
      throw new Error('Invalid response');
    } catch (e) {
      setError(prettyErrorMessage(e));
      setState({
        key: 'error',
        file,
        src,
        style,
        message: String(e?.message || e),
      });
      track('generation_failed', { style, error: String(e?.message || e) });
      track('generate_error', { styleId: style, code: String(e?.message || e) });
    }
  };

  async function pollUntil(
    jobId,
    { intervalMs = 1500, timeoutMs = 120000 } = {},
  ) {
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort('timeout'), timeoutMs);
    try {
      for (;;) {
        const j = await pollJob(jobId);
        if (j?.status === 'succeeded' && j?.result_url) return j.result_url;
        if (j?.status === 'failed') throw new Error(j?.error || 'Job failed');
        await new Promise((r) => setTimeout(r, intervalMs));
      }
    } finally {
      clearTimeout(to);
    }
  }

  const download = async (format = 'png') => {
    if (state.key !== 'result') return;
    try {
      const { downloadOrShareImage } = await import('./download.js');
      const fname = `style-${state.style}.${format}`;
      const res = await downloadOrShareImage({
        url: state.resultUrl,
        filename: fname,
        title: 'My styled image',
        text: 'Created with Style Studio',
        preferShare: false,
      });
      track('download_clicked', { format, mode: res?.mode || 'unknown' });
    } catch (e) {
      track('download_error', { format, error: String(e?.message || e) });
      try { window.open(state.resultUrl, '_blank'); } catch {}
    }
  };

  // Exit result view back to the generator with the same photo/style
  const tryAnother = () => {
    setError('');
    setState((s) => {
      if (!s) return { key: 'idle' };
      return {
        key: 'ready',
        file: s.file,
        src: s.src,
        style: s.style,
        // Keep the last result visible for context
        resultUrl: s.resultUrl,
        lastDurationMs: s.lastDurationMs,
        resultStyle: s.resultStyle || s.style,
      };
    });
    try { track('try_another'); } catch {}
  };

  const copy = async () => {
    if (state.key !== 'result') return;
    const res = await fetch(state.resultUrl);
    const blob = await res.blob();
    await navigator.clipboard.write([
      new window.ClipboardItem({ [blob.type]: blob }),
    ]);
  };

  const replacePhoto = () => {
    // Clear image and style, return to idle
    setError('');
    setState({ key: 'idle' });
    try { localStorage.removeItem('studio_style'); } catch {}
  };

  // Remove only the photo while keeping the selected style.
  // This allows the UI to show the selected-style strip and "Upload" CTA.
  const clearPhotoKeepStyle = () => {
    setError('');
    setState((s) => ({ key: 'idle', style: s?.style }));
    // Intentionally keep studio_style in localStorage
    try { track('photo_cleared_keep_style', { style: state?.style }); } catch {}
  };

  return {
    state,
    error,
    onImageSelected,
    onStyleSelected,
    canGenerate,
    generate,
    download,
    copy,
    tryAnother,
    replacePhoto,
    clearPhotoKeepStyle,
  };
}
