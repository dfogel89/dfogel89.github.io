# Sources, and how far each was checked

The references in this skill are a synthesis of published guidance. This file says where each part comes from and how well it was verified when the skill was written (2026-12-22), so nobody mistakes a remembered convention for a checked fact.

- **Loaded**: the source text was fetched and read during the build (sometimes from the publisher's own source repository when the website was not reachable).
- **Search**: the URL and the fact appeared in search results; the page itself was not opened.
- **Memory**: standard knowledge, not confirmed against the source during the build.

## Measured standards

| Topic | Source | Checked |
|---|---|---|
| Text contrast 4.5:1 / 3:1; large text = 18pt or 14pt bold | WCAG 2.2 SC 1.4.3 https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html | Loaded (W3C's wcag repository) |
| Non-text contrast 3:1 | WCAG 2.2 SC 1.4.11 https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html | Loaded |
| Target size 24 x 24 (AA), 44 x 44 (AAA) | WCAG 2.2 SC 2.5.8, 2.5.5 https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html | Loaded |
| 44 x 44pt hit region; 17pt default and 11pt minimum text on iOS; 4.5:1, aim for 7:1 on custom colours | Apple Human Interface Guidelines https://developer.apple.com/design/human-interface-guidelines/accessibility , /buttons , /typography , /dark-mode , /color | Loaded |
| Motion durations (50 to 1000ms tokens) and easing curves; type scale sizes | Material Design 3 https://m3.material.io/styles/motion/easing-and-duration/tokens-specs ; values read from https://github.com/material-components/material-web | Loaded (token files) |
| 48dp targets, 8dp spacing | Material guidance https://support.google.com/accessibility/android/answer/7101858 | Search |
| APCA constants and Lc thresholds | https://github.com/Myndex/apca-w3 and https://github.com/Myndex/SAPC-APCA (APCAeasyIntro.md) | Loaded. Not a W3C standard; used here as a second opinion |
| OKLab / OKLCH matrices | Björn Ottosson https://bottosson.github.io/posts/oklab/ | Loaded |
| Why OKLCH over HSL | Evil Martians https://evilmartians.com/chronicles/oklch-in-css-why-quit-rgb-hsl | Search |
| Colour-blindness simulation matrices | Machado, Oliveira and Fernandes 2009, DOI 10.1109/TVCG.2009.113; values from https://github.com/DaltonLens/DaltonLens-Python | Loaded |
| Prevalence of red-green deficiency (about 8% of men, about 0.4 to 0.5% of women, European-ancestry populations) | Birch 2012 https://pubmed.ncbi.nlm.nih.gov/22472762/ ; https://www.nei.nih.gov/eye-health-information/eye-conditions-and-diseases/color-blindness | Search |
| Animation 100 to 500ms, 400ms "very slow" | Nielsen Norman Group https://www.nngroup.com/articles/animation-duration/ | Search |
| Line length 45 to 90 characters; line spacing 120 to 145% | Butterick, Practical Typography https://practicaltypography.com/line-length.html , /line-spacing.html | Search |
| React Native shadows, native driver limits; Expo fonts and haptics | https://reactnative.dev/docs/view-style-props , /shadow-props , /animations ; https://docs.expo.dev/develop/user-interface/fonts/ , /versions/latest/sdk/haptics/ | Loaded (docs source repositories) |

## Conventions and heuristics

| Topic | Source | Checked |
|---|---|---|
| Ten usability heuristics | Nielsen https://www.nngroup.com/articles/ten-usability-heuristics/ | Search |
| Visual design principles; proximity; common region | https://www.nngroup.com/articles/principles-visual-design/ , /gestalt-proximity/ , /common-region/ | Search |
| Aesthetic-usability effect | https://www.nngroup.com/articles/aesthetic-usability-effect/ ; https://lawsofux.com/aesthetic-usability-effect/ | Memory (URLs follow the sites' usual pattern) |
| Fitts, Hick, Jakob, Von Restorff, Doherty | https://lawsofux.com/ | Search (index); individual page URLs from memory |
| Hierarchy by weight and colour, fewer borders, spacing and shade systems, "de-emphasise the rest" | Wathan and Schoger, Refactoring UI https://refactoringui.com/ and "7 Practical Tips for Cheating at Design" https://medium.com/refactoring-ui/7-practical-tips-for-cheating-at-design-40c736799886 | Search for existence; the specific rules as worded here are from memory of the book |
| Modular type scales | Tim Brown, "More Meaningful Typography" https://alistapart.com/article/more-meaningful-typography/ | Search |
| Game feel, layered feedback | Jonasson and Purho, "Juice it or lose it" https://www.youtube.com/watch?v=Fy0aCDmgnxg ; Nijman, "The art of screenshake" https://www.youtube.com/watch?v=AJdEqssNZ-U ; Swink, "Game Feel" | Search |
| "60-30-10" | Interior-design rule of thumb. Not found in any platform guideline | Checked and not found |

## The reference app

The description of the chess.com app in `game-screens.md` is from general knowledge. Its site could not be reached from the build environment. Approximate colour values (`#312e2b`, `#262421`, `#81b64c`, board `#eeeed2` / `#769656`) and the "Chess Sans" typeface name were corroborated only by unofficial third-party pages found in search, and no official statement of that company's design principles was found. **Confidence in the exact values is low; confidence in the structural description is moderate.** Screenshots from the owner would settle it.

## What is not sourced at all

The budgets in `principles.md` section 1 (5 to 7 font sizes, 2 to 3 radii and so on), the thresholds in the scripts (OKLab distance under 2.5 as "the same colour", under 10 as "hard to tell apart", 15% between type sizes) and the role mapping in `palette.js` are working rules of thumb chosen for this skill. They are consistent with common practice but are not taken from a standard. Adjust them as experience with these apps accumulates, and record why in `calibration-log.md`.
