# How to audit, and how to report

An audit is evidence, a judgement, and a proposal, kept separate. Nobody should have to take a design opinion on trust: every finding shows what was measured or seen, which rule it breaks, and how sure you are.

## 1. Before looking

1. Read the app's own notes: `AGENTS.md`, `CLAUDE.md`, and, if the `claude-skills` repo is available, `game-dev-playbook/references/ui-ux-conventions.md`, `global-directives.md` and the game's notes file. Decisions recorded there are settled. Do not report them as findings; if one conflicts with a principle here, mention it once, briefly, as a question.
2. Read `calibration-log.md` in this skill. It records what the owner accepted and rejected before.
3. Find where style lives: a theme or tokens file, a shared components file, inline styles in screens. Note the stack and whether changes can ship over the air.
4. List the screens. For a game: home, lobby or setup, play (several states), result, rules or onboarding, settings, history. Decide which you can render and which you can only read.

## 2. Gather evidence

Run from this skill's `scripts/` folder. Node 18+; `shoot.js` needs Playwright.

```bash
# How many distinct values is the UI built from?
node scripts/token-audit.js <app>/screens <app>/components.tsx <app>/App.tsx

# Render and measure. A web page:
node scripts/shoot.js path/to/page.html --viewports small,phone,desktop --out shots
# An Expo app:
npx expo export --platform web --output-dir /tmp/app-web
node scripts/shoot.js --serve /tmp/app-web --viewports small,phone --out shots --name home
node scripts/shoot.js --serve /tmp/app-web --out shots --name play --do "fill:input=Sam; click:Play computer; wait:1000"

# A specific pair, or a set of colours that carry meaning:
node scripts/contrast.js "#847a7b" "#eae7e1" --size 10.5
node scripts/contrast.js --distinct "#2f8c58" "#b24848"
```

Then **look at every screenshot**: the normal one, the `.squint.png` and the `.deutan.png`. The numbers find what is measurably wrong; only looking finds what is merely unconsidered. For each screen, answer in a line or two before writing any finding:

- What is the first thing the eye lands on? Is that the right thing?
- What is this screen for, and is the way to do it obvious?
- Does it look like it belongs to the same app as the other screens?
- If this were a stranger's app, what would you guess about how much care went into it, and what gives that impression?

The script output needs interpreting. Known false signals:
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
5. **Has the owner already decided this?** Check the playbook and the calibration log.

Prefer few, deep findings to many shallow ones. A good audit of one app has perhaps 5 to 12 findings, led by the two or three systemic ones that would change how the whole app feels.

**Also say what is good.** Name the things that work and should be kept, specifically. This is not politeness: it stops the next change from destroying them, and it tells the owner which of their instincts to trust.

## 4. Report format

Lead with the answer. Keep it readable on a phone: short lines, no wide tables.

```
# Design audit: <app> (<build>, <date>)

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
Severity: Blocker | Major | Minor | Polish     Basis: measured | convention
Where: screen and file:line
Evidence: the number, or the screenshot and what to look at in it
Why it matters: one or two sentences, in terms of what a player sees or feels
Fix: the concrete change, with values
Cost: ships over the air | needs a native build; rough size (lines, files)
Confidence: high | medium | low, and what would change your mind

## Options (taste)
Choices with no right answer: accent hue, typeface, how much depth. Two or three
options each, shown as mockups, with your recommendation and its reasoning.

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
- **Disagree with the owner's reference when warranted.** If something in the named reference app would not suit this game, say so and why.

## 5. Proposals and mockups

A standing rule from the owner: **show a mockup for approval before shipping a visual change.** Confirm early which image format displays for them.

- Mock the real screen at phone size, before and after, side by side, same content.
- Change one kind of thing per mockup (spacing only, then type, then colour), so the owner can tell which change did what and say yes to some and no to others.
- For taste choices, show two or three variants of the same screen, labelled, with your pick.
- Build the mock as a small static HTML file rendered through `shoot.js`, or as a branch of the app screenshotted from the web export. State which, because an HTML mock is an approximation of the app.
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
