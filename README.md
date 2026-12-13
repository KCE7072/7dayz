# 7DAYZ — Hold. Win. Repeat.

A responsive, premium pirate-themed landing website for the 7DAYZ Solana community token. It uses a dark-ocean / antique-gold visual system with a custom vector galleon illustration, responsive navigation, launch-day countdown, Tuesday/Saturday draw information, wallet connection, transparency placeholders, roadmap, FAQ, and official Telegram links.

## Project files

- index.html — complete landing page and content structure
- styles.css — responsive design system and components
- app.js — countdown, draw dates, mobile navigation, Phantom connection and UI interactions
- config.js — official project settings that can be updated after token launch
- assets/black-pearl.svg — custom vector pirate galleon scene
- assets/favicon.svg — site icon
- render.yaml — Render static-site blueprint
- _headers — security and cache header configuration for compatible static hosts
- _redirects — root-page fallback for compatible static hosts
- 404.html — branded not-found page
- robots.txt and sitemap.xml — search engine discovery

## Local preview

Open index.html directly, or serve this directory with a local static server. Example: python -m http.server 8080, then visit http://localhost:8080.

## Render deployment

This is a static website. Connect the KCE7072/7dayz GitHub repository to Render and create a Static Site from the main branch. Build command: echo 7DAYZ static site ready. Publish directory: . (repository root). Automatic deploys are enabled in render.yaml.

## StaticHost deployment

Upload the contents of the supplied static-host package with index.html at the website root. If the portal accepts ZIP uploads, upload the ZIP as-is. If it asks for a publish/output directory, use the root directory (.). Configure the established domain's DNS to the target provided by the hosting portal and enable HTTPS.

## Configuration before public token promotion

Edit config.js when the following values are confirmed:
- launchDate — planned launch date currently set to 2026-12-18
- launchDateLabel and launchTimeLabel — exact launch announcement
- raydiumUrl — official Raydium market/pool link
- tokenMint — official Solana token mint address
- treasuryAddress — official development treasury wallet
- drawTimezone — timezone used for official draw cutoffs

The official Telegram announcements group is configured as https://t.me/SevenDaysOfficialAnnouncements.

## Wallet behaviour and security

The Connect Wallet buttons use Phantom's injected provider for a public-address connection only. This page does not request signatures, token approvals, swaps, transfers, seed phrases or private keys. Wallet holdings are not verified because the official token mint address and a price source have not been provided. Do not describe the wallet connection as draw eligibility verification.

## Features that are not live yet

The draw system, winner selection, treasury payouts, token eligibility checks, staking contracts and Raydium market are not implemented by this static website. The page intentionally labels missing information as pending and does not invent supply figures, allocations, APY, winners, contract addresses or prize history. These features require separately configured and reviewed systems plus published rules before they can be advertised as operational.

## Important

This is a promotional/information frontend, not a token launch transaction, lottery engine, custody system or financial product. Crypto-assets are risky and draw participation may be restricted by local law. Obtain appropriate legal and security review before operating prize draws or staking.
