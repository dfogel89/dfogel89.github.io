# Implementing it in React Native / Expo

How the principles turn into code in these apps. The apps are Expo (SDK 54, React Native 0.81), tested in Expo Go and shipped over-the-air where possible, so **a change that needs a new native build costs far more than one that does not**. Always say which kind a recommendation is.

| Change | Ships over the air? |
|---|---|
| Colours, spacing, sizes, radii, layout, copy | Yes |
| Core `Animated`, `LayoutAnimation`, `Pressable` states | Yes |
| Fonts loaded at runtime with `useFonts` (font file bundled as an asset) | Yes, if `expo-font` is already in the native build; adding the package for the first time is a native change |
| PNG assets generated and bundled | Yes |
| New native module (`expo-haptics`, `react-native-svg`, `expo-linear-gradient`, `react-native-reanimated`) | No, unless it is already in the build. Check `package.json` first |

Check the project's `AGENTS.md` and the playbook before adding any dependency; several apps deliberately avoid native additions.

## 1. Tokens: one file, no literals in components

The single most valuable structural change in an app that has grown by hand is to move every visual constant into one module and delete the literals. It is what makes every later design change a one-line edit.

```ts
// theme.ts (shape only; values come from palette.js and the scales in this skill)
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { sm: 6, md: 12, lg: 20, pill: 999 } as const;
export const type = {
  display: { fontSize: 32, lineHeight: 38, fontWeight: '700' },
  title:   { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  heading: { fontSize: 17, lineHeight: 24, fontWeight: '700' },
  body:    { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  small:   { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500' },
} as const;
export const hit = 44;
```

- Colours stay in the app's existing palette object where there is one. Respect its structure (some apps switch palettes at runtime by mutating a shared object, so colours must be read at render time, not at module level).
- Migrate **one kind of value at a time** (all font sizes, then all radii, then spacing), verifying between each. A mixed change is impossible to review when you cannot see the result.
- Snap, do not redesign, on the first pass: 13.5 → 13, 11.5 → 12, 9 → 8, 10 → 12 or 8 by context. Then look.
- After migrating, `token-audit.js` should show the budgets met, and a grep for numeric literals in `fontSize:` / `borderRadius:` should come back near empty.

## 2. Shared components

Build these once per app (or once for all apps) and use them everywhere. Most inconsistency comes from re-implementing them inline.

- `Button` with `variant: 'primary' | 'secondary' | 'tertiary' | 'danger'`, fixed height, pressed and disabled states, `numberOfLines={1}`.
- `Text` wrappers per type role, so nobody writes a raw `fontSize`.
- `Card` / `Panel`, `Row`, `Screen` (safe area, page margin, background), `Sheet`, `Dialog`.
- `IconButton` that enforces a 44pt hit area.

## 3. Pressed states

```tsx
<Pressable
  onPress={onPress}
  hitSlop={8}
  style={({ pressed }) => [styles.btn, pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] }]}
/>
```

- Android: `android_ripple={{ color: ... }}` gives native feedback; the container needs `overflow: 'hidden'` for a rounded ripple.
- Nested `Pressable`s both fire unless the inner one stops propagation.
- `hitSlop` extends the touch area but is clipped by a parent with `overflow: 'hidden'`.

## 4. Shadows and elevation

Shadows are the main place iOS and Android differ.

- **`boxShadow`** (CSS-like string or array) works on the New Architecture only: React Native 0.76+, and outset shadows need Android 9+. Check whether the app runs the New Architecture before using it.
- **Legacy props**: `shadowColor`, `shadowOffset`, `shadowOpacity`, `shadowRadius` are iOS-only (only `shadowColor` reaches Android). **`elevation`** is Android-only, gives a fixed-style shadow and also changes z-order.
- A safe cross-platform pattern:

```ts
const raised = Platform.select({
  ios: { shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
  android: { elevation: 2 },
  default: { boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }, // web
});
```

