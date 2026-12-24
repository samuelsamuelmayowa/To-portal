import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const sitemap = await readFile(new URL('../dist/sitemap.xml', import.meta.url), 'utf8');
const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1].replace(/&amp;/g, '&'));
const { rewrites } = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
assert.equal(urls.length, new Set(urls).size);
for (const url of urls) {
  const path = new URL(url).pathname;
  const route = rewrites.find(rule => rule.source === decodeURIComponent(path));
  assert.equal(route?.destination, path === '/' ? '/index.html' : `${decodeURIComponent(path)}/index.html`, `Hosting route missing for ${url}`);
  const html = await readFile(new URL(`../dist/${path === '/' ? '' : decodeURIComponent(path.slice(1)) + '/'}index.html`, import.meta.url), 'utf8');
  assert.equal((html.match(/rel="canonical"/g) || []).length, 1, url);
  assert.ok(html.includes(`href="${url.replace(/&/g, '&amp;')}"`), url);
  assert.equal((html.match(/name="description"/g) || []).length, 1, url);
  assert.equal((html.match(/name="robots"/g) || []).length, 1, url);
  assert.ok(!html.includes('noindex'), url);
  assert.ok(html.includes('<h1>') && html.includes('<nav '), url);
  for (const match of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) JSON.parse(match[1]);
}
const fallback = await readFile(new URL('../dist/app.html', import.meta.url), 'utf8');
assert.ok(fallback.includes('noindex, follow'));
assert.ok(!fallback.includes('rel="canonical"'));
console.log(`SEO checks passed for ${urls.length} public pages and the app fallback.`);
