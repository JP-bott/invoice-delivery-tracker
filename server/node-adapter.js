// Adapts a Node (req, res) pair to the shared API handler.
// Business APIs are accessible without application sign-in.
import { handle } from './handler.js';
import { fail, errorResponse } from './http.js';

async function readBody(req) {
  if (['GET', 'HEAD'].includes(String(req.method).toUpperCase())) return undefined;
  let raw = req.body;
  if (raw === undefined) {
    const chunks = [];
    let total = 0;
    for await (const c of req) {
      total += c.length;
      if (total > 16000) throw Object.assign(new Error('Request too large'), { status: 413 });
      chunks.push(c);
    }
    raw = Buffer.concat(chunks).toString('utf8');
  }
  if (typeof raw !== 'string') return raw;
  return raw.trim() ? JSON.parse(raw) : undefined;
}

const isMutation = (method) => !['GET', 'HEAD', 'OPTIONS'].includes(method);
const toObject = (headers = {}) => Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));

// Compare to the origin of THIS request. Vercel preview URLs and production custom domains differ.
function sameOrigin(req, headers) {
  if (headers['sec-fetch-site'] === 'cross-site') return false;
  if (!headers.origin) return true; // Native clients may not send Origin.
  try {
    const origin = new URL(headers.origin);
    if (!['http:', 'https:'].includes(origin.protocol)) return false;
    const protocol = isSecure(req, headers) ? 'https:' : 'http:';
    const hosts = [headers['x-forwarded-host'], headers.host]
      .filter((value) => typeof value === 'string' && value.trim())
      .map((value) => value.split(',')[0].trim());
    return hosts.some((host) => {
      try { return new URL(`${protocol}//${host}`).origin === origin.origin; }
      catch { return false; }
    });
  } catch { return false; }
}

function isSecure(req, headers) {
  return Boolean(process.env.VERCEL) || headers['x-forwarded-proto'] === 'https' || Boolean(req.socket?.encrypted);
}

export async function nodeHandler(req, res) {
  let r;
  const headers = toObject(req.headers);
  try {
    const url = new URL(req.url, 'http://localhost');
    const method = String(req.method || 'GET').toUpperCase();
    let body;
    try { body = await readBody(req); } catch {
      r = fail(400, 'BAD_REQUEST', 'Malformed or oversized JSON body');
    }
    if (!r && isMutation(method) && !sameOrigin(req, headers)) {
      r = fail(403, 'INVALID_ORIGIN', 'Request origin is not allowed');
    }
    if (!r) r = await handle({ method, path: url.pathname, query: Object.fromEntries(url.searchParams), body });
  } catch (e) {
    r = errorResponse(e);
  }
  res.statusCode = r.status;
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (r.body === undefined) return res.end();
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(r.body));
}
