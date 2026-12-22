# Motion and feel

A static screenshot can be perfect and the app still feel cheap, because nothing responds. Feedback and motion are most of what people mean by "polished" in a game. Tags as in `principles.md`.

## 1. What motion is for

Motion earns its place by doing one of four jobs. If it does none, remove it. [convention]

1. **Feedback**: "your tap registered". Every press, immediately.
2. **Continuity**: showing where something came from and where it went, so a state change is understood instead of noticed afterwards (a piece slides, a card flies to the discard pile, a panel grows from the button that opened it).
3. **Attention**: pointing at the one thing that changed while you were not looking (the opponent moved; it is your turn).
4. **Reward**: making a good outcome feel good (a capture, a correct answer, a win).

## 2. Timing [measured / convention]

| Kind | Duration | Notes |
|---|---|---|
| Press feedback | under 100ms | Must feel instant. Start on press-in, not on release |
| Small state change (toggle, chip, highlight) | 100 to 150ms | |
| Element entering or leaving (toast, tooltip, popover) | 150 to 250ms | Exits about 25% faster than entrances |
| Sheet, dialog, screen transition | 250 to 350ms | |
| A piece or card moving across the board | 150 to 300ms, scaled a little with distance | Chess-style moves feel right near 150 to 200ms; slower feels laggy on the tenth move |
| Celebration | 600 to 1500ms total, skippable by tap | The only place long motion belongs |

Research summaries from Nielsen Norman Group put most interface animation between 100 and 500ms, with 400ms already "very slow", and note that animations are more often too long than too short. Material's motion tokens run 50 to 200ms (short), 250 to 400 (medium), 450 to 600 (long). A response within about 400ms keeps a person feeling in control (the Doherty threshold).

**The repetition rule.** An animation seen once can be rich. An animation seen fifty times a game must be fast and nearly invisible. Tune for the fiftieth viewing.

**Never make the player wait for an animation** before they can act. Input stays live; a new action interrupts and completes the current animation.

## 3. Easing [convention]

- **Entering, or responding to the user**: ease-out (fast start, gentle stop). `cubic-bezier(0.2, 0, 0, 1)` is a good general curve. This is the default.
- **Leaving**: ease-in (`cubic-bezier(0.3, 0, 1, 1)`).
- **Moving from one place to another on screen**: ease-in-out.
- **Linear** only for continuous things: a progress bar, a spinner, a countdown.
- **Spring / slight overshoot** for physical objects landing: a piece dropped on a square, a card dealt, a button released. Keep overshoot small (scale to 1.03 to 1.06 and back). Overshoot on chrome (menus, dialogs) looks toy-like.

## 4. What to animate

Animate **transform** (translate, scale, rotate) and **opacity**. They are cheap and can run on the native thread. Animating layout properties (width, height, margins) stutters on phones; get the same effect with a transform. See `react-native.md`.

Useful patterns:
- **Press**: scale 0.97 and darken, on press-in.
- **Appear**: fade in while moving 8 to 12px up, 200ms ease-out.
- **Select**: background colour cross-fade 120ms, optional scale pulse 1.0 → 1.04 → 1.0.
- **Number change**: cross-fade or roll the digits; briefly tint the number green or red for a gain or loss.
- **Turn change**: the banner colour cross-fades; one soft pulse on the active player's area. One pulse, not a loop.
- **Stagger**: when several items appear, offset each by 30 to 50ms, capped at about 300ms total.
- **Error**: a short horizontal shake (3 cycles, 6px, 250ms) on the thing that rejected the input, plus the reason.

## 5. Game feel ("juice")

The game-design term for layered feedback on an action. The canonical demonstration (Jonasson and Purho, "Juice it or lose it") takes a plain brick-breaker and makes it feel alive without changing a rule: only by adding response. The lesson that transfers to board, card and word games is **every meaningful action gets layered, proportionate feedback**. [convention in game design]

Layers available, cheapest first:
1. **Visual state change**: the thing moves, highlights, flips.
2. **Motion quality**: a slight overshoot on landing, a squash on press.
3. **Haptic**: a light tap for a move, a firmer one for a capture or a win, a warning buzz for an illegal action.
4. **Sound**: short, soft, and distinct per action class (move, capture, check, win). Always with a mute.
5. **Particles / flourish**: confetti, a glow, a burst. Rare, for genuine peaks.

**Proportion is the whole skill.** Feedback scales with significance:

| Event | Appropriate response |
|---|---|
| Selecting a piece or tile | highlight, light haptic |
| Ordinary move | slide 150 to 200ms, soft sound |
| Capture, score, correct answer | the above plus a small flourish on the object and a number that ticks |
| Big play (bonus, combo, check) | a brief banner or glow, firmer haptic, distinct sound |
| Win | staged reveal, confetti, skippable |
| Loss | quiet. No punishment animation |

For thinking games, stay at the calm end. Screen shake and big particles belong to action games; in a chess or word game they are noise. The reference target (a clean chess app) uses a short slide, a square highlight for the last move, a soft sound per move class, and saves spectacle for the result and for special move classifications.

**Feedback must never hide state.** No flourish may cover the board or delay the next piece of information.

## 6. Haptics [convention]

- Light impact: selection, an ordinary move.
- Medium impact: capture, placing something significant.
- Success / warning / error notifications: for exactly those outcomes.
- Sparingly. A phone that buzzes on every tap gets muted. Offer a setting.
- iOS does nothing in Low Power Mode; never rely on a haptic as the only signal.

## 7. Reduced motion [measured: platform accessibility]

Respect the system "reduce motion" setting: replace slides and scales with cross-fades or nothing, and drop particles and parallax. Essential information must never be conveyed by motion alone.

## 8. Auditing motion without seeing it

A screenshot cannot show motion, so audit it from code:

- Does every `Pressable` have a pressed style? (search for `pressed` in style callbacks)
- Do state changes use `Animated`, `LayoutAnimation` or a transition, or do they snap?
- Are durations within the table above? Search for `duration:`.
- Is `useNativeDriver: true` set wherever only transform and opacity are animated?
- Is there any haptic call at all?
- Does the result screen have a sequence, or does it just appear?

Report motion findings as "not verified visually" and say what the owner should feel for on the device.
