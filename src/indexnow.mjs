// Tells Bing, Naver, Yandex and Seznam (IndexNow) about every URL in the sitemap. Run after a deploy: npm run indexnow
// The key file <key>.txt at the site root proves we own the host.
import { readFileSync, readdirSync } from 'node:fs';
const key = readdirSync('.').find(f => /^[0-9a-f]{32}\.txt$/.test(f)).slice(0, -4);
const urlList = [...readFileSync('sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: 'sleepycoyote.com', key, keyLocation: `https://sleepycoyote.com/${key}.txt`, urlList }),
});
console.log(`IndexNow: ${urlList.length} urls -> HTTP ${res.status} ${await res.text()}`);
if (!res.ok) process.exit(1);
