# 7DAYZ Design QA

## Source visual
- User-supplied 1536 × 1024 7DAYZ composite website reference.
- Source file in the build conversation: `321571.png`.

## Implemented composition
- Desktop: split-screen hero (left) plus two-column bento dashboard (right).
- Hero: cinematic pirate galleon background, gold crown wordmark, HOLD · WIN · REPEAT, feature trio, launch and join actions, countdown plaque and nested phone preview.
- Dashboard: About/captain portrait, three-step join card, Tuesday/Saturday draw card, purple Stake & Earn chest, tokenomics medallion, roadmap map, treasury chest, community ship, footer and FAQ/risk section.
- Mobile: single-column stacked experience, mobile navigation drawer, responsive phone/hero composition and full-width cards.

## Asset treatment
- Main ship artwork: Brendon Becker's Pexels pirate-ship photograph, darkened and cropped to the hero's portrait panel.
- Supporting captain, chest, medallion, map and ship imagery: cropped and optimized from the supplied reference image so the same visual language is preserved.
- Editable text, buttons, navigation and data remain HTML rather than being flattened into a screenshot.

## Functional checks implemented in code
- Mobile navigation open/close.
- Tuesday/Saturday selection updates the draw information.
- Countdown updates from the date in `config.js`; exact time remains TBA.
- Raydium CTA only opens a URL when configured.
- Treasury Explorer CTA only opens a public address when configured.
- Phantom connects/disconnects a public address only; no signature or transaction request.
- FAQ uses native accessible disclosure elements.
- Reduced-motion preference is respected.

## Current verification status

final result: blocked

Reason: this document records implementation and code-level review. A rendered browser screenshot and end-to-end desktop/mobile browser interaction test have not yet been completed in this environment. Do not represent visual QA as passed until a browser capture of the rendered site has been compared with the source image and the primary interactions have been exercised.

## Remaining visual QA checks
- Compare at 1536 × 1024 against the source image.
- Compare at 390 × 844 and 360 × 800.
- Verify no horizontal overflow at 360, 375, 390, 414 and 430 CSS pixels.
- Verify the desktop split ratio and phone overlay do not obscure the countdown or content.
- Verify icon CDN loads in production and no missing icon placeholders remain.
- Check the full right-hand dashboard scroll and the FAQ section.
