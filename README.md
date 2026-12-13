# 7DAYZ™ — Hold · Win · Repeat

A bespoke, responsive pirate-themed community website for the 7DAYZ Solana project. The visual system follows the supplied 7DAYZ reference: a cinematic Black Pearl hero, metallic-gold wordmark, antique treasure framing, purple Stake & Earn panel, and a compact two-column treasure dashboard.

## What the website is

This repository contains the public-facing static frontend for 7DAYZ. It communicates the project's community concept, planned Tuesday/Saturday treasure draws, launch information, tokenomics publication status, treasury transparency requirements, roadmap, future staking status, Phantom public-wallet connection, official Telegram community and risk disclosures.

The site is **not** a token-launcher, draw engine, staking contract, treasury custodian or prize-payment backend.

## Design and page structure

The desktop experience uses a split composition:
- Left cinematic hero panel with Black Pearl artwork, 7DAYZ wordmark, HOLD · WIN · REPEAT banner, participation highlights, Raydium CTA, launch countdown and a responsive phone preview.
- Right bento dashboard containing About, How to Join, Tuesday/Saturday Treasure Draws, Stake & Earn, Tokenomics, Roadmap, Treasury & Transparency, Community and footer navigation.
- An FAQ and risk-disclosure area follows the dashboard.

At tablet and mobile breakpoints, the layout becomes a single scrolling page with a compact navigation drawer and stacked content cards.

## Main features

- Domain-neutral static site. No custom production domain is hardcoded.
- Cinematic generated galleon hero artwork and reference-derived supporting illustrations.
- Responsive desktop, tablet and mobile layouts.
- Live date countdown based on the configured launch date; launch time remains explicitly TBA.
- Interactive Tuesday/Saturday draw selector.
- Upcoming draw-date labels.
- Phantom public-address connection/disconnection; no signatures or transactions requested.
- Raydium CTA activation only after a verified market URL is configured.
- Treasury Explorer CTA activation only after a public treasury address is configured.
- Stake & Earn clearly marked Coming Soon.
- Tokenomics values remain pending until official values are confirmed.
- Reduced-motion support, keyboard-accessible controls and semantic page structure.
- Official Telegram link: https://t.me/SevenDaysOfficialAnnouncements

## Project structure

```text
.
├── index.html
├── styles.css
├── app.js
├── config.js
├── 404.html
├── render.yaml
├── _headers
├── _redirects
├── robots.txt
├── README.md
├── DEPLOYMENT.md
├── LAUNCH-CHECKLIST.md
├── design-qa.md
└── assets/
    └── favicon.svg
```

## Technology

- HTML5
- CSS3
- Vanilla JavaScript
- Lucide icon library (loaded from its public CDN)
- Google Fonts (Cinzel, DM Sans and Pirata One)
- WebP artwork for efficient image delivery

No build step or package manager is required. This is a static website.

## Local development

From the repository root:

```bash
python3 -m http.server 8080
```

Open `http://localhost:8080`.

For a production-style static preview, serve the repository root with any static HTTP server. Keep relative paths intact.

## Configuration

All launch and on-chain links are centralized in `config.js`.

```js
window.SEVENDAYZ_CONFIG = {
  projectName: "7DAYZ",
  symbol: "7DAYZ",
  launchDate: "2026-12-18",
  launchDateLabel: "Friday, 18 December 2026",
  launchTimeLabel: "To be announced",
  telegramUrl: "https://t.me/SevenDaysOfficialAnnouncements",
  raydiumUrl: "",
  tokenMint: "",
  treasuryAddress: "",
  drawTimezone: "To be announced"
};
```

Only fill in `raydiumUrl`, `tokenMint` and `treasuryAddress` after the project owner supplies and verifies the official values. The Raydium and Treasury CTAs remain safe pending states when their values are blank.

The launch date in the current config is the planned date recorded in the existing project configuration. Confirm the date and timezone with the project owner before treating it as final. The exact launch time is not configured.

## Phantom wallet

The wallet control detects Phantom and requests a public-address connection only. It does not:
- Request or store seed phrases or private keys.
- Request transaction signatures.
- Request token approvals.
- Transfer SOL or tokens.
- Perform draw eligibility checks.

Wallet connection is not a transaction authorization.

## Draws and rewards

The interface presents Tuesday and Saturday as the planned draw days. It does not execute draws or select winners.

Before representing the draws as live, the project must publish:
- Complete draw terms and eligibility rules.
- Valuation method for the stated $10 minimum.
- Eligibility snapshot timing and timezone.
- Wallet exclusions and dispute process.
- Verifiable random-selection method.
- Public development treasury address.
- Prize funding and payout procedure.
- Transaction proofs for every payout.

Holding 7DAYZ does not guarantee a prize, profit or token value.

## Tokenomics and treasury

Token supply, allocations, treasury balances, market/pool details and transaction records remain unconfirmed in the current project configuration. The UI intentionally displays pending states rather than fabricated figures.

When verified public data is available, update `config.js` and implement a real read-only on-chain data source if live balances and transaction history are required. Do not hardcode a balance as if it were live.

## Stake & Earn

Stake & Earn is a visual Coming Soon section only. No staking transaction, reward rate, APY, lock period, withdrawal or staking contract is implemented. Do not enable a staking action until contract addresses, reward mechanics, withdrawal rules and independent security review are available.

## Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for Render and StaticHost instructions.

The existing Render Static Site is connected to `KCE7072/7dayz`, branch `main`, with automatic deployment on commits. The static publish directory is the repository root.

## Security and risk disclosure

- Never ask visitors for a recovery phrase or private key.
- Never imply a wallet connection is a transaction approval.
- Never invent a contract address, Raydium pool, supply, allocation, APY, treasury balance, audit, draw result or winner.
- Only activate external market and explorer buttons using owner-confirmed public addresses.
- Prize draws may be regulated or restricted depending on jurisdiction; obtain appropriate legal review before operating them.
- Digital assets are volatile and users may lose the full value of their purchase. Nothing on this site is investment advice or a guarantee of returns.

## Quality assurance

See [design-qa.md](./design-qa.md) for the design target, viewport checks, interaction checks and current verification status. Do not describe the website as browser-verified unless the rendered production page has actually been inspected at desktop and mobile sizes.

## Artwork credits

The hero galleon photograph is by Brendon Becker on Pexels (photo 6074859), available under the Pexels free-use license: https://www.pexels.com/photo/a-pirate-ship-on-the-sea-6074859/. Supporting pirate captain, treasure chest, antique map and community ship imagery use Pexels photos listed below; the token medallion is a custom CSS/ Lucide composition.

- Captain portrait: Apex, Pexels photo 32449809 — https://www.pexels.com/photo/man-wearing-a-pirate-costume-14872121/
- Treasure chest: Hossam Rabea, Pexels photo 35271652 — https://www.pexels.com/photo/golden-treasure-chest-with-sand-timer-35271652/
- Antique map: Ylanite Koppens, Pexels photo 14436278 — https://www.pexels.com/photo/compass-and-map-on-a-desk-14436278/
- Community ship: Pixabay, Pexels photo 37730 — https://www.pexels.com/photo/a-pirate-ship-sailing-on-sea-during-golden-hour-37730/
