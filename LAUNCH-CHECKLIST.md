# 7DAYZ launch readiness checklist

The public website is deployed, but the token and draw infrastructure must be confirmed before any visitor is told that trading, eligibility, prizes or staking are live.

## Website / hosting
- [x] Public GitHub repository created: KCE7072/7dayz
- [x] Premium responsive pirate-themed website committed to main
- [x] Render Static Site created
- [x] Render first deployment reports live
- [x] Official Telegram announcements link integrated
- [x] StaticHost deployment guide included
- [ ] Confirm established custom domain and DNS provider
- [ ] Add the established custom domain to the chosen host and verify HTTPS

## Token launch details
- [ ] Confirm final token name and ticker
- [ ] Confirm token supply and decimals
- [ ] Confirm official token mint address
- [ ] Confirm official Raydium market / pool URL
- [ ] Confirm launch time and timezone
- [ ] Publish token allocation / liquidity / treasury disclosures
- [ ] Verify the mint and market independently before adding them to config.js

## Treasure draw operations
- [ ] Publish complete official draw rules
- [ ] Define the $10 minimum holding calculation and price source
- [ ] Define eligibility snapshot time, timezone and cutoff
- [ ] Define wallet exclusions, bots / team wallet handling and dispute process
- [ ] Implement and review a verifiable random selection process
- [ ] Publish the development treasury address
- [ ] Define prize amounts / funding policy and payout schedule
- [ ] Publish each draw record and payout transaction
- [ ] Obtain legal review for chance-based prize draws in relevant jurisdictions

## Staking
- [ ] Specify staking contract and audit / review
- [ ] Define lock periods, reward source, rates and withdrawal rules
- [ ] Publish risks and eligibility
- [ ] Deploy and test contracts before enabling the staking portal

## Security / launch communications
- [ ] Never ask users for seed phrases or private keys
- [ ] Wallet connection on the current site is public-address only and does not sign
- [ ] Do not announce guaranteed returns, guaranteed wins or guaranteed token value
- [ ] Announce only verified token and pool links through official channels
- [ ] Test mobile, desktop, all links and wallet connection after final configuration

## Current site behaviour

The current website deliberately displays pending states for the mint, Raydium pool, treasury, draw history, draw proof and staking. This is intentional: no contract address, allocation, APY, winner or payout data was provided, so none has been fabricated.
