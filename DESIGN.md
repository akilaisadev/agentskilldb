# AgentSkillDB (`agentskilldb.com`) — Nike × Dribbble Editorial Design System (`DESIGN.md`)

## 1. Visual Vernacular
- **Synthesis**: **Nike Editorial Commerce** (stark white/pitch-black alternating chapters, condensed athletic display typography, rationed Volt `#D8FF00` conversion energy, full-pill CTAs) fused with **Dribbble Gallery Craft** (media-first `aspect-[16/10]` shot frames, tactile pill filter bar, subtle creator footer, hover-reveal quick actions).

## 2. Semantic Color Tokens
| Role | Token | Value | Contrast |
|---|---|---|---|
| Primary Canvas | `--bg-canvas` | `#FFFFFF` | — |
| Gallery Surface | `--bg-surface` | `#F5F5F7` | — |
| Inverted Chapter / Dock | `--bg-obsidian` | `#111111` | — |
| Inverted Elevated | `--bg-obsidian-raised` | `#1C1D22` | — |
| Primary Ink | `--text-primary` | `#111111` | 18.8:1 on `#FFFFFF` |
| Muted Ink | `--text-muted` | `#52525B` | 7.5:1 on `#FFFFFF` |
| Inverted Ink | `--text-inverse` | `#FFFFFF` | 18.8:1 on `#111111` |
| Signal Volt Accent | `--accent-volt` | `#D8FF00` | 16.4:1 with `#111111` ink |
| Hairline Border | `--border-hairline` | `#E4E4E7` | Subtle architectural divider |

## 3. Typography
- **Display**: `Barlow Condensed` (700/800, tight `-0.02em` tracking, uppercase campaign statements)
- **Body / UI**: `Plus Jakarta Sans` (400/500/600/700, `<= 65ch` prose measure)
- **Technical / CLI**: `JetBrains Mono`

## 4. Geometry & Motion
- **Geometry**: `rounded-2xl` (`16px`) shot frames & specimen dock; `rounded-full` (`9999px`) Nike/Dribbble pill buttons and filter tabs.
- **Motion**: Spring-based `layoutId` pill morphing, 3D perspective pointer tilt on the featured drop dock, scroll-linked progress hairline, hover-reveal shot overlays, all guarded by `<MotionConfig reducedMotion="user">`.
