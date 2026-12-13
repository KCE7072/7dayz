# 7DAYZ deployment guide

## Render
The existing Render Static Site is connected to KCE7072/7dayz, branch main, with automatic deploys enabled.
- Service name: 7dayz
- Build command: echo "7DAYZ static site ready"
- Publish directory: repository root
- Runtime: static
No build tools or package installation are required. A commit to main automatically triggers a deployment. Check the Render dashboard for the current service URL and deployment status.

## StaticHost / established domain
This is a plain static website. It does not require Node.js, PHP, a database or a build step.
1. Download the repository ZIP archive.
2. Extract it on your computer.
3. Upload the contents of the extracted project folder to the hosting portal's public web root (often public_html, htdocs or www).
4. Confirm index.html is directly inside the public web root, not buried in a nested folder.
5. Enable SSL / HTTPS in the hosting portal.
6. Add your established domain in the hosting portal and follow the DNS records shown by that provider.

The website does not hardcode a custom domain. Do not add a canonical URL or sitemap until the final domain is known.

## Project configuration
Edit config.js after official details are confirmed:
- raydiumUrl: official Raydium market / pool URL.
- tokenMint: verified Solana mint address.
- treasuryAddress: public development treasury wallet.
- launchDate / launchDateLabel: confirmed launch date.
- launchTimeLabel: confirmed time and timezone.
- drawTimezone: official draw timezone.

Do not publish guessed or placeholder contract addresses as real addresses.

## Static frontend limitations
The site provides public information and a Phantom public-address connection. It does not create a token, create a Raydium pool, calculate holding eligibility, take draw snapshots, select winners, transfer SOL prizes, hold private keys or operate staking contracts. These require separate, properly tested on-chain / backend systems and complete published rules. Pending states are intentional until official data and functionality are available.
