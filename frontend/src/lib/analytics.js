export function track(name, props) {
  // No-op logger today; replace with real analytics later.
  try {
    console.debug('[analytics]', name, props || {});
  } catch {}
}
