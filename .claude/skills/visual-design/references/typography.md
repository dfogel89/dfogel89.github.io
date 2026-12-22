# Typography

Type is most of a screen. Getting it calm and consistent does more for perceived quality than any colour change. Tags as in `principles.md`.

## 1. A type scale [convention]

Pick the sizes once. Every text style in the app is one of them. A scale that works for a phone game:

| Role | Size / line height | Weight | Use |
|---|---|---|---|
| Display | 32 / 38 | heavy | Wordmark, a result ("You won"), a big score |
| Title | 22 / 28 | heavy | Screen title, dialog title |
| Heading | 17 / 24 | heavy | Section heading, card title, button label |
| Body | 15 or 16 / 22 to 24 | regular | Anything read |
| Secondary | 13 / 18 | regular | Supporting text, list metadata |
| Caption | 11 or 12 / 16 | regular or medium | Labels, timestamps, legal |

**The compact scale, for play-screen chrome only.** A board game's play screen cannot afford the sizes above around the board. There, use a denser set and keep the board large:

| Role | Size / line height | Use |
|---|---|---|
| Name, value | 15 or 16 / 20 | Player name, score, clock |
| Label on a control | 14 / 18 | Button and chip labels in play chrome |
| Supporting | 12 / 16 | Status, hand captions, counts |
| Smallest | 11 / 14 | Fine labels. Nothing in chrome goes below this |

Coordinates and indexes drawn on the board itself are game objects and may be smaller, but must still be legible at 320 wide. The compact scale is a working recommendation of this skill, not a published standard; tune it per game and record the result in `calibration-log.md`.

Rules behind the tables:

- **Adjacent sizes differ by at least about 15%.** 13 and 13.5, or 12 and 12.5, are the same size to the eye. They only add inconsistency. `shoot.js` reports these as "sizes too close". Fractional sizes are almost always a nudge that should have been a scale step.
- **Body is 15 to 17px on a phone.** iOS's default body is 17pt and its floor is 11pt; Material's body is 14 to 16 and its smallest label 11. Below 11 is not a style, it is unreadable. [measured: platform guidance]
- **Size carries less hierarchy than people expect.** Use weight and colour first: a 15px bold near-black heading over 15px regular grey text is a clear hierarchy with one size. Reach for a bigger size only for a genuinely different level. [convention]
- **The largest text should be clearly large.** If the biggest thing on a screen is 1.3 times body, the screen has no focal point. Titles at 1.4 to 1.6 times body, display at 2 times or more.
- Game objects are exempt: the letter on a tile, the number in a sudoku cell and the glyph on a card are sized to the object, not to the scale.

## 2. Weights [convention]

Two weights: **regular (400)** for reading and **one heavy weight (600 or 700)** for headings, buttons and emphasis. A third (800 or 900) only for display type, and only if the typeface has a real cut at that weight.

- 700 and 800 mixed across the same kind of element is a tell. Pick one.
- Never go lighter than 400 for UI text. Light weights fail on low-quality screens and at small sizes.
- Bold is for the thing that should be read first, not for everything important.
- Do not fake bold or italic: if the font file for that weight is not loaded, the platform synthesises it and it looks smeared.

## 3. Typeface choice [taste, with guidance]

**The safe, good default is the system font**: San Francisco on iOS, Roboto on Android. It is free, it renders perfectly, it supports Dynamic Type, and it looks native. A well-spaced system-font UI beats a badly-spaced custom-font one every time.

A custom face earns its place when it gives the app a recognisable voice. If you add one:

