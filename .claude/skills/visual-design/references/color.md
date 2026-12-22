# Colour

Colour is where an untrained eye is least reliable and where rules help most, because most of what makes a palette work is structure, not the choice of hue. Tags ([measured], [convention], [taste]) are defined in `principles.md`.

## 1. The model: lightness does the work, hue carries the mood

Three properties: **lightness** (how light), **chroma** (how vivid), **hue** (which colour). They do different jobs:

- **Lightness** separates things. Text from background, a button from a page, a piece from a square. Small shapes (text, icons, thin rings) are resolved almost entirely by lightness difference. [measured: this is what contrast ratios measure]
- **Chroma** draws attention. A vivid thing among dull things gets looked at.
- **Hue** carries meaning and identity: brand, player, good/bad.

Consequence: **two colours with different hues but the same lightness do not separate**, however different they feel. A teal mark on a cream square can be 1.5:1 and invisible. A mid-luminance amber button on a white card disappears in the squint test. Always check lightness, never trust hue.

Work in **OKLCH** (`palette.js`, `lib/color.js`). In HSL, "50% lightness" yellow is far lighter to the eye than "50% lightness" blue, so HSL ramps are uneven. OKLCH lightness is perceptual: equal numbers look equally light, which makes ramps and theme swaps predictable.

## 2. Structure of a palette

A UI palette is not five nice colours. It is **roles**, each filled from a ramp. [convention]

**Neutrals: most of the screen.** 8 to 11 steps from near-white to near-black. Around 90% of pixels in a good interface are neutral. Tint the neutrals very slightly toward the accent hue (chroma about 0.005 to 0.015 in OKLCH): pure grey beside a coloured accent looks dead, a faint tint makes the palette feel like one family. Warm tint feels friendly and paper-like; cool tint feels technical and crisp. [taste for which, convention for doing it]

**One accent.** A single brand hue with its own ramp. It is used for: the primary button, selected state, links, the "your turn" signal, focus. That is all. If the accent covers more than about 10% of a screen it is no longer an accent.

**Semantic colours.** Success (green), danger (red), warning (orange, not yellow: yellow has poor contrast on light backgrounds and reads as decoration). These are separate tokens from the accent and from any player-identity colours, even if two happen to share a hex today. When a role and an identity share a token, one of them will eventually need to change and drag the other with it.

**Identity colours** (player 1 / player 2, teams, categories). Chosen as a set, checked for mutual distinguishability including under colour-blindness (`contrast.js --distinct`), and kept away from the semantic hues so "red player" never reads as "error".

**The role table** (this is what `palette.js` emits):

| Role | Light theme | Dark theme |
|---|---|---|
| `bg` page | neutral 100 | neutral 950 |
| `surface` cards, panels | neutral 50 | neutral 900 |
| `surfaceRaised` sheets, dialogs | white | neutral 800 |
| `inset` wells, pressed, input fill | neutral 200 | darker than bg |
| `border` hairlines | neutral 300 | neutral 700 |
| `borderStrong` input edges | neutral 500 | neutral 500 |
| `text` | neutral 900 | neutral 50 |
| `textSecondary` | neutral 700 | neutral 300 |
| `textTertiary` captions, placeholders | neutral 600 | neutral 400 |
| `accent` fills | accent 600 | accent 400 |
| `accentText` accent-coloured text | accent 700 | accent 300 |
| `accentSoft` tinted fills, selected rows | accent 100 | accent 900 |

Note `accent` and `accentText` are different steps. A colour light enough to be a vivid button fill is usually too light to be readable text on a light surface. One token doing both jobs is a classic failure: it passes in one role and fails in the other.

## 3. Proportion

A workable split is roughly **neutral background, neutral surfaces and text, small accent**: most of the area is the page, a smaller share is surfaces and text, and under a tenth is accent. This is often quoted as "60-30-10". That phrase is interior-design folklore, not a standard from any platform guideline, so use it as a sanity check and not a rule. [taste]

The practical test: **a theme's primary colour is what the eye lands on, not what every surface is painted.** If a "green theme" means green background, green cards and green buttons, nothing can be emphasised and the whole app reads as one flat wash. Neutral chrome, coloured subject.

**In a game, the play surface is the colourful thing.** Board, pieces, cards and tiles carry the saturation and the character; the chrome around them is neutral and recedes. This is the main structural lesson from polished board-game apps (see `game-screens.md`).

## 4. Contrast requirements [measured]

Always measured against the colour the element **actually sits on**, after compositing any transparency and any ancestor opacity. `shoot.js` does this from the rendered page; `contrast.js` does it for a pair.

| What | WCAG 2.2 ratio | Notes |
|---|---|---|
| Body text | 4.5:1 | SC 1.4.3 |
| Large text (24px+, or 18.66px+ bold) | 3:1 | "18pt or 14pt bold" |
| Icons, control edges, focus rings, meaningful graphics | 3:1 against neighbours | SC 1.4.11 |
| Disabled controls, pure decoration | exempt | but a disabled label should still be readable, about 3:1 |

