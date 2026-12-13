# 7DAYZ™ — The Pearl Is Calling

A premium, responsive pirate-cinematic website for the 7DAYZ Solana community project.

## Project overview
7DAYZ is presented as a Solana community token with a planned Tuesday and Saturday treasure-draw concept. This repository contains the public brand, project-information and community website. It is a static frontend and does not itself launch a token, execute a draw, hold treasury funds or operate a staking contract.

## Design direction
- Bespoke dark maritime editorial experience.
- Deep ink, charcoal and sea-glass surfaces with antique gold and warm parchment typography.
- Cinzel display typography paired with Manrope / DM Sans body text.
- Custom crest, nautical dividers, ship illustration, coin seal and editorial layout.
- Responsive desktop, tablet and mobile layouts.
- Reduced-motion support.

## Website sections
- Cinematic hero and brand introduction.
- Launch date countdown (date-only; exact launch time remains TBA).
- Project story and community charter.
- How to join / $10 minimum holding plan.
- Tuesday and Saturday draw schedule.
- Token and treasury information ledger.
- Treasury policy disclosure.
- Stake & Earn coming-soon section.
- Roadmap.
- Phantom public-wallet connection.
- FAQ, community links and risk disclosures.

## Technology
HTML5, CSS3 and vanilla JavaScript. No build step or package installation is required. Phantom provider detection connects a public wallet address only. Token mint, Raydium market and treasury links are config-driven.

## Configuration
Edit config.js only when official project information is confirmed:
- launchDate: confirmed launch date in YYYY-MM-DD format.
- launchDateLabel: human-readable launch date.
- launchTimeLabel: confirmed time and timezone, if announced.
- telegramUrl: official announcement channel.
- raydiumUrl: verified Raydium market / pool URL.
- tokenMint: verified Solana token mint address.
- treasuryAddress: public development treasury wallet.
- drawTimezone: official draw timezone.

Pending values are intentionally left blank. Do not invent supply, allocations, market cap, APY, treasury balances, winners, audits, draw results or transaction proofs.

## Local preview
Open index.html directly or run python -m http.server 8080 from the repository root.

## Render deployment
The existing Render Static Site is connected to this repository's main branch with automatic deploys enabled. A push to main triggers a deployment. The build command is a no-op and the publish directory is the repository root.

## Custom domain / StaticHost
Download the repository ZIP, extract it, and upload the contents of the repository root to the host's public web root. Confirm index.html is directly inside that directory and enable HTTPS. No custom domain is hardcoded. Add a canonical URL and sitemap only after the final domain is known.

## Security and product boundaries
- Wallet connection reads the connected public address only; it does not request transaction signatures, approvals or transfers.
- Never request or store a visitor's seed phrase or private key.
- Draw automation, random selection, eligibility snapshots, treasury payouts and staking contracts are not implemented by this static website.
- Publish complete official rules, public wallet addresses and verifiable transaction records before presenting these functions as live.
- Draw participation may be restricted by local law; obtain appropriate legal review before operating prize draws.
- Digital assets are volatile; users may lose the full value of their purchase. Nothing on the site is investment advice or a promise of returns.
