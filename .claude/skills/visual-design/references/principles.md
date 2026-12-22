# Principles: what makes a screen look designed

Read this first. Everything else in the skill is these ideas applied to a particular material (colour, type, motion, a game board).

A note on what kind of knowledge this is. Some of it is measurable and close to settled (contrast, target size, reading comfort). Some is strong professional convention with good reasons behind it (spacing systems, limited palettes, hierarchy). Some is taste. Each rule below is marked:

- **[measured]** there is a number and a published basis for it. Treat as a requirement.
- **[convention]** near-universal practice among good product designers. Deviate only with a stated reason.
- **[taste]** a defensible default. Offer it as an option, never as a defect.

When you report a finding, carry the tag with it. Never present taste as fact.

## 1. The one idea underneath all of it: fewer decisions, repeated

A screen looks designed when a small number of decisions is visibly repeated. It looks amateur when every element was styled on its own. This is why `token-audit.js` exists: 23 font sizes and 17 corner radii are not variety, they are the absence of a system. [convention]

The budgets, per app:

| Thing | Budget | Why |
|---|---|---|
| Font sizes | 5 to 7 | Each size should be a level of importance. Two sizes under 10% apart read as a mistake, not as two levels. |
| Font weights | 2, at most 3 | Regular for reading, one heavy weight for emphasis. A third only for display type. |
| Typefaces | 1, at most 2 | A second family only for a clear job: display wordmark, or numbers. |
| Spacing values | 6 to 8, all from one scale | See section 3. |
| Corner radii | 2 to 3, plus "pill" | Small (inputs, chips), medium (buttons, cards), large (sheets). |
| Hues | 1 accent + neutrals + semantic red/green/orange | See `color.md`. |
| Shadow / elevation levels | 2 to 3 | Flat, raised, floating. |
| Border widths | 1, at most 2 | |

Going over budget is a prompt to look, not a finding on its own. Game pieces, boards and cards legitimately need their own sizes. Count chrome and content separately when that is the case.

## 2. Hierarchy: the eye should know where to go

Every screen has one thing that matters most right now. The design's first job is to make that thing win, the second-most important thing come second, and everything else recede. [convention]

**The squint test.** Blur and desaturate the screen (`shoot.js` writes a `.squint.png`). What is still visible is the real hierarchy. Check:
1. Is the heaviest shape the most important thing? In a game it should be the board or the primary action, never a settings row or a header.
2. Are there more than three levels of emphasis? More than three and nothing wins.
3. Does the primary button survive in greyscale? If it vanishes, it was relying on hue alone and its lightness is too close to its surroundings.

**Tools for emphasis, strongest first** [convention]:
1. Size and position (larger, higher, more central)
2. Contrast against the surroundings (a filled shape among outlines)
3. Weight (bold against regular)
4. Colour (the accent among neutrals)
5. Space around it (isolation reads as importance)

**De-emphasise instead of emphasising.** When something does not stand out, the usual fix is to quieten its neighbours, not to make it louder. Secondary text gets a softer colour and a smaller size, secondary buttons lose their fill, labels shrink. Making everything bold is the same as making nothing bold. [convention]

**One primary action per view.** A filled accent button says "this is the thing to do". Two filled buttons side by side say nothing. When a view conditionally gains a more urgent action (Resume appears beside Play), the urgent one becomes the primary and the usual one steps down for as long as it is there. The second action is an outline or plain text; a destructive action is plain red text until it is confirmed. [convention]

**Labels are quieter than the data they label.** "STREAK" under a big number is right: the number is the content. But quiet does not mean illegible: a label still has to pass contrast, and should not drop below 11px. [measured for the floor, convention for the rest]

## 3. Space: the most common thing done wrong

**Use a scale.** Every padding, margin and gap comes from one list. The standard is a 4px base: 4, 8, 12, 16, 24, 32, 48, 64. Values like 5, 7, 9, 11, 13 are a sign that spacing was nudged by eye one element at a time. The eye reads 12 and 13 as the same, so the extra value buys nothing and costs consistency. [convention]

**Space shows what belongs together** (the Gestalt law of proximity). The gap inside a group must be clearly smaller than the gap between groups, or the grouping is ambiguous. A reliable ratio is 1:2 or more: 8 inside, 16 to 24 between. A label 12px from its own field and 12px from the previous field belongs to neither. [convention, with perceptual basis]

**Which way to err depends on the screen.** On menus, home, settings, dialogs, results and web pages, the usual failure of a self-built UI is cramped: start with more space than feels natural (16 to 24 padding inside containers, clear air around the main object), then remove. [convention]

**On a play screen the usual failure is the opposite: height.** Vertical space belongs to the board first, the hand and primary action second, and everything else gets tight, consistent spacing from the compact scale in `typography.md` section 1. Never pad a play screen until it scrolls. What gives way when it does not fit is in `game-screens.md` section 2.

**Empty space must look intended.** A screen whose content stops at 40% of the height with a blank remainder reads as unfinished. Either centre the group vertically, anchor the primary action to the bottom (where the thumb is), or use the room for the thing that gives the screen character (art, a board preview, recent games). [convention]

**Screen margins are constant.** One horizontal margin for the whole app (16 or 20 on phones). Content that hangs from three different left edges is the most visible alignment fault there is.

## 4. Alignment

