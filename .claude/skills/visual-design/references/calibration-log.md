# Calibration log

What the owner has said about design, and what test audits showed about this skill's own blind spots. Read it before every audit. Add to it in the same session whenever the owner reacts to a proposal, a mockup or a build. Newest entries at the bottom of each section. Never delete an entry; if a later one reverses it, say so in the later one.

Entry format: date, app or screen, what was proposed or observed, the reaction, the general lesson.

## The brief (2026-12-22)

- Scope: aesthetics first, usability second, across all the owner's apps.
- The benchmark is design principle and evidence, not the owner's personal taste. This applies most strongly to colour. Recommendations come with reasons.
- Reference point for most of the games: the chess.com app, described as "simple, sleek, modern, uncomplicated, communicative, clear, maybe not quite minimalist, but not busy".
- Lesson: lead with principle and evidence, explain the reason in a sentence, and mark taste as taste. Never ask for a choice between colours without a recommendation and a rendered example.

## Standing preferences carried over from the owner's playbook

The detailed record is in the `claude-skills` repo (`game-dev-playbook/references/ui-ux-conventions.md`). Read it when available. The points that most affect visual proposals:

- Mock up visual changes for approval before shipping them.
- Avoid yellow and amber accents.
- A theme's primary colour is an accent on neutral chrome, not the colour of every surface.
- Measure contrast against the colour an element actually sits on, in every theme.
- Never distinguish two states by colour alone.
- Prefer the game's own objects to sentences.
- Less text.

## Already decided for these apps

Rulings found in the owner's playbook that contradict a default in these references. The ruling wins. Do not report these as findings. This list is a summary made during trial audits, not the record itself: the playbook is the authority, and this list is certainly incomplete.

| Default in this skill | What was decided | Scope |
|---|---|---|
| Opponent strip above the board, yours below | You on the left, opponent on the right, side by side | **Axis only** (corrected by the owner, 2026-12-22). For other games the layout is open; what carries over is the principle behind it: "you" stay on one fixed side, with your own widgets under your own name |
| Build label tiny and in a corner | The build label is a pill under the title | Several games' home screens |
| Mode choices as separate cards; one primary action | One outlined box holding the two ways to play | One game's home screen |
| Card faces show name, art, type | Icon-only card faces; the name is in the pop-up | One card game |
| 44pt visual minimum for targets | At least 20 x 20 visual plus `hitSlop` 12 | All apps |
| Never a sheet on top of a dialog | A time sheet renders inside its dialog (an iOS constraint) | Where that sheet is used |
| No yellow or amber accents | Stands for the games. Some golds are in use and accepted (for example a brass accent in one game); a non-game tool was never ruled on | Ask before proposing or removing a gold |
| Size the board from available height when the screen overflows | In at least one game the board does not shrink to make room | Raise as a question |

Still to record here: each game's accent, page background, wordmark typeface and corner radius (needed to judge whether a web page matches its app).

## Owner reactions

### 2026-12-22, the first trial summary

- Proposed: this log listed "you left, opponent right" as a ruling for the two-player games, taken from the playbook, where it sits under a heading that says the overhaul's principles apply to every game.
- Reaction: the owner did not recognise it as a general rule. It was decided for Axis specifically.
- Lesson: a ruling's scope is the game it was made in unless the owner says otherwise, even when the notes file it under a general heading. When a recorded ruling is used to dismiss a finding in a different game, say which game the ruling came from and ask, instead of treating it as settled. The table above is a summary made by an agent and can be wrong in exactly this way.

## Self-test findings

Results of running this skill against real screens and reviewing its own output. Each entry is a weakness found and what was changed.

### 2026-12-22, trial 1: this site's web pages (17 pages, report only)

A fresh agent audited the invite, replay, policy and Fretwise pages using only this skill, then criticised the skill. Its best findings were real and were not handed to it: replay pages scroll the board off screen when stepping through moves, one replay board is clipped on phones, and the invite pages mostly share one game's styling. What it exposed in the skill, and what changed:

- **A measured-looking number that was wrong.** `shoot.js --dark` reported white-on-white failures on pages that rely on the browser's own dark background. Now uses the browser's canvas colour. Lesson: a false "measured" finding is the most damaging error this skill can make, because the reader cannot check it. Any time a script result contradicts the screenshot, the screenshot wins and the script gets fixed.
- **Sideways overflow was hidden on phone viewports** because the emulated browser zoomed out. Now compared against the requested width.
- **"Borderline" contrast was noise**: every secondary text on a dark page was flagged because APCA is stricter than WCAG there. WCAG is now the verdict and APCA a second opinion.
- **Inline links, labelled checkboxes and bar charts** were reported as tap-target failures. Fixed.
- **The agent could not look at everything**: 186 images. Added `--sheet`, `--quiet` and multi-page runs, and the method now says to state what was not looked at.
- **No way to give a page data.** Added `--init-script` and a rule: invent hard data, and say it was invented.
- **No way to mock a change without editing files.** Added `--css`.
- **Guidance gaps filled**: intended device before grading; how to judge "matches its app"; functional faults get their own basis and section; rulings apply to what they were made about; symbol characters that become emoji on phones; the cost of a shared stylesheet; the 10 to 16 band for identity colours; findings budget for a site.
- **Still open**: the reference-app section does little work until real screenshots are supplied. Each game's accent, background, typeface and radius are not yet recorded here.

### 2026-12-22, trial 2: one of the Expo games (web export, report only)

A fresh agent audited the home, setup and play screens of one of the games in several themes, and produced real, measured findings unprompted (the report went to the owner and is not reproduced here). What it exposed in the skill:

- **A false pass on the rule that matters most.** `shoot.js` could not see scrolling inside an app screen (a react-native-web root never grows), so "no scrolling on a play screen" always passed. It now reports inner scroll areas. Lesson: a false pass is worse than a false alarm; when a rule matters, test that the tool can fail it.
- **This skill's defaults contradicted the owner's rulings in six places**, and were worded as rules. The author of this skill, looking at the same screen, had made the same mistake (side-by-side player cards looked like a finding). Added "Already decided for these apps" above, reworded `game-screens.md` as defaults, and made checking the notes a step before every finding. Lesson: a generic design default is a prior, and these apps have years of evidence.
- **The standard type and button sizes do not fit a play screen.** Added a compact scale and a rule for when target size and "no scrolling" collide.
- **No remedy was given for a play screen that overflows.** Added an order of what gives way.
- **Board states and other non-text marks were never measured.** `shoot.js` now reports the fills on the board and their closest pair; `contrast.js --distinct --fill` takes named colours with thresholds for large areas.
- **The tool could not drive a game.** Added optional clicks, coordinate taps, mid-run shots and a library export.
- **Type and alignment figures were noise on a board** (piece glyphs counted as text; flex centring read as stray edges). Fixed.
- **The agent proposed colour fixes by hand.** Added `contrast.js --fix`.
- **Guidance added**: outlined piece glyphs; how many themes to render; severity when a second signal exists; copy that names colours; mockups in a report-only audit; how to read a very long notes file.
- **Section 7 of `principles.md` read as a house style.** Marked as taste, with an explicit warning against restyling a coherent app.
- **Judgement still unsettled**: whether a high count of font sizes in an app that looks tidy is worth the owner's time. The agent called it Polish. Ask the owner how much they value consistency under the surface before ranking it.
- **Not reached in either trial**: any multiplayer screen, game over, review, history; real device rendering; motion.
