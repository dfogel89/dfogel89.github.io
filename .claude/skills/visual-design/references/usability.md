# Usability

The second half of the brief. Aesthetics decide whether an app looks good; usability decides whether a person can use it without thinking. The two are linked: people judge attractive interfaces as easier to use and forgive them more (the aesthetic-usability effect), which is one reason visual polish is not cosmetic.

The owner's playbook (`game-dev-playbook/references/ui-ux-conventions.md` and `global-directives.md` in the `claude-skills` repo) already holds detailed, hard-won usability rules for these games. **It takes precedence.** This file is the general checklist underneath it; read the playbook as well when it is available, and do not re-litigate what it has decided.

## 1. The ten heuristics (Nielsen), as questions for a game

1. **Visibility of system status.** Can the player always tell whose turn it is, what just happened, whether their input registered, whether the app is waiting on the network?
2. **Match with the real world.** Do labels use the player's words and the game's own terms, not internal names?
3. **User control and freedom.** Can they cancel a half-made move, undo a mis-tap before committing, leave a screen without losing a game?
4. **Consistency and standards.** Does the same action look and sit the same everywhere? Does the app follow platform conventions (back, sheets, switches)?
5. **Error prevention.** Are destructive actions confirmed and kept away from frequent ones? Are illegal moves prevented or clearly marked before commitment?
6. **Recognition over recall.** Are the options visible, or must the player remember a rule, a code, a previous screen?
7. **Flexibility and efficiency.** Can a regular player do the common thing in one tap? Are there shortcuts that do not confuse a newcomer?
8. **Aesthetic and minimalist design.** Does every element on the screen earn its place? Each extra unit of information competes with the relevant ones.
9. **Help users recover from errors.** When something is refused or fails, does the message say what happened and what to do, in plain words, next to the thing that failed?
10. **Help and documentation.** Are the rules reachable from the play screen, short, and organised by what the player is trying to do?

## 2. The laws worth remembering

- **Fitts's law.** Time to hit a target grows with distance and shrinks with size. Frequent and important actions are large and near the thumb (bottom of the screen). Tiny targets in the top corners are slow and error-prone.
- **Hick's law.** Decision time grows with the number of choices. Offer few options at a time; group and stage the rest.
- **Jakob's law.** People spend most of their time in other apps and expect yours to work the same way. Use the standard pattern unless there is a real gain from breaking it.
- **Von Restorff (isolation) effect.** The item that differs is the one remembered. So only one thing per screen should differ strongly.
- **Doherty threshold.** Respond within about 400ms or the person loses the sense of control. If work takes longer, acknowledge the input at once and show progress.
- **Proximity, similarity, common region** (Gestalt). Things close together, things that look alike, and things inside a shared boundary are read as groups. Layout is how you say what belongs with what.

## 3. Checklist for a phone game

**Reach and targets**
- [ ] Every tappable thing is at least 44 x 44 including hit slop, and small targets are at least 8 apart.
- [ ] The primary action is in the lower half of the screen.
- [ ] Nothing important sits under the notch, the status bar or the home indicator.
- [ ] Destructive actions are separated from frequent ones and confirmed.

**Clarity**
- [ ] Tappable things look tappable; non-tappable things do not borrow the look.
- [ ] Each screen has one obvious next step.
- [ ] State is visible without reading a sentence.
- [ ] No two states are distinguished by colour alone.
- [ ] Icons without labels are only the universal ones.

**Feedback**
- [ ] Every tap produces a visible response within 100ms.
- [ ] Blocked actions explain why.
- [ ] Waiting on the network or the opponent is shown, and the app stays usable.
- [ ] Errors say what to do next.

**Layout robustness**
- [ ] Works at 320 wide and 568 tall, and on a tall phone, and on a tablet without stretching (cap content width).
- [ ] Longest realistic name, largest number, empty list and maximum hand size all fit.
- [ ] The keyboard never covers the field being typed in or the button that submits it.
- [ ] Large system text size does not truncate essential values.
- [ ] No horizontal scroll that was not designed, and a designed horizontal scroller shows a cue (a partly visible next item, a fade, or an indicator) so people know more is there.

**First run**
- [ ] A new player can start a game within two or three taps of opening the app.
- [ ] Nothing has to be read before playing; rules are staged as they become relevant.
- [ ] Required input (a name) is asked for at the moment it is needed, with a sensible default.

**Accessibility**
- [ ] Text contrast 4.5:1, large text and meaningful graphics 3:1 (see `color.md`).
- [ ] Controls have accessibility labels and roles.
- [ ] Reduced-motion setting is respected.
- [ ] Sound and haptics are never the only signal.

## 4. Severity

Rate usability problems by consequence, not by how easy they were to find.

| Severity | Meaning | Example |
|---|---|---|
| **Blocker** | A player cannot complete a core task | Letter boxes off-screen; submit hidden by the keyboard |
| **Major** | Players will make errors or be confused repeatedly | Adjacent mis-tappable targets; state shown only by colour; illegible labels |
| **Minor** | Friction, noticed but worked around | Small target with space around it; an unclear icon |
| **Polish** | Nobody is hindered; quality perception | Inconsistent radius; off-scale spacing |

**When a second signal carries the same information** (an unreadable banner, but the square is also marked), rate for the reader who gets the least: someone colour-blind, on a small phone, new to the game. If the second signal reaches that reader reliably, drop one level; if it does not, keep the level.

A visual problem is at most **Major** unless it stops someone doing something. Do not inflate aesthetic findings by borrowing usability severity.

## 5. What can and cannot be judged from here

**Can be measured from code and a browser render**: contrast, target size, overflow, type sizes, spacing consistency, first-screen content, colour-blind distinguishability, whether states exist in code.

**Needs a device and a person**: whether symbol characters are drawn as emoji, whether a gesture feels right, whether an animation is too slow, whether a flow is confusing in play, real keyboard behaviour, real safe-area behaviour, real fonts on iOS and Android, haptics, performance.

Say which kind each finding is. Web rendering of a React Native app is close for layout and colour, but fonts, shadows, safe areas and the keyboard differ from the phone.
