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

## Owner reactions

(none yet)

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
