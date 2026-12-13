# 7DAYZ™ Deployment Guide

## Existing Render service

The current project is configured as a Render Static Site.

- Service: `7dayz`
- Repository: `KCE7072/7dayz`
- Branch: `main`
- Publish directory: repository root (`.`)
- Build command: `echo "7DAYZ static site ready"`
- Auto-deploy: enabled on commits

A commit to `main` should trigger a Render deployment automatically.

### Verify a deployment

1. Open the Render dashboard and select the existing `7dayz` Static Site.
2. Wait for the latest deployment to show `Live`.
3. Open the Render URL shown by the service.
4. Confirm the hero artwork, cards, footer and icons load.
5. Test the Raydium CTA pending state.
6. Test the mobile menu, draw selector and Phantom wallet control.
7. Confirm there are no horizontal scrollbars at mobile widths.

Do not create a replacement service unless the existing service is genuinely unusable and the owner authorizes it.

## StaticHost / existing main domain

This project is a static frontend and can be deployed to a standard static hosting portal.

1. Download the repository ZIP or the supplied StaticHost ZIP.
2. Extract the archive.
3. Upload the **contents** of the project root to the portal's web root (commonly `public_html`, `htdocs` or `www`).
4. Confirm `index.html` is directly inside that web root.
5. Confirm the `assets` directory is beside `index.html`.
6. Enable HTTPS/SSL in the hosting portal.
7. Add the owner's existing domain using the DNS records supplied by the hosting provider.
8. Open the final domain and check all assets and links.

The project intentionally uses relative asset paths and does not hardcode a canonical domain. Add a canonical URL, sitemap domain or Open Graph URL only after the owner confirms the final domain.

## Configuration before launch

Edit `config.js` only after the project owner confirms the details:

- `launchDate`: confirmed date in `YYYY-MM-DD` format.
- `launchDateLabel`: confirmed date label.
- `launchTimeLabel`: confirmed time and timezone, if announced.
- `raydiumUrl`: official Raydium market/pool URL.
- `tokenMint`: verified Solana token mint.
- `treasuryAddress`: public development treasury wallet.
- `drawTimezone`: official timezone for the draw schedule.

Never fill blank fields with guessed addresses or sample values.

## Static hosting limitations

Render Static Site and typical StaticHost portals serve the frontend only. The frontend does not:
- Launch or create the token.
- Create or manage the Raydium pool.
- Compute holder eligibility.
- Take eligibility snapshots.
- Run a verifiable random draw.
- Transfer SOL prizes.
- Operate staking contracts.
- Provide a live treasury indexer by itself.

Those capabilities require separate, audited or appropriately reviewed on-chain and/or backend services. Until they exist, the website intentionally displays clear pending or coming-soon states.