Everything on a screen should line up with something else. `shoot.js` counts the distinct left edges that text hangs from on the first screen; a tidy phone screen has 2 to 4, and edges used by only one element are strays to investigate. [convention]

- Pick left-aligned or centred per screen region and keep it. Centred titles over left-aligned body over centred buttons is three decisions where one would do.
- Centre short things (a title, a single button, a result). Left-align anything a person reads or scans: lists, forms, paragraphs, settings.
- Text inside inputs is left-aligned. Numbers in a column are right-aligned, in tabular figures.
- Optical alignment beats mathematical alignment for icons and glyphs: a play triangle centred by its bounding box looks off-centre. Nudge it.
- In a row, align text to a shared baseline, not by box centres, when sizes differ.

## 5. Contrast and restraint

**Contrast is a budget.** If everything is high-contrast, nothing is. Reserve the strongest contrast (pure accent, heaviest weight, darkest ink) for the few things that matter. Body text does not need to be pure black on pure white; near-black on off-white is easier on the eye and leaves room above it. [convention]

**Fewer borders.** Boxes inside boxes inside boxes is the look of an admin panel. Separate things with space first, a background-shade difference second, a hairline third, and a full border only when the element is a control (an input, an outline button). [convention]

**Depth, when used, means something.** A raised surface is closer to the user, so it is for things that float above the page: a sheet, a dialog, a dragged piece. Decide on a light source (above) and keep it. In a light theme use soft shadows; in a dark theme shadows barely show, so raise by making the surface lighter instead. [convention]

**One accent colour, used sparingly.** The accent means "interactive" or "this is yours / this is now". If the accent also decorates headers, borders and icons, it stops meaning anything. See `color.md`.

**Consistency of kind.** Things that behave alike look alike; things that look alike behave alike. Every tappable thing shares a visual language (fill, outline, or accent-coloured text), and nothing untappable borrows it. An accent-coloured, pill-shaped label that does nothing is a lie. [convention, and it is Nielsen's heuristic 4]

## 6. Polish: the last 10% that reads as quality

These are small, and together they are most of the difference between "works" and "feels good". [convention]

- **Every interactive element has every state**: default, pressed, disabled, and where relevant selected, loading, error. A button with no pressed state feels dead. See `components.md`.
- **Nothing jumps.** Content that appears, disappears or changes size does so with a short transition (150 to 250ms), and layout does not shift when a number goes from 9 to 10. Use tabular figures and reserve width for values that change.
- **Icons are one family**: same stroke weight, same corner style, same optical size. Mixed emoji, text glyphs and icon-font icons on one screen is a tell.
- **Radii nest.** An inner corner radius equals the outer radius minus the padding between them. A 16 card with 8 padding holds 8-radius children. Equal radii at different depths look subtly wrong.
- **Text never touches an edge.** Minimum 12px between text and the edge of its container, 16 preferred.
- **Numbers that tick use tabular figures** (`fontVariant: ['tabular-nums']`), so a clock does not wobble.
- **Empty, loading and error states are designed**, not default text. They are where an unfinished app shows.
- **Real content at its extremes.** Check the longest name, the biggest number, the empty list, the smallest phone. A layout that only works for "Bob" and "3" is not finished.

## 7. What "simple, sleek, modern, not busy, not minimalist" means in practice

This is the owner's stated target, translated into decisions you can check. The specific numbers under "Modern" describe one current style and are **[taste]**: an app that is internally consistent at a 10 radius and 14px labels is not defective, and the job is never to restyle a coherent app toward a house look. Use this list to diagnose an app that lacks a direction, not to overrule one that has one.

- **Simple**: one primary action per screen; at most three levels of emphasis; no sentence where an object, icon or position already says it.
- **Sleek**: one spacing scale, one radius family, consistent margins, no stray edges, no nudged values. Sleekness is consistency more than it is any particular style.
- **Modern**: neutral-first palette with one confident accent; generous radius (10 to 16 on buttons and cards); a clean sans-serif at comfortable sizes; soft or no shadows; filled primary buttons with real weight; subtle motion on every state change.
- **Uncomplicated / clear**: state is always visible (whose turn, what just happened, what you can do next); anything tappable looks tappable; nothing tappable is hidden.
- **Not busy**: fewer borders, fewer colours, fewer font sizes, less text. Busy is almost always too many competing emphases, not too many elements.
- **Not minimalist**: this is the important one. Do not strip character. The game's own objects (pieces, cards, tiles, the board) should be rich, tactile and well lit; results should feel like results; buttons should have body. Restraint goes in the chrome so that the play surface can have personality. A flat grey screen with thin text is not the goal.

## 8. Order of work when improving a screen

Fix in this order. Later steps are wasted if earlier ones are wrong.

1. **Structure**: is the right thing on the screen, in the right order, with one primary action?
2. **Hierarchy**: squint test passes.
3. **Spacing and alignment**: on the scale, grouped by proximity, shared edges.
4. **Type**: sizes on the scale, two weights, readable.
5. **Colour**: neutral structure first, accent last. A screen should work in greyscale before colour is added.
6. **Depth and detail**: radius, shadow, borders, icons.
7. **States and motion**: pressed, disabled, transitions, feedback.

Colour is fifth for a reason. Most "the colours feel off" complaints are hierarchy or spacing problems wearing a colour costume, and no palette fixes a screen with no hierarchy.