Apple's guidance is the same 4.5:1 floor and suggests aiming for 7:1 on custom colours, especially small text.

**APCA** is a newer perceptual measure (reported as Lc) that the scripts print alongside. **It is advisory here: the verdict is WCAG.** It is not yet a standard, but it corrects two places where the WCAG ratio misleads: it is stricter about light text on dark backgrounds, and it accounts for size and weight. Use it as a second opinion: Lc 90 preferred and Lc 75 minimum for body text, Lc 60 for larger or bolder content text, Lc 45 for headlines and icons, Lc 30 the floor for placeholders and disabled text, and below Lc 15 treat a shape as invisible. When WCAG passes and APCA fails, look at the element at real size before deciding.

**Small text needs more contrast, not less.** The common mistake is making captions both small and pale.

**Opacity lies.** A `0.55` opacity container halves the contrast of everything inside it. Two states that differ only by opacity are, to many eyes, one state.

## 5. Dark themes [convention]

- **Not pure black, not pure white.** Background around OKLCH lightness 0.15 to 0.22; text around 0.93 to 0.97. Pure white on pure black glares and smears on OLED.
- **Elevation is lightness.** Shadows are invisible on dark, so a higher surface is a lighter surface. Each step must be big enough to see: at least about 3 to 4 points of OKLCH lightness (0.03 to 0.04). `token-audit.js` lists near-duplicate colours; in a dark theme those are usually surface steps too close to do their job.
- **Desaturate and lighten the accent.** A vivid accent that works on white vibrates on dark. Step down the ramp (accent 400 instead of 600) and put dark text on it.
- **Check both themes separately.** One accent token is routinely fine in one scheme and failing in the other.
- A warm dark grey (a hint of brown or olive) reads as more premium and less "terminal" than neutral or blue-black. [taste]

## 6. Choosing the accent hue [taste, with guidance]

There is no correct hue. There are associations and practical constraints:

| Hue | Reads as | Watch for |
|---|---|---|
| Green | go, success, calm, "board game" | collides with success; shift success toward teal or drop it |
| Blue | trust, neutral, tech; the safest choice | generic if unsaturated; fine with every semantic colour |
| Teal | fresh, modern | weak contrast at mid lightness |
| Violet / purple | playful, premium, "game" | none major; pairs well with warm neutrals |
| Rose / red | energy, competition | collides with danger; needs a clearly different danger red, or an icon |
| Orange | warmth, action | collides with warning; white text on orange rarely passes |
| Yellow / amber | attention | poor contrast on light themes; hard to make look expensive. The owner's playbook records a standing dislike of yellow and amber: do not propose it |

Method for proposing an accent:
1. Take the subject's natural colour if it has one (felt green, wood, slate, paper).
2. Generate the ramp: `node scripts/palette.js --hue <deg>` (or `--from <hex>`), which also checks every role pair.
3. Check identity colours against it: `node scripts/contrast.js --distinct ...`.
4. Present two or three options as rendered mockups of the real screen, not swatches. A swatch tells nobody anything. Mark the choice as taste and let the owner pick.

## 7. Colour meaning and colour-blindness [measured]

About 1 in 12 men and 1 in 200 women have a red-green colour-vision deficiency. So:

- **Never use colour alone** to carry a state. Pair it with an icon, a label, a shape, a position or a pattern.
- Red/green pairs are the worst case and the most tempting (win/lose, correct/wrong). Give them different lightness as well as different hue, and an icon.
- `contrast.js --distinct` reports the distance between every pair of a set under normal vision and three simulated deficiencies. **Under 10 fails**: the colours cannot carry meaning. **10 to 16 is weak**: acceptable only when something else also tells the two apart (a name, a position, a shape, an icon), which is a convention-level finding if nothing does. **16 and above is fine.** Also read the `dL` column, because a set that survives only on hue will not survive at small sizes.
- `shoot.js` writes a `.deutan.png` of every screen. Look at it: can you still tell whose turn it is, which answer was right, which squares are highlighted?

## 8. Common failures and the fix

| Symptom | Likely cause | Fix |
|---|---|---|
| "Feels flat / washed out" | Surfaces too close in lightness; no accent anywhere | Widen bg→surface step; give the primary action a real filled accent |
| "Too much of one colour" | Accent hue used for backgrounds and surfaces | Neutral chrome; accent only on actions and the subject |
| "Looks dull / dead" | Pure greys; no chroma anywhere | Tint the neutrals; let the play surface carry saturation |
| "Looks childish / garish" | Several saturated hues at full chroma | One accent; drop chroma on everything else |
| "Looks cheap" | Pure black text, pure white bg, default blue, hard 1px black borders | Near-black, off-white, a chosen accent, soft hairlines |
| "Hard to read" | Text on a tinted or mid-lightness fill | Measure; darken text or lighten the fill until 4.5:1 |
| "Button doesn't pop" | Same lightness as its surroundings | Change the button's lightness or the field behind it, not its hue |
| "Grey text on a coloured button looks muddy" | Grey on colour | Use the fill's own hue, lighter or darker, or white at reduced opacity |
