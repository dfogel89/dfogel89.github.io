# Game screens

Applying the principles to board, card, word and puzzle games on a phone. Tags as in `principles.md`.

**These are defaults for a screen nobody has decided yet.** Several of them have already been decided differently for the owner's games, for reasons found in play (where the two players sit, what the home screen holds, how cards are drawn). `calibration-log.md` lists those rulings, each with the game it was made for. A ruling made for one game is not a rule for the others: when it would decide a finding in a different game, name its source and ask. Check it before turning anything in this file into a finding: a layout that follows a recorded ruling is not a defect, however it compares with the defaults here.

## 1. The reference: a polished chess app

The owner named the chess.com app as the target feel: "simple, sleek, modern, uncomplicated, communicative, clear, maybe not quite minimalist, but not busy".

**Honesty about this section.** The description below is from general knowledge of that app, not from inspecting it during the writing of this skill (its site was not reachable from the build environment). The colour values were corroborated only by unofficial third-party write-ups, so treat every hex as approximate. The structural lessons do not depend on the exact values. If the owner supplies screenshots, replace this section with observations from them and record that in `calibration-log.md`.

What that kind of app does, and the transferable lesson in each:

| What it does | Lesson |
|---|---|
| Dark, warm-grey chrome (roughly `#312e2b` page, `#262421` darker panels, a slightly lighter raised surface). Not black, not blue-grey. | Neutral chrome with a hint of warmth. The chrome is deliberately dull so the board is not. |
| The board is the only large coloured thing (cream and green squares, about `#eeeed2` and `#769656`). | The play surface carries the colour and the identity. |
| One accent, a confident green (about `#81b64c`), used for the primary button and little else. | One accent, spent on the main action. |
| The primary button is big, full-width, heavily labelled, with a darker bottom edge so it looks like a key you can press. | Buttons have body. This is the "not minimalist" part. |
| Heavy, rounded, friendly sans-serif for headings and buttons; plain regular text for everything else. | Two weights, one family, and the heavy weight carries the personality. |
| Pieces are detailed, slightly dimensional and well lit, on flat squares. | Rich objects on a calm field. Detail goes on the things you play with. |
| Player strip above and below the board: avatar, name, rating, captured pieces, clock. Same layout both sides, you at the bottom. | Symmetry and a fixed place for "you". |
| The active clock is light and high-contrast; the inactive one is dimmed. | Turn state shown by contrast on the object it belongs to, with no sentence. |
| Last move shown as a soft tint on the from and to squares; legal moves as small dots; check as a red glow on the king. | State lives on the board, in a small, consistent visual vocabulary. |
| Move quality uses a fixed colour-and-icon code (a teal "brilliant", green "best", yellow-to-red for inaccuracy through blunder), always with an icon badge. | Semantic colour is a system: few, fixed, always paired with a symbol. |
| Home is a short list of large, illustrated entry points, not a dashboard. | Few big choices beat many small ones. |
| Short slide animation per move, distinct soft sounds for move, capture, check, and a bigger moment at the result. | Proportionate feedback (see `motion-and-feel.md`). |

The general shape: **quiet neutral frame, rich colourful subject, one loud button, state shown on the objects.**

That is a dark-theme reference. The same structure works in a light theme: off-white page, white surfaces, the board as the coloured subject, one accent. Do not conclude that the apps should be dark; conclude that the chrome should be neutral.

## 2. The play screen

**The play surface is the hero.** It gets the most area, the most colour and the most detail. Everything else serves it. [convention]

Layout, top to bottom, for a two-player board game on a phone:

1. Slim header: back, title or room, one or two actions. 44 to 52 high.
2. Opponent strip: identity, score or material, clock.
3. **Board**, as large as the width allows, with equal margins left and right (or edge to edge for a square board).
4. Your strip: mirror of the opponent strip.
5. Your hand, rack or controls.
6. Primary action, bottom, within thumb reach.