- A shadow needs a background colour on the same view, and is clipped by `overflow: 'hidden'` on that view (wrap: outer view carries the shadow, inner view clips).
- Given the differences, the most robust depth cue in these apps is **shade difference plus a hairline**, with shadows reserved for floating layers. A 1 to 2px darker bottom border makes a convincing raised button on every platform with no shadow at all.

## 5. Type

- System font by default: omit `fontFamily`. Do not hardcode `"serif"` or `"Georgia"` without checking both platforms: Android's `serif` is Noto Serif, iOS has Georgia, and they look different.
- Custom fonts: `@expo-google-fonts/<family>` plus `useFonts`, holding the splash screen until loaded. Each weight is its own font family name in React Native; `fontWeight: '700'` on a custom family without the bold file loaded gives synthesised bold on iOS and nothing on Android. Use the specific family (`Inter_700Bold`) instead of `fontWeight`.
- Always set `lineHeight` with `fontSize` on multi-line text.
- `fontVariant: ['tabular-nums']` for clocks and scores.
- `allowFontScaling` stays on; use `maxFontSizeMultiplier={1.3}` on fixed-layout game chrome.
- `letterSpacing` is in points, not em: +0.5 to +1 on 11 to 12px caps labels.
- `textTransform: 'uppercase'` rather than typing capitals, so the copy stays editable.
- `includeFontPadding: false` on Android when text must centre vertically in a small box.

## 6. Layout

- Wrap screens in the safe-area view the app already uses; absolutely positioned children need `useSafeAreaInsets()` offsets.
- A row of fixed-width children will not shrink. Derive sizes from `useWindowDimensions` or `onLayout`, clamped at the design size. (The playbook documents this failure at length.)
- Cap content width on tablets and web: `maxWidth: 480, alignSelf: 'center', width: '100%'`.
- `gap` works on flex containers in current React Native; prefer it to per-child margins.
- For "content centred when short, scrolls when tall": `ScrollView` with `contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}`.
- Anchoring a primary action to the bottom: a flex column with the content in `flex: 1` and the action after it.

## 7. Motion

- Core `Animated` with `useNativeDriver: true` handles opacity and transforms (non-layout properties) off the JS thread. Layout properties cannot use the native driver.
- `LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut)` before a state change animates the resulting layout change cheaply. On Android under the old architecture it must be enabled once via `UIManager.setLayoutAnimationEnabledExperimental`.
- `Easing.bezier(0.2, 0, 0, 1)` is the general ease-out; `Animated.spring` with modest tension for objects landing.
- Remount-to-replay: key an animated element on the event id so each new event restarts the animation.
- `AccessibilityInfo.isReduceMotionEnabled()` to honour the system setting.
- Haptics need `expo-haptics` (native). Where it is not installed, core `Vibration.vibrate(10)` is available but coarse on iOS.

## 8. Colour in code

- No colour literals in components. Every colour is a named role.
- Translucent overlays (`rgba`) are computed from tokens, not typed, so they follow the theme.
- Derive ink from the actual background when the background varies (the apps' `sqInk` helper is the pattern).
- Status bar style and the Android navigation bar colour follow the theme.

## 9. Seeing your work

- `npx expo export --platform web --output-dir <dir>` then `node scripts/shoot.js --serve <dir>` renders the app in a headless browser and measures it. `npx expo start --web` works too when a live server is wanted.
- Web differs from the phone in fonts, shadows, safe areas, the keyboard and anything native. Use it for layout, colour, hierarchy and spacing; flag the rest for the device.
- Screens behind a network call (a lobby that needs the realtime database) may not render in a sandbox. Reach them through an offline path (play the computer, a replay, a seeded state) or say they were not seen.
- To drive past the home screen, pass `--do "fill:input=Sam; click:Play computer; wait:800"` to `shoot.js`.
- Every proposed visual change is shown to the owner as a **before/after mockup image** before it is built into an app (a playbook rule). Make the "after" by rendering a small HTML mock with the proposed tokens, or by applying the change on a branch and screenshotting the web export.
