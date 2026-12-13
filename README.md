# 7DAYZ — Hold. Win. Repeat.

Premium, responsive pirate-themed website for the 7DAYZ Solana community token.

## Live deployment

- **Website:** https://sevendayz.onrender.com
- **GitHub:** https://github.com/KCE7072/7dayz
- **Render dashboard:** https://dashboard.render.com/static/srv-dcfbttdg1s2s73a48tq0
- **Production branch:** main
- **Hosting type:** Render Static Site
- **Build command:** echo "7DAYZ static site ready"
- **Publish directory:** repository root (.)

Render's first deployment has completed with status **live**. Auto-deploy is enabled for commits to main.

## Website features

- Premium Black Pearl / pirate visual direction with a custom SVG galleon scene
- Responsive desktop and mobile layout
- Launch-day countdown for the currently stated Friday, 18 December 2026 date
- Tuesday and Saturday draw schedule cards with dates calculated in the visitor's local timezone; draw time remains TBA
- How to Join / $10 minimum holding plan
- Dev Treasury policy explanation
- Stake & Earn coming-soon section
- Tokenomics ledger with unconfirmed figures intentionally marked pending
- Transparency status for token mint, pool, treasury and draw proof
- Roadmap, FAQ, risk disclosure and official Telegram calls to action
- Phantom wallet public-address connection (no signing, approvals or transfers)
- SEO metadata, favicon, robots.txt, sitemap.xml, 404 page and static-host headers / redirects

## Project files

- index.html — page structure and content
- styles.css — responsive design system
- app.js — countdown, draw dates, navigation and Phantom public-address connection
- config.js — project launch / token configuration
- assets/black-pearl.svg — custom vector galleon scene
- assets/favicon.svg — site icon
- render.yaml — Render Static Site blueprint
- _headers and _redirects — compatible static-host configuration
- DEPLOYMENT.md — Render and StaticHost instructions
- LAUNCH-CHECKLIST.md — remaining operational launch requirements

## StaticHost portal

Download the source archive:
https://github.com/KCE7072/7dayz/archive/refs/heads/main.zip

Upload the archive or extract it and upload the contents of the 7dayz-main directory, ensuring index.html is at the web root. This is a plain static site; no build command is required. See DEPLOYMENT.md for the detailed steps.

## Configuration still required before token promotion

Update config.js only after official values are confirmed:
- raydiumUrl — official Raydium market / pool URL
- tokenMint — official Solana mint address
- treasuryAddress — public Dev Treasury address
- launchDate, launchDateLabel and launchTimeLabel — confirmed launch schedule
- drawTimezone — official draw timezone

The official Telegram announcements channel is https://t.me/SevenDaysOfficialAnnouncements.

## Important product boundaries

This repository contains the public marketing frontend. It does not launch a token, create a Raydium pool, execute automated draws, calculate USD holding eligibility, transfer SOL prizes or operate staking contracts. Those systems require separately built and reviewed on-chain / backend components, complete published rules and appropriate legal review.

The current site intentionally marks unprovided information as pending. It does not invent token supply, allocations, APY, winners, treasury balances, draw proofs or transaction links.

## Local preview

Open index.html in a browser or serve the repository root with any static server, for example:
python -m http.server 8080

Then open http://localhost:8080.
