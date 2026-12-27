# Public page-view counter (Cloudflare Workers + D1)

This adds one shared public visit total to the English and Finnish footers. A visit is counted only if the visitor allows visit statistics, at most once per 24 hours (a timestamp in localStorage); otherwise the total is only read. It does not identify people or use cookies. Automated clients that do not execute JavaScript are generally not counted.

## Files

- `worker.js`: Cloudflare Worker API.
- `schema.sql`: D1 table initialization.
- `/assets/visitor-counter.js`: browser-side counter.
- Both homepages include a small footer display.

## Cloudflare setup — do this only after reviewing the branch

1. In Cloudflare, open **Workers & Pages** and create a D1 database named `raman-site-stats`.
2. Open the D1 database's **Console** and run the complete contents of `schema.sql`.
3. Create a Worker named `raman-public-pageviews`. Paste the contents of `worker.js` into its editor and deploy the Worker.
4. In the Worker settings, add a **D1 database binding**:
   - Variable name: `DB`
   - D1 database: `raman-site-stats`
5. Add a Worker route for the zone `ramanbhandari.com.np`:
   - Route pattern: `ramanbhandari.com.np/api/visitor-count*`
   - Ensure the domain is proxied through Cloudflare.
6. After the website branch is approved and merged separately, test:
   - Open `https://ramanbhandari.com.np/api/visitor-count` — it should return JSON with `pageViews`.
   - Load the English and Finnish homepages and confirm the same total appears in both footers.

## Important

- Creating the Worker/D1 and adding its route are separate Cloudflare changes; this repository branch does not perform them.
- The GitHub Pages workflow deploys only on pushes to `main`. This feature branch will not publish the website.
- Do not merge this branch until the Worker, D1 binding, route and test plan have been reviewed.
- This is a simple public total, not a tamper-proof audit metric. Valid same-origin page loads can increase it.
- The counter uses no cookies and stores only one aggregate integer. It does not store IP addresses, user agents, URLs, or visitor identifiers.
