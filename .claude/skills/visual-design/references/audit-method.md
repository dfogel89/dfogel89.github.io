# How to audit, and how to report

An audit is evidence, a judgement, and a proposal, kept separate. Nobody should have to take a design opinion on trust: every finding shows what was measured or seen, which rule it breaks, and how sure you are.

## 1. Before looking

1. Read the app's own notes: `AGENTS.md`, `CLAUDE.md`, and, if the `claude-skills` repo is available, `game-dev-playbook/references/ui-ux-conventions.md`, `global-directives.md` and the game's notes file. A game's notes file can run to thousands of lines. Read `ui-ux-conventions.md` in full; for the game's notes, read the headings, then **search it for each candidate finding before you write the finding** (the screen name, the component name, the words for the thing: "home", "pill", "strip", "card face"). Say in the report that the notes were searched, not read whole. Decisions recorded there are settled. Do not report them as findings; if one conflicts with a principle here, mention it once, briefly, as a question.
2. Read `calibration-log.md` in this skill. It records what the owner accepted and rejected before.
3. Find where style lives: a theme or tokens file, a shared components file, inline styles in screens. Note the stack and whether changes can ship over the air.
4. List the screens. For a game: home, lobby or setup, play (several states), result, rules or onboarding, settings, history. Decide which you can render and which you can only read.
5. **Establish the intended device and setting** before grading anything. A phone game held in one hand, a tool used at a desk and a page opened once from a text message are judged differently: "the main control is below the first screen on a phone" is Major for the first and may be Minor for the second. If you cannot tell, say which you assumed.
6. **Find what each thing is supposed to look like.** To judge whether a companion page matches its app, or whether one game matches its siblings, read the app's theme file first (accent, background, typeface, radius). If the app is not available, say so in the verdict and lower your confidence: a guess about an app you have not seen is not a finding.

## 2. Gather evidence

Run from this skill's `scripts/` folder. Node 18+; `shoot.js` needs Playwright.

```bash
# How many distinct values is the UI built from?
node scripts/token-audit.js <app>/screens <app>/components.tsx <app>/App.tsx   # leave a multi-palette theme file out
node scripts/token-audit.js <app>/screens --where fontSize=15.5               # file:line for a value

# Render and measure. A web page:
node scripts/shoot.js path/to/page.html --viewports small,phone,desktop --out shots
# An Expo app:
npx expo export --platform web --output-dir /tmp/app-web
node scripts/shoot.js --serve /tmp/app-web --viewports small,phone --out shots --name home
node scripts/shoot.js --serve /tmp/app-web --out shots --name play --do "fill:input=Sam; click:Play computer; wait:1000"

# A specific pair, or a set of colours that carry meaning:
node scripts/contrast.js "#847a7b" "#eae7e1" --size 10.5
node scripts/contrast.js --distinct "#2f8c58" "#b24848"
node scripts/contrast.js --distinct --fill light=#f2e9dc dark=#8a3f4a last=#d9a6ae   # board fills, named
# The smallest change that makes one token pass everywhere it is used:
node scripts/contrast.js --fix "#847a7b" --on "#eae7e1" "#f7f5f1" "#f3e6e7"

# Many pages at once, problems only, plus one contact sheet per viewport:
node scripts/shoot.js a.html b.html "c.html?code=1234" --viewports small,phone --quiet --sheet --out shots
# Are these files one family? One line per file, then the whole set for cross-file near-duplicates:
node scripts/token-audit.js site/ --per-file
```

**When a screen needs data it cannot get** (a realtime database, a login, a game in progress): do not audit the empty shell and call it done. In order of preference: reach the screen by an offline route (play the computer, a demo mode, a URL parameter); seed it with `--init-script stub.js`, which runs before the page's own code and can replace `fetch`, fill `localStorage` or fix the clock; or read the code and say the screen was not rendered. When data is invented, say so in "What was examined", and make the invented data hard on the layout: a 16 to 20 character name, the largest plausible score, a full hand, a long move list, and also the empty case.

Then **look at every screenshot**: the normal one, the `.squint.png` and the `.deutan.png`. On a large audit use `--sheet`, which puts all three versions of every page in one image per viewport, and open individual files for anything that looks off. If you did not look at something, say so; do not imply you did. The numbers find what is measurably wrong; only looking finds what is merely unconsidered. For each screen, answer in a line or two before writing any finding:

