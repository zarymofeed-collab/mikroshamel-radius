# MikroShamel RADIUS — project structure

The original single-page application has been separated without rewriting its logic.

- `index.html`: all page markup and original element IDs.
- `assets/css/`: 21 numbered stylesheets in the original cascade order.
- `assets/js/`: 18 ordered classic scripts; authentication, subscriptions, status/navigation, dashboard, sessions, log, cards, plans, single card, printing, sales, troubleshooting, sidebar/PWA and administrative page.
- `sw.js`: service worker, cache v7.
- `wrangler.jsonc`: unchanged Cloudflare static deployment configuration.

Do not change the loading order of the classic scripts or set them to async/module: the existing code shares globals and initialization order. Keep the stylesheet order. The router illustration URL has been rebased relative to its stylesheet. No build step is required. Deploy as before through Wrangler.

Validation performed: exact reconstruction of the original HTML/style/script contents; syntax parsing of all 18 scripts and service worker; unchanged page markup and RPC sequence; checked referenced asset paths. Live browser and authenticated operation tests still required. No database data or backend settings changed.
