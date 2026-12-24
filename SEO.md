# Search visibility

`npm run build` generates individual public HTML pages and a sitemap using the metadata in `src/lib/seo.js` and the real course catalog. Each page includes its own canonical URL, description, social cards, structured data, and a readable introduction with navigation before React loads. This is a progressive loading summary, not a full server-rendered copy of the interactive page. `RouteSeo` owns metadata after navigation. Vercel routes public pages to their generated files; other app routes use a noindex shell.

Run `node scripts/check-seo.mjs` after the build. When adding a public route, update the shared metadata and its explicit Vercel rewrite. Course changes also require keeping Vercel course rewrites aligned. Keep account, checkout, student and admin pages out of the public list. Noindex is not access control.

## After deploying

1. Verify ownership of `https://www.to-analytics.com/` in [Google Search Console](https://search.google.com/search-console) and [Bing Webmaster Tools](https://www.bing.com/webmasters/).
2. Submit `https://www.to-analytics.com/sitemap.xml` to both. Inspect the homepage, courses, Splunk course and free lab URLs in Search Console, test the live pages, and request indexing.
3. Confirm the deployed pages return their individual HTML, canonical URL and a 200 response. Confirm www/non-www and HTTP/HTTPS resolve to the preferred HTTPS www domain using permanent redirects in hosting domain settings.
4. Check structured data with [Schema Markup Validator](https://validator.schema.org/) and review Page Indexing and Core Web Vitals in Search Console.
5. Publish useful original lessons tied to the actual courses: SPL examples, Linux exercises, lab walkthroughs, and career preparation. Include author, review date, relevant internal links, and clear answers to learners' questions. Avoid promising certification, placement or trading returns unless substantiated.
6. Link the site from official business and social profiles. Use consistent business name and contact details. Review search queries and landing-page performance monthly and improve pages receiving relevant impressions.

These changes support discovery across search engines and link previews. Rankings and inclusion remain search-engine decisions. No search engine verification or sitemap submission happens during a local build.

References: [Google JavaScript SEO](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics), [canonical URLs](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls), [sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap).
