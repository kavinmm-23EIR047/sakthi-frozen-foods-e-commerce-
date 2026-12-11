// FRONTEND_URL is a comma-separated CORS allow-list (localhost + production domains).
// Links inside emails/Telegram need ONE public storefront URL, never the whole list.
const DEFAULT_SITE_URL = 'https://buy.tnmockmeat.com';

function clean(url) {
  return String(url || '').trim().replace(/\/+$/, '');
}

function isValidUrl(url) {
  return /^https?:\/\/[^\s,]+$/i.test(url);
}

function isLocal(url) {
  return /\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:|\/|$)/i.test(url);
}

function resolvePublicSiteUrl() {
  const explicit = clean(process.env.PUBLIC_SITE_URL || process.env.STOREFRONT_URL);
  if (isValidUrl(explicit)) return explicit;

  const candidates = String(process.env.FRONTEND_URL || '')
    .split(',')
    .map(clean)
    .filter(isValidUrl);

  return (
    candidates.find((u) => !isLocal(u) && /^https:\/\/buy\./i.test(u)) ||
    candidates.find((u) => !isLocal(u) && /^https:\/\//i.test(u)) ||
    candidates.find((u) => !isLocal(u)) ||
    DEFAULT_SITE_URL
  );
}

module.exports = { resolvePublicSiteUrl };
