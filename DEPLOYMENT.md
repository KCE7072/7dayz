# Deploy 7DAYZ

## Render (existing service)

The 7dayz static service is connected to `KCE7072/7dayz`, branch `main`; publish path is `.`, and commits trigger auto-deploy. There is no application build or server runtime. Do not create a replacement service. Verify the live service has the intended commit after each push, then check homepage, art, links and mobile navigation.

## StaticHost

Upload the contents of the release ZIP so `index.html` is at the web root, alongside `styles.css`, `config.js`, `app.js` and `assets/`. Preserve the asset hierarchy. The ZIP includes a 404 page, redirects and headers for hosts that recognize those files. This is a single page with fragment links, so client routing rewrites are not required. Serve HTTPS for wallet providers and metadata. No backend is required for this frontend. Anything involving live draw history, transaction data or staking is not part of the static build.

Use `config.example.js` for available settings; the live runtime loads only `config.js`. Never upload credentials. Leave the mint, Raydium market and treasury address blank until confirmed. The homepage points to the official Telegram for launch news. The Open Graph image is a relative bundled asset so the site does not lock in a domain. If a future social crawler requires an absolute image URL, set it at deployment using the owner's configured origin; never hardcode the temporary Render URL in shared source.
