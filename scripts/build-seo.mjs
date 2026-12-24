import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { SITE_URL, PAGE_METADATA, getPageMetadata } from '../src/lib/seo.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const server = await createServer({ root, server: { middlewareMode: true } });
let courses;
try {
  courses = (await server.ssrLoadModule('/src/coursesAPI/api.jsx')).default;
} finally {
  await server.close();
}
const pages = Object.keys(PAGE_METADATA).concat(courses.map(course =>
  `/courses/${encodeURIComponent(course.courseName.toLowerCase()).replace(/%26/g, '&')}`));
const escape = value => String(value).replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const template = await readFile(resolve(root, 'dist/index.html'), 'utf8');
// Account, payment and unknown routes must not inherit homepage indexing signals.
await writeFile(resolve(root, 'dist/app.html'), template
  .replace(/<meta\b(?=[^>]*name="robots")[^>]+>/, '<meta name="robots" content="noindex, follow" />')
  .replace(/<link\b(?=[^>]*rel="canonical")[^>]+>/, '')
  .replace(/<meta\b(?=[^>]*property="og:url")[^>]+>/, ''));
const links = pages.map(path => `<li><a href="${escape(path)}">${escape(getPageMetadata(path, courses).title.split(' | ')[0])}</a></li>`).join('');

for (const path of pages) {
  const { title, description } = getPageMetadata(path, courses);
  const url = SITE_URL + path;
  // Helmet must own initial tags too, otherwise SPA navigation leaves duplicates.
  let html = template.replace(/<title[^>]*>.*?<\/title>/s, `<title data-react-helmet="true">${escape(title)}</title>`)
    .replace(/<meta\b(?=[^>]*(?:name|property)="(?:description|robots|og:[^"]+|twitter:[^"]+)")[^>]*>/g, '')
    .replace(/<link\b(?=[^>]*rel="canonical")[^>]+>/g, '')
    .replace(/<script data-react-helmet="true" type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
  const meta = (key, value, property = false) => `<meta data-react-helmet="true" ${property ? 'property' : 'name'}="${key}" content="${escape(value)}" />`;
  const tags = [
    meta('description', description),
    meta('robots', 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1'),
    `<link data-react-helmet="true" rel="canonical" href="${escape(url)}" />`,
    ...Object.entries({ type: 'website', site_name: 'T.O Analytics', title, description, url, image: `${SITE_URL}/og-image.png`, 'image:width': '1200', 'image:height': '630', 'image:alt': 'T.O Analytics technology training and mentorship' }).map(([key, value]) => meta(`og:${key}`, value, true)),
    ...Object.entries({ card: 'summary_large_image', title, description, image: `${SITE_URL}/og-image.png` }).map(([key, value]) => meta(`twitter:${key}`, value)),
    `<script data-react-helmet="true" type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', '@id': `${url}#webpage`, url, name: title, description, inLanguage: 'en', isPartOf: { '@id': `${SITE_URL}/#website` } }).replace(/</g, '\\u003c')}</script>`,
  ].join('\n');
  html = html.replace('</head>', `${tags}\n</head>`)
    .replace(/<noscript>\s*<main[\s\S]*?<\/noscript>/, '')
    .replace(/<div id="root">[\s\S]*?<\/div>/, `<div id="root"><main style="max-width:900px;margin:3rem auto;padding:0 1.5rem;font-family:Arial,sans-serif;line-height:1.6"><h1>${escape(title.split(' | ')[0])}</h1><p>${escape(description)}</p><nav aria-label="Explore T.O Analytics"><ul>${links}</ul></nav><p>The interactive experience loads with JavaScript enabled.</p></main></div>`);
  const destination = resolve(root, 'dist', path === '/' ? 'index.html' : `${decodeURIComponent(path.slice(1))}/index.html`);
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, html);
}
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(path => `  <url><loc>${escape(SITE_URL + path)}</loc></url>`).join('\n')}\n</urlset>\n`;
await writeFile(resolve(root, 'dist/sitemap.xml'), sitemap);
await writeFile(resolve(root, 'public/sitemap.xml'), sitemap);
console.log(`Generated searchable HTML and sitemap for ${pages.length} public pages.`);
