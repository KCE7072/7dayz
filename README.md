# 7DayZ™

A cinematic Solana community site built around a supplied pirate-themed visual reference. The full-width Signal Fire hero leads into the existing editorial grid, which stacks into one column on phones. Text, controls and links are real HTML; the illustrations are individual optimized WebP files, not a screenshot of the website.

## Run locally

The website is plain HTML, CSS and JavaScript. It has no runtime package install or build step. Run `python3 -m http.server 4173` from the repository root and open http://localhost:4173. Run `node --check app.js && node --check config.js` for syntax validation.

For repeatable browser QA, install Playwright (`npm install --no-save playwright`) and Chromium (`npx playwright install chromium`), then run `node tests/site-qa.cjs`. Use `SITE_URL` for a deployed target, `CHROMIUM_PATH` for a specific browser, and `QA_SCREENSHOTS` for optional screenshot output. The test uses a simulated public-address-only Phantom provider; a real wallet is not required by the test.

## Files and features

- `index.html`: navigation, the Signal Fire hero and quick links, draw selector, roadmap, community, treasury, and FAQ.
- `styles.css`: editorial grid, metallic gold and violet palette, artwork, and reduced-motion support.
- `signal-fire.css`: front-page triptych, responsive typography, navigation, and quick links.
- `app.js`: navigation and drawer, draw status, wallet state and safe link handling.
- `config.js`: non-secret public settings. Internal paths are relative; there is no permanent production domain.
- `assets/`: the owner-supplied Black Pearl hero image, captain, treasure chests, supplied 7DayZ token artwork, roadmap and community art, SVG favicon and locally bundled Lucide icons (license alongside). Cinzel, DM Sans and Pirata One are bundled locally with their SIL Open Font Licenses.
- `render.yaml` and [DEPLOYMENT.md](DEPLOYMENT.md): existing Render and static ZIP paths.
- [design-qa.md](design-qa.md): verification and limitations.

## Project inputs and live readiness

The homepage links directly to the official Telegram channel and has no launch countdown or announcement box. Tuesday and Saturday are planned slots, with one winner paid in SOL per draw under the planned format. The site does not conduct or verify draws. Staking rewards are on the roadmap, not live. No participation requirements, winners, treasury transactions, staking returns, token supply or allocations are asserted by the app without verification.

Leave `raydiumUrl`, `tokenMint` and `treasuryAddress` blank until verified. Raydium links require a Raydium HTTPS URL. The treasury view links to the configured address on Solscan; it does not fetch or infer balances, transactions or payout history. The Telegram link is the official channel supplied by the owner. Other socials remain unavailable until official URLs exist.

Phantom connects only to display the public address and can disconnect. The site neither requests signatures, transactions or seed phrases, nor runs staking or prize distribution. Do not put secrets in config files. Running a production draw or staking program requires separate documented rules, supported infrastructure and approvals. See [LAUNCH-CHECKLIST.md](LAUNCH-CHECKLIST.md).

## Treasure Draw

The homepage links to the public [Treasure Draw page](raffle/). It looks up published winners by token CA and never draws or pays out. The password-protected [crew dashboard](admin/) accepts a screenshot of the full token CA; its Node API uses a verified eligibility source and Postgres ledger to lock the roster, then the crew picks once and publishes after review. See [RAFFLE.md](RAFFLE.md) for setup and launch requirements.
