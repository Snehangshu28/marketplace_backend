/**
 * Redirect browser back to the SPA after OAuth with query params (no secrets).
 */
function getFrontendBaseUrl() {
  const raw = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
  return raw.split(',')[0].trim().replace(/\/$/, '');
}

/**
 * @param {import('express').Response} res
 * @param {'meta'|'youtube'} provider
 * @param {Record<string, string | number | undefined | null>} params
 */
function redirectOAuthSuccess(res, provider, params) {
  const base = getFrontendBaseUrl();
  const u = new URL('/profile', base);
  u.searchParams.set('oauth', provider);
  Object.entries(params).forEach(([k, v]) => {
    if (v != null && String(v) !== '') u.searchParams.set(k, String(v));
  });
  return res.redirect(302, u.toString());
}

/**
 * @param {import('express').Response} res
 * @param {'meta'|'youtube'} provider
 * @param {string} message
 */
function redirectOAuthError(res, provider, message) {
  const base = getFrontendBaseUrl();
  const u = new URL('/profile', base);
  u.searchParams.set('oauth_error', provider);
  u.searchParams.set('message', String(message || 'OAuth failed').slice(0, 600));
  return res.redirect(302, u.toString());
}

module.exports = { getFrontendBaseUrl, redirectOAuthSuccess, redirectOAuthError };