- What is the first thing the eye lands on? Is that the right thing?
- What is this screen for, and is the way to do it obvious?
- Does it look like it belongs to the same app as the other screens?
- If this were a stranger's app, what would you guess about how much care went into it, and what gives that impression?

**Driving a game.** `--do` takes `click?:` for things that may or may not appear (first-run tips, random deals), `tap:x,y` for board squares with no text, and `shot:name` to capture several states of one game in a single run. For anything more involved, write a Playwright script and `require('./shoot.js')` for `shoot(page, base, {width, height})`, which gives the same pictures and measurements. States that cannot be reached by playing (game over, a response window, a full hand) need a seeded saved game through `--init-script`; when you work out how to seed one for an app, add the recipe to that app's notes.

The script output needs interpreting. Known false signals:
- React Native's `Switch` draws a teal knob on the web regardless of the colours set in code. It is not a stray accent. Check the code.
- `fontFamily: "serif"` draws Times in the headless browser, Georgia on iOS and Noto Serif on Android. Judge the choice of a serif, not its exact shapes.
- Colour emoji are skipped by the contrast check: they have no text colour.
- The contrast verdict is WCAG. A "look" line means WCAG passes but APCA rates it well below target, which happens mostly with light text on dark or thin small text: open the screenshot at real size and decide by eye. Do not report "look" lines as failures.
- Links inside a sentence are left out of the tap-target count on purpose (they are exempt). Standalone links in a footer are counted.
- A headless Linux browser has no Apple or Android system fonts and draws no colour emoji the way a phone does. Symbol characters used as icons (media-control arrows, chess pieces, stars, check marks, arrows) can be replaced by colour emoji on iOS and Android, changing size, colour and alignment. If the code uses such characters as controls or pieces, flag it as "not verifiable here" and recommend an image, an icon font, or appending the text-presentation selector (U+FE0E).
- The squint and first-screen statistics describe the first screen only. On a page that scrolls, say that is what you judged.
- A step that clicks scrolls the target into view. If the summary says the page is scrolled, either add a `top` step or find out whether the page scrolled itself, which is a fault worth reporting.
- Tap-target counts include elements made tappable by an inherited pointer cursor, and on react-native-web they miss `hitSlop`. Check the code for `hitSlop` before reporting a small target in an app.
- Contrast is marked unknown where a gradient or image sits behind text. Check those by eye or by sampling.
- Font-size and colour counts across a themed app include every palette; judge per palette.
- Board cells, tiles and cards legitimately have their own sizes.
- "Left edges" counts are inflated by grids and boards. Read it for chrome only.

## 3. Judge

Work through `principles.md` section 8 in order (structure, hierarchy, spacing, type, colour, depth, states and motion), then `usability.md` section 3. For games add `game-screens.md`.

For each candidate finding ask:

1. **Is it real?** Can you point at the pixels or the line of code?
2. **Is it measured, convention, or taste?** Tag it. If taste, it goes in the options section, not the findings.
3. **Does it matter?** Would a player notice or be hindered, or would only a designer notice? Both are worth reporting; they are not the same severity.
4. **Is it systemic?** Ten instances of off-scale spacing are one finding ("no spacing scale") with one fix, not ten findings.
5. **Has the owner already decided this?** Check the playbook and the calibration log. A ruling applies to what it was made about: a rule recorded "for all games" is not automatically a rule for a non-game tool or a policy page. Where something satisfies every principle here but departs from a recorded preference in a different context, raise it once under Options as a question, not as a finding.
6. **Is it a design problem at all?** An audit turns up faults that are not design: a wrong number on screen, a page that scrolls itself, a dead button. Report them, under the basis "functional", with the evidence. Do not fix them as part of design work and do not let them crowd out the design findings: list them in their own short section.

Prefer few, deep findings to many shallow ones. A good audit of one app has perhaps 5 to 12 findings, led by the two or three systemic ones that would change how the whole app feels. For a site or a set of apps, write the 3 to 5 findings that apply across the set first, then at most 3 to 5 per page type or per app; do not merge unrelated problems just to stay under a number.

**Also say what is good.** Name the things that work and should be kept, specifically. This is not politeness: it stops the next change from destroying them, and it tells the owner which of their instincts to trust.

## 4. Report format

Lead with the answer. Keep it readable on a phone: short lines, no wide tables.

