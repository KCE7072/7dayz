# 7DAYZ deployment guide

## Live Render site

- Website: https://sevendayz.onrender.com
- Render service: 7dayz
- Render dashboard: https://dashboard.render.com/static/srv-dcfbttdg1s2s73a48tq0
- GitHub source: https://github.com/KCE7072/7dayz
- Branch: main
- Build command: echo "7DAYZ static site ready"
- Publish directory: repository root (.)

The Render static-site deployment is configured for automatic deployment from the main branch. New commits to main will trigger a new deployment.

## StaticHost portal upload

1. Download the source archive from https://github.com/KCE7072/7dayz/archive/refs/heads/main.zip.
2. Upload the ZIP in the StaticHost portal if it accepts ZIP uploads. If it asks for files instead, extract the archive and upload the contents of the 7dayz-main folder.
3. Set the document root / publish directory to the folder containing index.html. The index.html file must be at the website root, not inside an extra nested folder.
4. No build command is required; this is a plain HTML, CSS and JavaScript site.
5. Set the site root to the portal's public folder if the portal requires one.
6. Enable HTTPS / SSL in the hosting portal after the domain is connected.

## Established domain

The exact domain name and DNS provider have not yet been supplied, so no DNS records or custom-domain mapping have been changed. In the StaticHost portal, add the established domain and follow the exact A / CNAME / nameserver values shown there. Do not copy DNS values from another host. Keep the Render URL available as the staging / backup site.

## Render custom domain

Render supports custom domains for static sites. Add the domain in the 7dayz service's Settings page, then copy the DNS records Render displays into the domain registrar's DNS panel and verify the domain in Render. Render manages TLS certificates after verification. Reference: https://render.com/docs/custom-domains.

## Updating project configuration

Edit config.js and commit to main:
- raydiumUrl: official Raydium pool / market URL after launch
- tokenMint: official Solana token mint address
- treasuryAddress: public development treasury wallet
- launchDate / launchDateLabel / launchTimeLabel: confirmed launch schedule
- drawTimezone: published draw timezone

Do not add a token mint or Raydium URL until it has been verified from the official project wallet / market.

## Static site limitations

This deployment is the public marketing frontend. A static site cannot safely run an automated draw, hold treasury keys, execute prize payouts, enforce token eligibility or operate a staking contract. Those need separately built and security-reviewed backend / on-chain components.
