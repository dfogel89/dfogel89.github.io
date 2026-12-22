# Components and states

How the common pieces should be built. Tags as in `principles.md`. Sizes are in points/dp (React Native units), which equal CSS px on the web.

## 1. Buttons

A button hierarchy with exactly three levels. [convention]

| Level | Look | Use | How many |
|---|---|---|---|
| **Primary** | Filled accent, heavy label | The one thing to do | One per view |
| **Secondary** | Neutral fill or 1px outline, same shape and height | Alternatives of real weight | A few |
| **Tertiary** | Text only, accent or secondary-text colour | Minor and navigational actions | Any |
| **Destructive** | Tertiary in danger colour; filled danger only inside its confirm dialog | Resign, delete, leave | |

- **Height 48 to 52** for primary and secondary on menus, dialogs and home; never under 44 there. In play-screen chrome, where height is the scarce thing, 36 to 40 visual height is acceptable **if** the hit area is brought to 44 with `hitSlop` and neighbours are at least 8 apart. Horizontal padding 16 to 24. Label 16 or 17, heavy. Radius 10 to 14, or full pill: pick one for the app. [measured for the 44 floor]
- **Two equal choices** (play a friend / play the computer) are two buttons of the same level, side by side or stacked, equal width. Do not make one primary unless one really is the default. Two genuinely equal options can both be secondary-styled cards with an icon; that often looks better than one filled and one pale button, which implies a preference that is not there.
- **Full-width primary at the bottom of the screen** is the phone convention: it is where the thumb is, and it gives a short screen a floor.
- **Label**: a verb and its object, or the outcome ("Play B7", "Buy for 1 point"). Sentence case. One line; shrink or truncate data-driven labels rather than wrapping.
- **Body.** A primary button should feel pressable. Options, lightest to heaviest: flat fill; fill with a 1 to 2px darker bottom edge (a subtle raised look, common in game UIs because it reads as a physical key); fill with a soft shadow. Pick one for the app. [taste]

**States every button needs** [convention]:

| State | Treatment |
|---|---|
| Default | as above |
| Pressed | darker fill (one ramp step) and/or scale to 0.97, within 100ms. Raised buttons lose their bottom edge and shift down 1 to 2px |
| Disabled | reduced contrast, no shadow. Per the owner's playbook, prefer a pressable "not ready" button that explains what is missing over a dead grey one |
| Loading | label replaced by a spinner, width unchanged, taps ignored |
| Focus (web, keyboard) | 2px ring, 3:1 against neighbours, offset 2px |

## 2. Touch targets [measured]

- **44 x 44pt minimum** hit area (Apple). Material says 48dp with 8dp between targets. WCAG 2.2 AA accepts 24 x 24 CSS px as an absolute floor.
- The **visual** can be smaller than the **hit area**: a 20px icon with `hitSlop` 12 is a 44px target. This is the owner's recorded convention (at least 20 x 20 visual plus `hitSlop` 12). `shoot.js` sees only the visual size, so read the code before reporting a small target in an app.
- **When "44px targets" and "the play screen must not scroll" collide, not scrolling wins**, and the target keeps its hit area through `hitSlop` rather than its visual size. Neither rule is dropped. In React Native set `hitSlop`; on the web use padding.
- Small targets must not be neighbours. Two 34px chips 2px apart is a mis-tap generator. `shoot.js` flags "small and crowded".
- Destructive actions are never adjacent to frequent ones.
- Text links in a row (`How to play` `Color`) are 16px-tall targets. Give them 12px vertical padding or make them proper tertiary buttons.

## 3. Inputs

- Height 48. Fill slightly different from the page (inset or surface), 1px border at 3:1 or a clear fill change, radius matching buttons.
- **Text is left-aligned**, primary colour. Placeholder is tertiary colour and is a hint, never the only label.
- Label above, left-aligned to the field edge, secondary colour. A label and a placeholder that say the same words ("YOUR NAME" over "Your name") is one of them too many: keep the label, make the placeholder an example or remove it.
- Focus: accent border, 2px. Error: danger border plus a message under the field that says what to do.
- Group a field with the action it feeds (name, then Play) closer together than to anything else.

## 4. Cards, panels, lists

