const UTM_KEY = 'tg_utm_attribution';

export function captureUtmFromUrl(searchString) {
  if (typeof window === 'undefined' || !searchString) return;
  const params = new URLSearchParams(searchString);
  const utm_source = params.get('utm_source');
  const utm_medium = params.get('utm_medium');
  const utm_campaign = params.get('utm_campaign');

  if (utm_source || utm_medium || utm_campaign) {
    try {
      window.sessionStorage.setItem(
        UTM_KEY,
        JSON.stringify({ utm_source, utm_medium, utm_campaign })
      );
    } catch {
      // Ignore storage errors
    }
  }
}

export function getCapturedUtm() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(UTM_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function buildUtmShareUrl(path, source = 'whatsapp', campaign = 'product_share') {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const url = new URL(`${origin}${path}`);
  url.searchParams.set('utm_source', source);
  url.searchParams.set('utm_medium', 'social');
  url.searchParams.set('utm_campaign', campaign);
  return url.toString();
}
