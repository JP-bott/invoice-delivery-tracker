import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { nodeHandler } from '../node-adapter.js';
import { resetDb } from '../database/db.js';

let oldEnv, dir;
beforeAll(() => {
  oldEnv = { ...process.env };
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'idt-public-'));
  process.env.TURSO_DATABASE_URL = 'file:' + path.join(dir, 'tracker.db');
  delete process.env.TURSO_AUTH_TOKEN;
  delete process.env.VERCEL;
  resetDb();
});
afterAll(() => { process.env = oldEnv; resetDb(); fs.rmSync(dir, { recursive: true, force: true }); });

async function request(method, url, body, origin = 'http://localhost:5173') {
  const req = { method, url, body, headers: { host: 'localhost:5173', origin } };
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(b) { this.output = b; } };
  await nodeHandler(req, res);
  return { status: res.statusCode, body: res.output ? JSON.parse(res.output) : null, headers: res.headers };
}

describe('workspace without application sign-in', () => {
  it('allows reading and creating invoices without a session or authentication cookie', async () => {
    const invoice = { date_issued: '2026-11-10', delivery_date: '2026-11-10', invoice_prefix: 'SI', client_name: 'Example Client', product_service: 'IT Services', amount: 100, payment_status: 'Pending', amount_paid: 0 };
    expect((await request('GET', '/api/invoices')).status).toBe(200);
    const created = await request('POST', '/api/invoices', invoice);
    expect(created.status).toBe(201);
    expect(created.headers).not.toHaveProperty('Set-Cookie');
    expect((await request('GET', '/api/invoices/' + created.body.id)).status).toBe(200);
    expect((await request('DELETE', '/api/invoices/' + created.body.id)).status).toBe(204);
  });
  it('allows dashboard and settings reads without a session', async () => {
    for (const url of ['/api/dashboard/summary', '/api/clients', '/api/products', '/api/invoice-fields', '/api/dashboard-filters', '/api/timeline-stages']) {
      expect((await request('GET', url)).status, url).toBe(200);
    }
  });
  it('removes old account endpoints and retains the cross-origin mutation guard', async () => {
    expect((await request('GET', '/api/auth/me')).status).toBe(404);
    expect((await request('POST', '/api/auth/signin', {})).status).toBe(404);
    expect((await request('POST', '/api/invoices', {}, 'https://evil.example')).status).toBe(403);
  });
});