- **One family for the UI**, with at least regular and bold cuts. Good, free, well-hinted choices with a modern feel: Inter (neutral, very legible), Manrope and Plus Jakarta Sans (friendlier, geometric), DM Sans (soft), Nunito or Rubik (rounder, more playful), Outfit or Sora (geometric display). For a wordmark only, a characterful display face is fine.
- **Match the face to the game's temperament.** A classical strategy game can carry a serif wordmark; a party game wants round and friendly; a puzzle game wants clean and quiet. But the UI text under any of them stays a plain sans.
- **A serif title over a system-sans body is a real pairing only if it is deliberate and repeated.** One serif title on one screen is an orphan. Either the serif appears at every title level across the app, or it does not appear.
- **Numbers**: use tabular figures for anything that changes or sits in a column (clocks, scores, ratings). A monospace face for numbers is a legitimate identity choice in a stats-heavy app.
- Check the face at 11px and at 32px, and check that it has the glyphs the game needs (× − → ♟ and so on). Missing glyphs fall back to another font mid-word.

## 4. Line length, line height, spacing [measured / convention]

- **Line height**: body text 1.4 to 1.5 times its size. Headings tighter, 1.15 to 1.25. Single-line labels and buttons can sit at 1.2. Tight line height on a paragraph is the commonest reason text looks cramped. (Butterick gives 120 to 145% for print; platform body styles land at 1.43 to 1.5.)
- **Line length**: 45 to 75 characters per line is the comfortable range for reading. On a phone you are usually under that, which is fine. On tablet and desktop, cap text containers (about 600 to 680px at body size) so paragraphs do not run the full width.
- **Paragraph spacing** is about one line of body, and it replaces indentation.
- **Letter-spacing**: leave body text alone. Tighten large display type slightly (−0.5% to −2%). Open up ALL-CAPS labels (+4% to +10%), because capitals set at default spacing look crowded.
- **ALL CAPS** is for short labels only (one to three words), at a small size, with added letter-spacing. Never for sentences. An app that uses caps labels uses them consistently for one kind of thing.
- **Alignment**: left-align anything longer than two lines. Centred paragraphs have a ragged left edge that is tiring to read. Never justify on a phone.

## 5. Text colour [convention]

Three text colours, no more: primary (near-black / near-white), secondary, tertiary. Emphasis inside a paragraph comes from weight, not from a fourth colour. Accent-coloured text means "tappable"; do not use it for decoration or headings, or links stop reading as links. The exception is identity: where the accent is also a player's or side's colour (their name, their moves in a list), that use is fine, provided tappable accent text nearby is also bold or underlined so the two are not confused.

Do not use grey text on a coloured background. Grey on colour goes muddy. Use a lighter or darker shade of the background's own hue, or white at reduced opacity.

## 6. Copy is part of typography

A screen with half the words looks twice as designed. Before restyling text, ask whether it should exist. The owner's playbook has detailed copy rules (`game-dev-playbook/references/ui-ux-conventions.md`); they take precedence and are not repeated here. The typographic summary: short labels, sentence case, no trailing full stops on labels and buttons, real names and real numbers, and one voice throughout.

**Sentence case** ("Play a friend") reads as modern and calm. **Title Case** ("Play A Friend") reads as dated. Pick sentence case and hold it everywhere. [convention]

## 7. Accessibility of text [measured]

- Contrast as in `color.md` section 4.
- Respect the system text-size setting where the layout can take it. On fixed-layout game screens that cannot, cap scaling (`maxFontSizeMultiplier`) rather than disabling it, and make sure nothing truncates at the default size.
- Do not put essential text in images.
- Truncate with an ellipsis on one line only when the full value is available elsewhere; never truncate a value the player needs (a clock, a score).

## 8. Quick diagnosis

| Symptom | Cause | Fix |
|---|---|---|
| "Looks messy" with nothing obviously wrong | Too many sizes and weights | Collapse to the scale; two weights |
| "Looks cramped" | Line height under 1.3; text touching edges | 1.45 on body; 16 padding |
| "Looks dated" | Title Case, heavy borders, centred paragraphs, small pale text | Sentence case, left-align, darker and larger secondary text |
| "Nothing stands out" | Everything bold, or everything the same size | De-emphasise the secondary text |
| "Looks like a form / admin tool" | Labels the same weight and colour as values | Quiet labels, strong values |
| "Title feels disconnected" | A different typeface used exactly once | Use it at every title level or remove it |
