---
name: visual-design
description: Design knowledge and measuring tools for making an app look and feel good - visual hierarchy, spacing, typography, colour and palettes, components and states, motion and game feel, plus usability. Use this skill whenever the task is to audit, critique, review or improve how an app or web page looks or feels; to choose or change colours, fonts, spacing, radii, shadows or a theme; to design or restyle a screen, component, home screen, result screen or landing page; to check contrast, tap targets or colour-blind safety; or whenever someone says a screen looks off, busy, flat, dated, cheap or amateur. Built for Expo / React Native games (board, card, word, puzzle) and their web companion pages, with a polished chess app as the reference feel, but the principles are general. Trigger on any UI or styling work, even small, because the token and consistency rules apply to every change.
---

# Visual design

A knowledge base and a set of instruments for judging and improving how an interface looks and feels. It exists so that design recommendations rest on principle and evidence instead of on anyone's unexamined taste, the model's included.

## What this is and is not

- It **is** established design practice, written down with its reasons, plus scripts that measure what can be measured.
- It **is not** a substitute for looking. Run the scripts, then look at the screenshots, every time.
- It does **not** override the owner's recorded decisions. Where the `game-dev-playbook` skill (in the `claude-skills` repo) has ruled on something, that ruling stands. Read its `references/ui-ux-conventions.md` and `references/global-directives.md` alongside this skill when they are available.

## Hard rules

1. **Evidence before opinion.** Every finding cites a measurement, a file and line, or a named screenshot.
2. **The owner's recorded decisions are not findings.** `references/calibration-log.md` lists what has already been decided for these apps; the defaults in these references give way to it.
3. **Tag every claim** as measured, convention or taste (defined in `references/principles.md`). Taste is offered as options with a recommendation, never reported as a defect.
4. **Measure against what the element actually sits on**, with opacity composited, in every theme.
5. **Look at the render.** No audit and no change is finished until the screen has been rendered and looked at, including the squint and colour-blind versions.
6. **Mock up before shipping.** Visual changes go to the owner as before/after images for approval before they are built into an app.
7. **One kind of change at a time**, in the order structure → hierarchy → spacing → type → colour → depth → states and motion.
8. **Systemic before local.** Fix the token and the shared component, not forty call sites.
9. **Do not change behaviour.** Design work does not touch game logic, and the app's own checks run after every edit.
10. **Say what you could not see.** Motion, haptics, real device fonts, the keyboard and safe areas cannot be judged from a headless browser.
11. **Record what you learn.** The owner's reactions go into `references/calibration-log.md` in the same session.

## Reference files

`ls references/` before starting, in case this list is stale.

- `references/principles.md` — **read first.** The core: fewer decisions repeated, hierarchy and the squint test, spacing scale, alignment, restraint, polish, the order of work, and what the target feel ("simple, sleek, modern, not busy, not minimalist") means as checkable decisions.
- `references/color.md` — how a palette is structured (neutrals, one accent, semantic, identity), roles, contrast requirements, dark themes, choosing an accent, colour-blindness, common failures.
- `references/typography.md` — type scale, weights, typeface choice, line height and length, text colour, diagnosis table.
- `references/components.md` — buttons and their states, touch targets, inputs, cards, selection controls, navigation, dialogs and sheets, icons, empty/loading/error states, depth.
- `references/motion-and-feel.md` — what motion is for, timings, easing, game feel and proportionate feedback, haptics, auditing motion from code.
- `references/game-screens.md` — the reference app analysed, the play screen, showing state on objects, pieces and cards, home and lobby, results, web companion pages, a family of games.
- `references/usability.md` — heuristics, laws, a phone-game checklist, severity scale, what can and cannot be judged remotely.
- `references/react-native.md` — implementing it in Expo: tokens, shared components, pressed states, shadows per platform, fonts, layout, motion, what ships over the air, how to render the app for inspection.
- `references/audit-method.md` — **read before any audit.** Procedure, how to interpret the scripts, the report format, mockups, making changes, learning from feedback.
- `references/calibration-log.md` — **read before any audit.** The brief, standing preferences, the owner's reactions so far, and this skill's known blind spots.
- `references/sources.md` — where each rule comes from and how far it was verified.

## Scripts

In `scripts/`. Node 18+, no installs needed except Playwright for `shoot.js` (already present in Claude Code cloud sessions). Run any script with no arguments for its usage.

| Script | Answers |
|---|---|
| `token-audit.js <paths>` | How many distinct font sizes, weights, radii, spacing values and colours is this UI built from? Which are off-scale or near-duplicates? |
| `shoot.js <url or file>` / `--serve <dir>` | What does the screen look like at phone sizes, squinted, and to a colour-blind player? What are the real contrast, tap-target, overflow, type, alignment and density numbers? |
| `contrast.js <fg> <bg>` / `--distinct ...` / `--fix ...` | Does this pair pass? Can these meaning-carrying colours be told apart under colour-blindness? What is the smallest change to one token that passes on every background it sits on? |
| `palette.js --hue <deg>` / `--from <hex>` | A full neutral + accent + semantic palette with light and dark role mappings, already contrast-checked. |

## Workflow in brief

**Audit**: read the app's notes and the calibration log → run `token-audit.js` → render and measure each screen with `shoot.js` at small and phone sizes → look at every image → judge in principle order → write the report in the format in `audit-method.md`.

**Propose**: mock the change on the real screen, before and after, one kind of change per mockup → send for approval.

**Implement**: tokens and shared components first → one pass per commit → re-measure, re-render, look → run the app's checks → record the owner's verdict.

## Maintenance

- A new reference file must be added to the list above in the same edit.
- When a rule here turns out wrong for these apps, change the rule and note the reason in `calibration-log.md`.
- When a script gives a misleading number, fix the script or add the caveat to `audit-method.md` section 2.
- The thresholds and budgets are rules of thumb (see `sources.md`). Tune them from experience.