```
# Design audit: <app or site> (<build or commit>, <date>)

## Verdict
Two or three sentences. Where the app stands, the one or two changes that would
improve it most, and overall confidence.

## What was examined
Screens rendered (with viewport sizes), screens read from code only, screens not
reached and why. What web rendering cannot show.

## Keep
- Specific things that work, and why.

## Findings
Ordered by impact. For each:

### 1. <Plain-language title>
Severity: Blocker | Major | Minor | Polish     Basis: measured | convention | functional
Where: screen and file:line
Evidence: the number, or the screenshot and what to look at in it
Why it matters: one or two sentences, in terms of what a player sees or feels
Fix: the concrete change, with values
Cost: rough size (lines, files). For an app also: ships over the air | needs a native build
Confidence: high | medium | low, and what would change your mind

## Functional faults noticed
Not design. One line each with evidence. Reported, not fixed.

## Options (taste)
Choices with no right answer: accent hue, typeface, how much depth. Two or three
options each, shown as mockups, with your recommendation and its reasoning.
In a report-only audit a mockup changes no project file: write the override CSS
or the mock HTML in the output folder and render it.

## Suggested order of work
Grouped into passes that can each be shipped and looked at on their own.

## Not verified
What needs a device or the owner's eye: motion, haptics, real fonts, keyboard.
```

Rules for the report:

- **Every finding has evidence.** A number from a script, a file and line, or a named screenshot. No "feels a bit cluttered" without saying what is cluttering it.
- **State confidence honestly**, and separately from severity. "Major, medium confidence" is a legitimate entry.
- **No inflation.** Do not pad with trivia to look thorough. If the app is in good shape, say so and stop.
- **No jargon without a gloss.** Write for a reader who is not a designer. Say "the gap inside a group should be smaller than the gap between groups", not "violates proximity".
- **Teach as you go, briefly.** One sentence of principle per finding is worth more than a separate lecture. The owner wants to learn the reasons.
- **Never present taste as a defect.** "I would choose X" belongs under Options with the alternatives.
- **Mockups in a report-only audit.** A report with no mockups is complete if it has no Options, or if its Options say plainly "described in words; mockups on request". Do not present a choice between colours in words alone and ask for a decision.
- **Disagree with the owner's reference when warranted.** If something in the named reference app would not suit this game, say so and why.

## 5. Proposals and mockups

A standing rule from the owner: **show a mockup for approval before shipping a visual change.** Confirm early which image format displays for them.

- Mock the real screen at phone size, before and after, side by side, same content.
- Change one kind of thing per mockup (spacing only, then type, then colour), so the owner can tell which change did what and say yes to some and no to others.
- For taste choices, show two or three variants of the same screen, labelled, with your pick.
- For a web page, the cheapest mock is an override stylesheet: `node scripts/shoot.js page.html --css after.css --name page-after`. Nothing in the project changes.
- For an app, `--css` does not work (react-native-web styles are inline). The reliable route is to copy the app to a scratch folder, change the token there, re-export for web and shoot the same state before and after. For a one-value change, an `eval:` step that rewrites inline styles in the page is quicker but approximate. Never edit the real project to make a mockup. State which, because an HTML mock is an approximation of the app.
- Never ship several unrelated visual changes in one build when the result cannot be seen from here.

## 6. Making changes

When asked to implement:

1. Work in the order of `principles.md` section 8, one pass per commit.
2. Systemic first: tokens and shared components before individual screens.
3. Re-run the scripts after each pass and include before/after numbers.
4. Run the app's own checks (`npx tsc --noEmit`, `npm test`) after every edit. A design change must not alter behaviour.
5. Re-render and look. A change you have not looked at is not done.
6. Do not touch game logic, copy meaning, or anything the playbook marks as decided.

## 7. Learning from the owner

After the owner reacts to an audit, a mockup or a build, add an entry to `calibration-log.md` in the same session: what was proposed, what they said, and the general lesson. This file is how the skill improves; an agent starts every session with no memory except what is written there.

- Accepted proposals become defaults for the next app.
- Rejections are recorded with the reason, and the rejected option is not proposed again without new grounds.
- When the owner's reaction contradicts a principle in these references, record it and adjust the reference. Their apps are theirs; the principles are defaults, not a constitution.
- The brief says colour choices should rest on principle, not on the owner's preference. So when they express a colour preference, treat it as real information about what they like, and still say plainly if it conflicts with a measured rule (contrast, distinguishability) or a strong convention.
