# SkillPilot design system

Mobile-first training app for shop staff on a cheap Android phone. WhatsApp-like chat, Roman Urdu left to right, large tap targets. Generated with `ui-ux-pro-max` on 12 Dec 2026, then locked against the build rules. The screens themselves are Roman Urdu only; Urdu script is not a language of the interface.

## How this file was chosen

Search (the query from the build instructions):

```bash
python3 .cursor/skills/ui-ux-pro-max/scripts/search.py "employee training retail chat mobile" --design-system -p "SkillPilot" -f markdown
```

That run recommended Swiss minimalism, messenger blue `#2563EB`, and Rubik / Nunito Sans, with an ecommerce mood. A narrower retry (`workplace training mobile app`) recommended claymorphism, indigo `#4F46E5` plus orange, and Inter / Playfair Display.

Both are off for this product. A generic blue SaaS skin looks like a template. Clay shadows and a display serif fight readability on a cheap phone. The build rules win when they disagree: cheap-Android readability and big tap targets first. The interface is Roman Urdu, left to right, in Hind. Urdu script is not a language of the screens. If a shop rule is stored in Urdu script, that quote still uses **Noto Nastaliq Urdu**.

The palette below is the one already on every screen (indigo, haldi, cotton, mehndi). It stays.

## Colour

| Role | Token | Hex | Use |
|---|---|---|---|
| Primary | `--color-indigo` | `#23306E` | Headers, primary buttons, links |
| Primary pressed | `--color-indigo-deep` | `#172152` | Header depth, pressed primary |
| Primary soft | `--color-indigo-soft` | `#E4E7F3` | Active tab pill, info notes |
| Accent | `--color-haldi` | `#E3A21A` | Focus ring, "needs your approval", mid scores |
| Accent soft | `--color-haldi-soft` | `#FBEFD2` | Sample-data badge, decision cards |
| Background | `--color-cotton` | `#F4F6F3` | Page background |
| Surface | `--color-bubble-ai` | `#FFFFFF` | Cards, AI chat bubbles |
| Employee bubble | `--color-bubble-me` | `#DFE7D6` | Employee chat bubbles |
| Text | `--color-ink` | `#1B1E2C` | Body text |
| Muted text | `--color-muted` | `#5B6072` | Secondary text (still above 4.5:1 on white and cotton) |
| Line | `--color-line` | `#D9DDE3` | Borders |
| Success | `--color-mehndi` | `#2F7A4E` | Ready, high scores |
| Success soft | `--color-mehndi-soft` | `#E1EFE6` | Success backgrounds |
| Danger | `--color-lal` | `#B3261E` | Errors, policy violations, low scores |
| Danger soft | `--color-lal-soft` | `#F8E3E1` | Error notes |

Light mode is the default. A header button switches the whole site to night mode (`html.night`), which remaps the surface tokens and keeps indigo buttons dark so white labels stay readable.

Score meaning is never colour alone. Every bar prints the number (`72/100`, `55%`) next to the fill. Green / haldi / red only reinforce the same threshold: 75 and above, 50–74, below 50.

## Type

| Script | Face | Rules |
|---|---|---|
| Urdu | Noto Nastaliq Urdu | `dir="rtl"`, class `urdu`, line-height 2.2 so descenders do not collide |
| Latin and Roman Urdu | Hind | 17px body, 16px minimum in fields and buttons |

Do not swap Urdu to Rubik, Nunito, Inter, or Playfair.

## Layout

- Phone column, max width 480px, centred.
- Bottom nav for owner and employee. Chat is full screen, outside that shell, like a messaging app.
- Spacing on an 8px rhythm. Primary controls are at least 48px tall (`min-h-12`). Nothing tappable is under 44px (`min-h-11`).
- Safe area: the bottom nav uses `pb-[env(safe-area-inset-bottom)]`. Main content has `pb-28` so the nav does not cover it.
- One decorative device: the ajrak band on indigo headers. Do not add more patterns.

## Chat, mic, scores

- AI bubbles left, white, tail on the top-left. Employee bubbles right, `--color-bubble-me`.
- Hold-to-talk is a round control at least 48px, with an accessible name. Text send replaces it when the field has text.
- Scores are a labelled number plus horizontal bars (`role="meter"`). Do not use a radar or waffle chart. Shop staff need the exact figure, and the rubric has few criteria.

## Interaction

- Pointer cursor on links, buttons, and radio/tab controls. Disabled controls use `not-allowed` and reduced opacity.
- Focus ring is 3px haldi, `outline-offset: 2px`, via `:focus-visible`.
- `prefers-reduced-motion: reduce` cuts animation to near zero. The recording pulse and typing dots must honour that.
- No emoji as icons. Icons are inline SVG, `aria-hidden` when the control already has a name.
- Forms keep the typed value and show the error under the field. Toasts are `aria-live="polite"`.

## Pre-delivery checklist

- [x] No emoji icons
- [x] `cursor: pointer` on clickable elements
- [x] Body text contrast at least 4.5:1 on cotton and white
- [x] Visible keyboard focus
- [x] Reduced motion respected
- [x] Tap targets at least 44px (primary buttons 48px)
- [x] Roman Urdu, left to right, in Hind. Urdu script is not an interface language
- [x] Sample data badge on seeded content
- [x] Score bars labelled with the number, not colour alone
