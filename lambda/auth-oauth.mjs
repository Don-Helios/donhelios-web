import crypto from 'crypto';

/**
 * Hardened GitHub OAuth proxy for Sveltia CMS (and Decap CMS) on AWS Lambda.
 *
 * Required Environment Variables:
 *   GITHUB_CLIENT_ID      - Your GitHub OAuth App Client ID
 *   GITHUB_CLIENT_SECRET  - Your GitHub OAuth App Client Secret
 *   ALLOWED_ORIGIN        - Optional, defaults to "https://donhelios.com"
 *
 * Supported Routes (API Gateway REST v1, HTTP API v2, or Lambda Function URL):
 *   GET /auth
 *   GET /callback
 */

const ALLOWED_ORIGIN = (process.env.ALLOWED_ORIGIN || 'https://donhelios.com').replace(/\/$/, '');
const STATE_COOKIE_NAME = 'oauth_state';

function getRequestInfo(event) {
  const method = event.httpMethod || event.requestContext?.http?.method || 'GET';
  const rawPath = event.path || event.rawPath || '/';
  const query = event.queryStringParameters || {};
  const domainName = event.requestContext?.domainName || event.headers?.host || 'auth.donhelios.com';
  const cookieHeader = event.headers?.cookie || event.headers?.Cookie || '';
  const cookies = Array.isArray(event.cookies)
    ? event.cookies.join('; ')
    : cookieHeader;

  return { method, rawPath, query, domainName, cookies };
}

function parseCookie(cookieHeader, name) {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return decodeURIComponent(rest.join('='));
  }
  return null;
}

function safeJsonForScript(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

function buildCallbackHtml({ status, payload }) {
  const allowedOriginJson = safeJsonForScript(ALLOWED_ORIGIN);
  const messageStr = safeJsonForScript(
    `authorization:github:${status}:${JSON.stringify(payload)}`
  );

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Solarium Auth</title>
</head>
<body>
  <p>Completing sign-in…</p>
  <script>
    (function () {
      const allowedOrigin = ${allowedOriginJson};
      const authMessage = ${messageStr};

      if (!window.opener) {
        document.body.textContent = 'Authorization finished. You can close this window.';
        return;
      }

      function receiveMessage(event) {
        if (event.origin !== allowedOrigin) {
          return;
        }
        window.removeEventListener('message', receiveMessage, false);
        window.opener.postMessage(authMessage, allowedOrigin);
        window.close();
      }

      window.addEventListener('message', receiveMessage, false);
      window.opener.postMessage('authorizing:github', allowedOrigin);
    })();
  </script>
</body>
</html>`;
}

export const handler = async (event) => {
  const { method, rawPath, query, domainName, cookies } = getRequestInfo(event);

  const corsHeaders = {
    'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
  };

  if (method === 'OPTIONS') {
    return { statusCode: 200, headers: corsHeaders, body: '' };
  }

  try {
    if (rawPath === '/auth' || rawPath.endsWith('/auth')) {
      if (!process.env.GITHUB_CLIENT_ID || !process.env.GITHUB_CLIENT_SECRET) {
        console.error('Missing GITHUB_CLIENT_ID or GITHUB_CLIENT_SECRET');
        return {
          statusCode: 500,
          headers: corsHeaders,
          body: JSON.stringify({ error: 'OAuth provider is not configured' }),
        };
      }

      const state = crypto.randomBytes(16).toString('hex');
      const scope = query.scope || 'repo';

      const authUrl = new URL('https://github.com/login/oauth/authorize');
      authUrl.searchParams.set('client_id', process.env.GITHUB_CLIENT_ID);
      authUrl.searchParams.set('redirect_uri', `https://${domainName}/callback`);
      authUrl.searchParams.set('scope', scope);
      authUrl.searchParams.set('state', state);

      return {
        statusCode: 302,
        headers: {
          ...corsHeaders,
          Location: authUrl.toString(),
          'Cache-Control': 'no-store',
          'Set-Cookie': `${STATE_COOKIE_NAME}=${state}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=600`,
        },
        body: '',
      };
    }

    if (rawPath === '/callback' || rawPath.endsWith('/callback')) {
      const code = query.code;
      const state = query.state;
      const expectedState = parseCookie(cookies, STATE_COOKIE_NAME);

      const clearCookie = `${STATE_COOKIE_NAME}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;

      if (!code) {
        return {
          statusCode: 400,
          headers: { ...corsHeaders, 'Set-Cookie': clearCookie, 'Cache-Control': 'no-store' },
          body: JSON.stringify({ error: 'Missing authorization code' }),
        };
      }

      if (!state || !expectedState || state !== expectedState) {
        console.warn('OAuth state mismatch');
        return {
          statusCode: 403,
          headers: {
            ...corsHeaders,
            'Content-Type': 'text/html; charset=utf-8',
            'Set-Cookie': clearCookie,
            'Cache-Control': 'no-store',
          },
          body: buildCallbackHtml({
            status: 'error',
            payload: { error: 'Invalid OAuth state parameter' },
          }),
        };
      }

      const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: new URLSearchParams({
          client_id: process.env.GITHUB_CLIENT_ID,
          client_secret: process.env.GITHUB_CLIENT_SECRET,
          code,
        }).toString(),
      });

      const tokenData = await tokenRes.json();

      if (!tokenRes.ok || tokenData.error || !tokenData.access_token) {
        console.error('GitHub OAuth token exchange failed:', tokenData.error || tokenRes.status);
        return {
          statusCode: 400,
          headers: {
            ...corsHeaders,
            'Content-Type': 'text/html; charset=utf-8',
            'Set-Cookie': clearCookie,
            'Cache-Control': 'no-store',
          },
          body: buildCallbackHtml({
            status: 'error',
            payload: { error: tokenData.error_description || tokenData.error || 'Token exchange failed' },
          }),
        };
      }

      return {
        statusCode: 200,
        headers: {
          ...corsHeaders,
          'Content-Type': 'text/html; charset=utf-8',
          'Set-Cookie': clearCookie,
          'Cache-Control': 'no-store',
        },
        body: buildCallbackHtml({
          status: 'success',
          payload: { token: tokenData.access_token, provider: 'github' },
        }),
      };
    }

    return {
      statusCode: 404,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Not found' }),
    };
  } catch (error) {
    console.error('Unhandled OAuth error:', error.message);
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Internal server error' }),
    };
  }
};
