/**
 * TEMP — minimal Facebook Login for local testing (no state, JSON /me).
 * Authorize URL and token exchange must use the same redirect_uri (Meta validates exact match).
 */
const axios = require('axios');
const { getMetaConfig } = require('../meta/meta.config');

const redirectUri =
  'https://2f27-2409-4091-4a-260a-3c98-99b6-5bd0-9a7.ngrok-free.app/api/auth/facebook/callback';

function getCredentials() {
  const appId =
    (process.env.FACEBOOK_APP_ID && String(process.env.FACEBOOK_APP_ID).trim()) ||
    (process.env.META_APP_ID && String(process.env.META_APP_ID).trim()) ||
    '';
  const appSecret =
    (process.env.FACEBOOK_APP_SECRET && String(process.env.FACEBOOK_APP_SECRET).trim()) ||
    (process.env.META_APP_SECRET && String(process.env.META_APP_SECRET).trim()) ||
    '';
  return { appId, appSecret };
}

function startFacebookSimple(req, res) {
  const { appId, appSecret } = getCredentials();
  if (!appId || !appSecret) {
    return res.status(500).json({
      error: 'Set META_APP_ID/META_APP_SECRET or FACEBOOK_APP_ID/FACEBOOK_APP_SECRET',
    });
  }

  const { graphVersion } = getMetaConfig();
  const scope = 'email,public_profile';
  const params = new URLSearchParams({
    client_id: appId,
    redirect_uri: redirectUri,
    scope,
    response_type: 'code',
  });
  const url = `https://www.facebook.com/${graphVersion}/dialog/oauth?${params.toString()}`;
  return res.redirect(302, url);
}

async function callbackFacebookSimple(req, res) {
  try {
    const code = req.query.code;
    if (!code) {
      return res.status(400).json({ error: 'Missing authorization code' });
    }

    const { appId, appSecret } = getCredentials();
    const { graphVersion } = getMetaConfig();

    const tokenUrl = `https://graph.facebook.com/${graphVersion}/oauth/access_token`;
    const tokenResponse = await axios.get(tokenUrl, {
      params: {
        client_id: appId,
        client_secret: appSecret,
        redirect_uri: redirectUri,
        code: String(code),
      },
      timeout: 30000,
      validateStatus: () => true,
    });

    if (tokenResponse.status < 200 || tokenResponse.status >= 300 || !tokenResponse.data) {
      console.log('[facebook-simple] token error:', tokenResponse.data || tokenResponse.status);
      return res.status(500).json({ error: 'Facebook login failed' });
    }

    if (tokenResponse.data.error) {
      console.log('[facebook-simple] token error:', tokenResponse.data.error);
      return res.status(500).json({ error: 'Facebook login failed' });
    }

    const accessToken = tokenResponse.data.access_token;
    const userResponse = await axios.get(`https://graph.facebook.com/${graphVersion}/me`, {
      params: {
        fields: 'id,name,email',
        access_token: accessToken,
      },
      timeout: 30000,
      validateStatus: () => true,
    });

    if (userResponse.status < 200 || userResponse.status >= 300 || !userResponse.data) {
      console.log('[facebook-simple] /me error:', userResponse.data || userResponse.status);
      return res.status(500).json({ error: 'Facebook login failed' });
    }

    if (userResponse.data.error) {
      console.log('[facebook-simple] /me error:', userResponse.data.error);
      return res.status(500).json({ error: 'Facebook login failed' });
    }

    return res.json(userResponse.data);
  } catch (error) {
    console.log(error.response?.data || error.message);
    return res.status(500).json({ error: 'Facebook login failed' });
  }
}

module.exports = {
  startFacebookSimple,
  callbackFacebookSimple,
};