- A card is a **surface**: a background one step off the page, radius 12 to 16, padding 16. It does not also need a border and a shadow. Pick one separation method per app: shade difference (cleanest), hairline, or soft shadow. [convention]
- **Do not put one thing in a card.** A card groups several related things. A single button wrapped in a bordered panel is an extra box that adds nothing.
- Cards in a list share one width, one padding, one radius. Internal layout is identical across siblings.
- List rows: 52 to 64 high, 16 horizontal padding, optional leading icon in a fixed-width slot, title and secondary line, trailing value or chevron. Divide rows with space or an inset hairline, not full boxes.
- Avoid nesting more than two levels of container (page → card → inset). Three reads as clutter.

## 5. Selection controls

- **Segmented control** for 2 to 4 mutually exclusive options that change the current view: one container, equal-width segments, selected segment filled. Full-width and equal segments look far more settled than content-width segments of different lengths.
- **Chips** for filters and multi-select: height 32 to 36 visually, 44 hit area, 8 gap, wrap onto lines.
- **Switch** for an on/off setting that applies immediately. Checkbox for a choice that is submitted.
- Stacked settings (three segmented controls in a column before the content) push the real content off the first screen. Put configuration behind one "options" affordance, or below the content, when the content is what the user came for.
- Selected state is shown by more than colour: fill plus weight, or fill plus a check.

## 6. Navigation and headers

- Header: one line, 44 to 56 high. Title, at most one leading action (back) and one or two trailing actions. A header that accumulates chips over time needs re-measuring each time (see the playbook's five-game pass).
- Bottom tabs for 3 to 5 top-level destinations: icon plus label, selected tab in accent. Do not hide primary navigation in a menu.
- Back is top-left and is always present off the home screen. On Android the system back gesture must do the same thing.
- Respect safe areas on every edge (notch, home indicator).

## 7. Dialogs, sheets, toasts

- **Dialog**: a question that blocks. Title (heading size), one or two sentences, actions at the bottom. Width up to about 320 on phones, radius 16 to 20, scrim behind at 40 to 60% black. The playbook fixes the button order (Cancel left, primary right, full width).
- **Bottom sheet**: for choices and secondary content on phones. It is closer to the thumb than a centred dialog and feels more modern. Radius on the top corners only, a small grabber, dismiss by swipe or scrim tap.
- **Toast / banner**: a non-blocking notice, 2 to 4 seconds, one line, never the only place an important fact appears.
- Avoid stacking a dialog on a dialog as a design. (As an implementation matter a sheet sometimes has to render inside an open dialog on iOS; the owner's playbook records that case, and it is not a finding.)

## 8. Icons

- **One family**, one stroke weight, one size grid (20 or 24). On Expo, `@expo/vector-icons` ships several complete sets (Ionicons, Feather, MaterialCommunityIcons): pick one set and use only it.
- Icon plus label beats icon alone for anything not universal. Universal: back, close, search, settings, share, play, pause.
- Emoji as icons render differently on every platform and never match a typeface. Use them for content (reactions, avatars), not for controls.
- Plain-looking symbol characters are a trap: ⏮ ▶ ⏭ ★ ✓ ♟ and many arrows have emoji forms, and iOS and Android may draw them as colour emoji at a different size. A desktop or headless browser will not show this. For controls and game pieces use an icon set, an image or SVG; if a character must be used, append U+FE0E to request the text form and check on a phone.
- Optical size: an icon beside 16px text is usually 18 to 20px, vertically centred on the text's x-height, not its box.

## 9. Empty, loading and error states

- **Empty**: a short line saying what will appear here and the one action that fills it. Optional small illustration or the game's own object. Not a blank area and not "No data".
- **Loading**: under 300ms show nothing; up to about a second show a spinner or, better, a skeleton in the shape of what is coming; longer than that, say what is happening.
- **Error**: what happened in plain words, and what to do. Retry as a button. Never a raw error string.

## 10. Depth [convention]

Three levels at most:

| Level | Light theme | Dark theme | For |
|---|---|---|---|
| 0 flat | none | none | page, inline content |
| 1 raised | `0 1px 2px rgba(0,0,0,.06), 0 2px 8px rgba(0,0,0,.06)` | surface one step lighter | cards, buttons |
| 2 floating | `0 8px 24px rgba(0,0,0,.16)` | two steps lighter plus a faint shadow | dialogs, sheets, dragged pieces |

Shadows are soft, low-opacity, offset downward, and tinted toward the background hue rather than pure black. A hard dark shadow is the fastest way to look dated. Implementation differs by platform: see `react-native.md`.
