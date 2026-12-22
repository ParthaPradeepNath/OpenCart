# Motion review — admin dashboard

Scope: `frontend/src/admin/**` (components, dashboard features, charts) and the admin stylesheet.
Reviewed against the `better-motion` skill. Storefront motion is out of scope for this pass.

**Verification.** Code read for every animated state; browser walk with `prefers-reduced-motion: reduce`
emulated, a sheet opened and sampled mid-flight, and a menu closed by keyboard. Not verified: the
theme-switch smear (code-level only), drag under reduced motion (not exercised), and the `notch-toast`
library's own animations (third-party).

## Findings

### Gate motion behind the reduced-motion preference

| Severity | Location                                                                                                                                                                                                                                                                                      | Before                                                                                                                                                             | After                                                                                                                       | Why                                                                                                |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| HIGH     | `components/ui/sheet.tsx:104`, `features/dashboard/components/add-widget-drawer.tsx:219`, `features/dashboard/components/widget-strip.tsx:107`, `features/dashboard/components/ai-assistant.tsx:99`, `features/dashboard/components/widget-dnd.tsx:322`                                       | Motion components animate transforms with no gate. Measured: the products sheet travels 400 px → 0 with the preference on, identical to full motion.               | Wrap the admin root in `<MotionConfig reducedMotion="user">` and branch on `useReducedMotion()` where `filter` is animated. | Motion that ignores `prefers-reduced-motion`; users who set it still get full travel and scale.    |
| HIGH     | `styles/admin.css:362-373` (`animate-fade-in`, `animate-pop-in`, `animate-sheet-in-left/right`) used at `components/ui/dialog.tsx:17,20`, `components/ui/popover.tsx:23`, `components/ui/dropdown.tsx:23`, `components/layout/command-palette.tsx:47,50`, `components/layout/sidebar.tsx:444` | The global reduced-motion block in `src/styles/index.css` lists only `.animate-float`, `.animate-marquee` and `.animate-rise`, so these four classes keep running. | Add them to that block, or scope the keyframes behind `@media (prefers-reduced-motion: no-preference)`.                     | Same principle; CSS keyframes are outside `MotionConfig`, so the app-wide fix does not reach them. |

### Exits are shorter and smaller than enters

| Severity | Location                                                                                                                                                                        | Before                                                                                                     | After                                                                                                  | Why                                                                                      |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| MEDIUM   | `components/ui/dropdown.tsx:23`, `components/ui/popover.tsx:23`, `components/ui/dialog.tsx:20`, `components/layout/command-palette.tsx:50`, `components/layout/sidebar.tsx:444` | Enter is a keyframe; close unmounts instantly (verified: Escape leaves nothing mounted on the next frame). | Exit over 150 ms with `opacity → 0`, `y → -12px`, `blur(4px)`; keep a 0.99 scale exit for the palette. | Exits should be shorter and smaller than enters; a menu that vanishes reads as a glitch. |

### How often it is seen decides whether it moves

| Severity | Location                                                                    | Before                                                                                             | After                                                                                                                           | Why                                                                  |
| -------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| MEDIUM   | `components/ui/dropdown.tsx:23`, `components/layout/command-palette.tsx:50` | Both replay a 160 ms pop-in every open, and the palette is the most-used surface in the dashboard. | Skip the open animation; animate only the close. Keep the enter for infrequent surfaces (product, discount and content sheets). | A menu opened many times a day should not re-stage itself each time. |

### Suppress transitions on theme switch

| Severity | Location                                                                                        | Before                                                                            | After                                                                                                                    | Why                                                                               |
| -------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| MEDIUM   | `components/layout/topbar.tsx:74` plus the 37 `transition-colors` elements across the dashboard | Flipping `dark` retints every transitioned element at once, so the switch smears. | Apply `*,*::before,*::after{transition:none!important}`, force a style flush, change the theme, remove after two frames. | Color transitions plus an unsuppressed theme toggle is the documented smear case. |

### Springs take a duration and no bounce

| Severity | Location                                                                                                                                                                                                                                                      | Before                                                                           | After                                                                                                                              | Why                                                                                                |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| LOW      | `components/ui/sheet.tsx:17` (stiffness 340, damping 34, mass 0.9), `features/dashboard/components/widget-strip.tsx:115` (420/34), `features/dashboard/components/ai-assistant.tsx:140` (420/30), `features/dashboard/components/widget-dnd.tsx:327` (520/34) | Stiffness/damping springs, two of them underdamped enough to overshoot slightly. | `{ type: "spring", duration: 0.3, bounce: 0 }`, and `0.45` for the sheet. Set it once on `MotionConfig` and drop it from children. | Springs are written with a duration and no bounce; a color or opacity change never takes a spring. |

### Scale shrinks as the element grows

| Severity | Location                                                                                                              | Before                                                                  | After                                                      | Why                                                               |
| -------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------- |
| LOW      | `features/dashboard/components/widget-strip.tsx:112` (0.95), `features/dashboard/components/widget-dnd.tsx:323` (0.9) | Panel-sized tiles and the drag preview enter from a large scale change. | `0.98` for the tiles, `0.96` for the smaller drag preview. | A large surface scaling from 0.95 changes too much of the screen. |

### Stagger infrequent entrances by 100ms

| Severity | Location                                                                                                                                          | Before                                                              | After           | Why                                                           |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | --------------- | ------------------------------------------------------------- |
| LOW      | `features/dashboard/components/ai-assistant.tsx:107` (`staggerChildren: 0.055`), `features/dashboard/components/kpi-card.tsx:60` (`index * 45ms`) | Chunks land almost together, so the sequence reads as one movement. | `0.1` for both. | Sequence only communicates hierarchy when the gap is visible. |

### Scale from the trigger

| Severity | Location                        | Before                                                                               | After                                                           | Why                                                                          |
| -------- | ------------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| LOW      | `components/ui/dropdown.tsx:23` | Popup scales from its center; the popover next door already uses the Radix variable. | `origin-[var(--radix-dropdown-menu-content-transform-origin)]`. | A popup scaling from the center of the screen loses the link to its trigger. |

### Not findings

- `Button`'s `active:translate-y-px` press feedback is applied to every button, so it is a project convention the skill explicitly leaves alone. There is no `active:scale-95` anywhere.
- `.animate-rise` on dashboard cards is already gated, holds its hidden state in the `from` keyframe, and staggers with explicit delays.
- The ECharts wrappers gate their own loading and reveal motion with `useReducedMotion()`.
- No `transition-all`, no `will-change`, no `bounce` set above 0 in motion values, and hover states stay on `150ms` color transitions.

## Verdict

**Block** — one HIGH root cause (reduced motion) remains open; the rest are polish. Fixing the two
reduced-motion rows clears the block.
