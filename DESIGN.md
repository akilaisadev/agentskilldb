# AgentSkillDB — Design System

Reference study (scraped and measured in-browser): Apple (SF Pro Text, 17px body, 80px/-0.015em display, 600 weight, pill CTAs, #f5f5f7 surfaces), Linear (Inter Variable, 44px/-0.01em display at 590 weight, 1px hairlines, one accent), Google (Google Sans, tonal surfaces, large radii), Vercel (monochrome, hairline borders, near-zero shadow). Common thread: one typeface, tight display tracking, sentence case, hairlines instead of shadows, a single accent used only for the primary action.

## Principles
1. **One idea per section.** A headline, one sentence, one action.
2. **One accent.** Blue marks the primary action and focus. Everything else is neutral.
3. **Hairlines over shadows.** Separate with space, surface tone and 1px borders. Shadow only on hover and on modals.
4. **Sentence case.** No ALL-CAPS labels, no condensed display face, no highlighted single words in headings.
5. **Dark is for code.** The install dock and command windows are the only dark surfaces; they read as product, not decoration.

## Tokens (CSS variables in `src/index.css`)
| Role | Token | Value | Contrast |
|---|---|---|---|
| Canvas | `--bg-canvas` | `#FFFFFF` | — |
| Surface | `--bg-surface` | `#F5F5F7` | — |
| Ink | `--text-primary` | `#1D1D1F` | 16.8:1 on canvas |
| Muted ink | `--text-muted` | `#6E6E73` | 5.0:1 on canvas |
| Accent | `--accent` | `#0071E3` | 4.6:1 with white text |
| Accent hover | `--accent-hover` | `#0077ED` | — |
| Accent on dark | `--accent-on-dark` | `#2997FF` | 6.4:1 on `#1D1D1F` |
| Inverse surface | `--bg-inverse` | `#1D1D1F` | code windows only |
| Inverse raised | `--bg-inverse-raised` | `#2C2C2E` | — |
| Hairline | `--border-hairline` | `#E5E5EA` | decorative |
| Danger | — | `#D70015` | 5.9:1 on white |

## Typography
- **UI and display:** Inter (400/500/600). Display = same family, weight 600, tracking `-0.03em`, line-height 1.05–1.15.
- **Code:** JetBrains Mono (400/500).
- Body 16–20px, measure ≤ 60ch. Hero 44→72px responsive.

## Shape, space, motion
- Radii: controls 12px, cards 20px, modals/dock 28px, primary CTAs full pill.
- Spacing rhythm 4/8px; section padding 64/96px.
- Motion: short fades and a hover shadow only. No tilt, no spotlight, no scroll-triggered theatre. All motion respects `prefers-reduced-motion`.
- Touch targets ≥ 40px (44px for primary actions).