- **No scrolling on a play screen.** Measure the stack at 320 x 568, 375 x 667 and 360 x 800, in the tallest state (hand full, a banner showing, a clock running), not only at the start of a game on a tall phone. `shoot.js` reports "THE SCREEN SCROLLS" when an inner scroll area overflows.
- **When it does not fit, give things up in this order**: (1) remove chrome that repeats what the board already shows; (2) collapse empty regions to nothing instead of reserving their height; (3) tighten vertical gaps to the compact scale; (4) make strips denser (one line instead of two); (5) move secondary controls into the header or a sheet; (6) only then size the board from the available height. Step 6 trades against a recorded preference in at least one of the owner's games that the board does not shrink to make room, so propose it as a question with the numbers (how many pixels over, on which phones), not as a fix.
- **The board has a frame.** A board that touches other content looks unfinished. Give it a consistent margin and either a subtle border, a radius of 4 to 8 on its outer corners, or a soft shadow. On a dark page, an inset well slightly darker than the page stops dark squares dissolving into the background.
- **Chrome recedes.** Strips, logs and buttons around the board are neutral. If a status banner is more saturated than the board, the hierarchy is inverted.
- **Mirror the two players.** Same components, same order, opponent above, you below. Asymmetric strips make the screen look improvised.

## 3. Showing state without sentences

