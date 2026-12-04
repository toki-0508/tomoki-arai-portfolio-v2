// お問い合わせの送信回数を制限する(api/ の _ で始まるファイルは API として公開されない)
//
// Upstash Redis(Vercel の Marketplace から接続)の環境変数があれば、そこに記録する。
// ない場合は関数のメモリに記録する。メモリは関数が起動し直すと消え、
// 同時に動いている別の関数とは共有されないので、あくまで最低限の制限になる。
import { createHash } from 'node:crypto';

const REDIS_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

// IP やメールアドレスはそのまま残さず、ハッシュにしてから鍵にする
export const hashKey = (value) => createHash('sha256').update(String(value)).digest('hex').slice(0, 32);

// 「同じような内容」をまとめるため、全角半角・大小文字・空白・記号の違いを無視する
export function normalizeMessage(message) {
  return message.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '');
}

const memory = new Map();

function memoryClaim(key, seconds, now = Date.now()) {
  for (const [k, expiresAt] of memory) if (expiresAt <= now) memory.delete(k);
  if (memory.has(key)) return false;
  memory.set(key, now + seconds * 1000);
  return true;
}

async function redis(command) {
  const res = await fetch(REDIS_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
  });
  if (!res.ok) throw new Error(`Redis ${res.status}`);
  return (await res.json()).result;
}

// 鍵がまだなければ記録して true。記録済み(制限中)なら false
export async function claim(key, seconds) {
  if (!REDIS_URL || !REDIS_TOKEN) return memoryClaim(key, seconds);
  try {
    return (await redis(['SET', key, '1', 'NX', 'EX', String(seconds)])) === 'OK';
  } catch (error) {
    // 記録先が落ちていても問い合わせ自体は止めない。メモリで最低限の制限をかける
    console.error('Rate limit store failed', error.message);
    return memoryClaim(key, seconds);
  }
}

export async function release(keys) {
  for (const key of keys) memory.delete(key);
  if (!REDIS_URL || !REDIS_TOKEN || keys.length === 0) return;
  try {
    await redis(['DEL', ...keys]);
  } catch (error) {
    console.error('Rate limit store failed', error.message);
  }
}
