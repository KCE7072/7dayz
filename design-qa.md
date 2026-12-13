# Visual and functional QA

The supplied 1536 × 1024 composition was compared with a rendered Chromium desktop view and a 390px phone-width rendering. The existing 53/47 split, hero copy over the galleon, lower launch plaque, inset phone and right-side panel order are retained. On phones the inset mockup is removed and the live website becomes a readable stacked layout.

- Replaced mismatched stock art with seven independently served WebP plates in a consistent gold, indigo and violet palette.
- Removed an inaccurate local-midnight countdown; the plaque is an announcement until a verified offset-bearing time is configured.
- Removed external font/icon requests after a font fetch failed in QA. The production bundle serves fonts, icons and artwork locally.
- Repositioned staking highlights at the foot of the card to clear the descriptive copy. Verified public-address connect/disconnect and fallback states with a simulated Phantom provider, not an actual wallet.
- The browser suite covers 360, 375, 390, 414, 430, 1280, 1440, 1536 and 1920px: no page-level horizontal overflow, hero art and local icons, draw selection, FAQ, address-only wallet states, and pending launch/market behavior. It checks the mobile menu on phone widths and captures 390 and 1536px.
- Visual differences from the reference are intentional where it displayed unverified tokenomics, draw eligibility, live rewards, or a time-sensitive countdown. Screens do not claim those are live. Verified custody and prize operations are not included.
