import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.RESEND_API_KEY = 'test';
process.env.CONTACT_TO_EMAIL = 'owner@example.com';

const { default: handler } = await import('../api/contact.js');
const { normalizeMessage } = await import('../api/_rate-limit.js');

const ORIGIN = 'https://tomoki-arai.vercel.app';
let mailOk = true;
let sent = 0;
globalThis.fetch = async () => {
  sent += 1;
  return { ok: mailOk, json: async () => ({}), text: async () => '' };
};

function post(body, ip) {
  return new Promise((resolve) => {
    const res = {
      statusCode: 0,
      headers: {},
      setHeader(k, v) { this.headers[k] = v; },
      end(text) { resolve({ status: this.statusCode, headers: this.headers, body: JSON.parse(text) }); },
    };
    handler({ method: 'POST', headers: { origin: ORIGIN, 'x-real-ip': ip }, body }, res);
  });
}

const form = (email, message) => ({ name: 'テスト', email, type: 'ご質問', message });

test('同じ人からの2通目は、5分あけるまで受け付けない', async () => {
  assert.equal((await post(form('a@example.com', '一通目です'), '10.0.0.1')).status, 200);
  const second = await post(form('a@example.com', '二通目です'), '10.0.0.1');
  assert.equal(second.status, 429);
  assert.equal(second.body.code, 'TOO_SOON');
  assert.equal(second.headers['Retry-After'], '300');
});

test('IP が変わっても、同じメールアドレスからは5分あける', async () => {
  assert.equal((await post(form('b@example.com', 'はじめまして'), '10.0.0.2')).status, 200);
  assert.equal((await post(form('b@example.com', '別の内容です'), '10.0.0.3')).body.code, 'TOO_SOON');
});

test('同じような内容は、送り主が違っても受け付けない', async () => {
  assert.equal((await post(form('c@example.com', '格安で SEO 対策します!'), '10.0.0.4')).status, 200);
  const copy = await post(form('d@example.com', '格安でＳＥＯ対策します'), '10.0.0.5');
  assert.equal(copy.status, 429);
  assert.equal(copy.body.code, 'DUPLICATE');
});

test('メールが届かなかった送信は回数に数えず、すぐ送り直せる', async () => {
  mailOk = false;
  assert.equal((await post(form('e@example.com', '届かない一通'), '10.0.0.6')).status, 502);
  mailOk = true;
  const before = sent;
  assert.equal((await post(form('e@example.com', '届かない一通'), '10.0.0.6')).status, 200);
  assert.equal(sent, before + 1);
});

test('全角半角・大小文字・空白・記号の違いは同じ内容とみなす', () => {
  assert.equal(normalizeMessage('Hello,  ＷＯＲＬＤ！'), normalizeMessage('hello world'));
});