Every piece of state has a home on an object. [convention; the owner's playbook reaches the same conclusion from experience]

| State | Show it by |
|---|---|
| Whose turn | Contrast on the active player's strip and clock; a single clear banner only when action is required |
| What just happened | Highlight on the affected squares or cards; the moved object animates |
| What you can do | Legal targets marked on the board after you have selected something |
| Selected | Fill change plus a ring. Not colour alone |
| Time pressure | The clock itself changes colour (and pulses once) under a threshold |
| Score | A number in a fixed place, tabular figures, with a brief tick animation on change |
| Pending / waiting | The opponent's strip shows activity (a subtle animated ellipsis or pulse), not a paragraph |

**Testing a highlight vocabulary.** The question is a matrix: every state fill against each plain square colour and against every other state, in every theme. Take the fills from the theme file and run `node scripts/contrast.js --distinct --fill light=#... dark=#... last=#... selected=#... check=#...` once per theme (`--fill` uses the thresholds for large areas: under 6 is the same square, 6 to 10 needs a second cue such as a ring or icon). `shoot.js` also prints the closest pair of fills actually on the board in each shot. A state that is only a slightly different fill, with no ring, dot or icon, is "colour alone".

**A small, fixed highlight vocabulary.** Decide once what each board highlight means and never reuse a treatment: for example a soft tint for "last move", a dot for "legal target", a ring for "selected", a red glow for "danger". Four is plenty. Each must be distinguishable in greyscale and in the `.deutan.png`, and each must contrast against both light and dark squares.

## 4. Pieces, cards and tiles

These are where character lives. [taste, with guidance]

- **Give objects physicality**: a slight gradient or inner highlight, a soft shadow beneath, a clean edge. A tile that looks like a tile invites being touched.
- **Consistency of light.** If tiles are lit from the top, so are cards, buttons and pieces.
- **Legibility at play size.** The glyph on a tile or the index on a card must read at the smallest size it is shown. Check at 320 wide.
- **Pieces drawn as text glyphs with an outline or shadow.** A light piece on a light square has almost no contrast of its own; the outline is the shape. So judge the outline: its colour needs about 3:1 against **both** square colours, and it must be a crisp edge, not a soft glow (a blurred shadow thins out at small sizes and renders differently on iOS, Android and the web). This cannot be settled from a headless browser. Report it as "not verified", say exactly what to look at on the phone (the lightest piece on the lightest square at the smallest board size), and note that pieces as images or SVG with a real stroke remove the question. [judgement of this skill, not a published rule]
- **Face-down and disabled states are designed**, not dimmed versions of the face-up state.
- **Dragging lifts**: scale 1.05 to 1.1 and a deeper shadow while held, settle on drop.
- Cards: portrait about 5:7, 6 to 10% corner radius, a clear hierarchy inside the card (name, art or glyph, type). In a hand, overlap or scroll; never shrink until unreadable.

## 5. Home and lobby

The home screen is the app's first impression and is usually the least designed screen, because it was built last and holds the least. [convention]

- **One clear way to start playing**, as the primary action. Other modes are secondary.
- **Vertical composition is deliberate.** Wordmark or art in the upper third, actions grouped in the lower half or anchored to the bottom. Content must not sit at the top with a blank screen under it.
- **Give it identity.** This is the place for the game's character: the wordmark set properly, a piece or board motif, a preview of a game in progress. A title, a field and two buttons on a plain background is a form, not a home screen.
- **Mode choices as cards** when there are two to four: icon or small illustration, title, one-line description, whole card tappable. They carry more information and more character than a row of buttons.
- Secondary links (how to play, settings, theme) are grouped together, quiet, at the bottom or in the header as icons.
- Build numbers and debug labels are tiny, tertiary, and in a corner. They should never be styled like a badge near the title.
- Lobby / waiting room: show the room code large and copyable, show who is here with clear ready states, and make the share action primary until someone joins.

## 6. Results and reward

- A result is a moment. Stage it: outcome first (large, one word or two), then the detail (score, rating change, stats), then the next action. Skippable.
- Win and loss get different energy. Win: colour, motion, haptic. Loss: calm, and a quick path to "play again".
- The primary action on a result screen is the next game.
- Rating or score change animates from the old value to the new one.

## 7. Onboarding and rules

The owner's playbook defines the pattern (staged single-topic popups; an accordion rules overlay). Visual notes only:

- One idea per card, with a picture of the actual game object, not a paragraph.
- Progress shown as dots. One primary button per card.
- The rules overlay uses the same type scale and spacing as the rest of the app; long-form rules are the one place line length and line height (see `typography.md`) decide whether anyone reads them.

## 8. Web companion pages (invite, replay, policy)

These are the first thing a non-player sees.

**Judging "does it look like its app".** Read the app's theme file and compare four things: accent colour, page background, wordmark typeface, corner radius. If the app's source is not available, say the comparison could not be made. Record each game's four values in `calibration-log.md` once known, so the next audit does not have to rediscover them.

- An invite page has one job: get the visitor into the game. Game name, who invited them or the room code, one primary button, store links as secondary. Above the fold on a small phone.
- It should look like the app it opens: same accent, same wordmark, same radius. A generic page breaks the handoff.
- An invite page has three states and each needs designing: app installed (hands off, so the page is seen for a moment at most), app not installed (the page is the pitch: say what the game is in one line and where to get it), and no code or a bad code (say so plainly and offer the way forward).
- A replay page is a play screen without controls: the same board rendering and highlight vocabulary as the app, with transport controls (start, back, forward, end) at thumb height and at least 44px each.
- Policy pages: body at 16 to 17px, line height 1.5 to 1.6, text column capped near 680px, clear headings. Nothing else.
- **Stepping through a replay must not move the page.** The board stays where it is while the move list scrolls inside its own box. A page that scrolls itself on every step loses the board.
- A board must fit the narrowest phone: add up cell width times columns plus gaps against 320px, and derive the cell size from the available width.
- Symbol characters used as controls or pieces (media arrows, chess glyphs) may be drawn as colour emoji on phones. Use inline SVG or images for anything that must look the same everywhere.
- Mobile browsers: `100vh` is taller than the visible area while the toolbar is showing; prefer `100dvh` with a fallback. Declare `color-scheme` only if both schemes were designed and checked.
- **One set of tokens across the pages of one site**, so the games feel like a family. A shared stylesheet is the tidy way, and it has a cost: pages that are deliberately single self-contained files (easy to copy, mirrored by a test in the app) lose that. The middle path is an identical block of CSS custom properties at the top of each page, with per-game values for accent and board colours only. State the trade when recommending either.

## 9. Themes

For an app with several themes: render every screen in the default theme, then the play screen once in each other theme, and compute the rest (contrast of each palette's role pairs, the highlight matrix). Say which themes were seen and which were only computed. Any copy that names a colour ("the gold border", "the red square") is a likely fault in a themed app: grep the rules and tips for colour words and check each against every theme.

## 10. A family of games

Several games by one maker should feel related without being identical. [taste, with guidance]

**Shared across all games** (the system): spacing scale, type scale, radius family, button anatomy, dialog and sheet patterns, motion timings, the neutral ramp structure, the layout of common screens (home, lobby, result, settings, rules).

**Distinct per game** (the identity): accent hue, the play surface's colours and materials, the wordmark, piece and card art, sound.

This is the cheapest way to make every game better at once: one shared token file and component set, themed per game by a handful of values. Propose it when the audit finds the same components rebuilt differently in each app.
