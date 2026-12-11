# SkillPilot design system

Mobile-first training app for shop staff on a cheap Android phone. WhatsApp-like chat, large tap targets. The screens open in English, left to right. A header control switches every menu and label into Urdu script (Nastaliq, right to left). Generated with `ui-ux-pro-max` on 12 Dec 2026, then locked against the build rules.

## How this file was chosen

Search (the query from the build instructions):

```bash
python3 .cursor/skills/ui-ux-pro-max/scripts/search.py "employee training retail chat mobile" --design-system -p "SkillPilot" -f markdown
```

That run recommended Swiss minimalism, messenger blue `#2563EB`, and Rubik / Nunito Sans, with an ecommerce mood. A narrower retry (`workplace training mobile app`) recommended claymorphism, indigo `#4F46E5` plus orange, and Inter / Playfair Display.

Both are off for this product. A generic blue SaaS skin looks like a template. Clay shadows and a display serif fight readability on a cheap phone. The build rules win when they disagree: cheap-Android readability and big tap targets first. English uses Hind, left to right. Urdu uses **Noto Nastaliq Urdu**, right to left.

The screens follow a frontline training home: a dark banner, then today’s session, then the rest of the list. Paper background, near-black text, and one madder accent on the button that starts the work. The token is still named `indigo` so existing buttons pick up the accent without a second palette.

## Colour

| Role | Token | Hex | Use |
|---|---|---|---|
| Accent | `--color-indigo` | `#7A2E2A` | The button that starts today’s practice, and text links |
| Accent pressed | `--color-indigo-deep` | `#5E221F` | Pressed accent |
| Accent soft | `--color-indigo-soft` | `#F6EBE9` | Quiet notes on the accent |
| Background | `--color-cotton` | `#F3EFE6` | Page background |
| Surface | `--color-surface` | `#FFFCF7` | Cards, header |
| Employee bubble | `--color-bubble-me` | `#DFE7D6` | Employee chat bubbles |
| Text | `--color-ink` | `#1C1917` | Body text, selected controls, progress |
| Muted text | `--color-muted` | `#5E584E` | Secondary text |
| Line | `--color-line` | `#E3DCD0` | Borders |
| Success | `--color-mehndi` | `#2F7A4E` | Ready, high scores |
| Success soft | `--color-mehndi-soft` | `#E1EFE6` | Success backgrounds |
| Danger | `--color-lal` | `#B3261E` | Errors, policy violations, low scores |
| Danger soft | `--color-lal-soft` | `#F8E3E1` | Error notes |
| Banner | fixed `#1C1917` / `#F3EFE6` | | Does not flip in night mode |

`--color-haldi` is the same madder as the accent, so old gold classes do not bring a second colour back. Sample badges and “needs you” marks use ink and line, not a wash.

Light mode is the default. A header button switches the whole site to night mode (`html.night`), which remaps paper, ink, and lines. The accent button stays madder with white type. The banner stays the same dark block.

Score meaning is never colour alone. Every bar prints the number next to the fill. Green, ink, and red mark 75 and above, 50–74, and below 50.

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
- One decorative device: the cloth mark and the short band, only on the banner and the score. Headers are paper with a hairline.

## Chat, mic, scores

- AI bubbles left, white, tail on the top-left. Employee bubbles right, `--color-bubble-me`.
- Hold-to-talk is a round control at least 48px, with an accessible name. Text send replaces it when the field has text.
- Scores are a labelled number plus horizontal bars (`role="meter"`). Do not use a radar or waffle chart. Shop staff need the exact figure, and the rubric has few criteria.

## Interaction

- Pointer cursor on links, buttons, and radio/tab controls. Disabled controls use `not-allowed` and reduced opacity.
- Focus ring is 3px madder (`#7A2E2A`), `outline-offset: 2px`, via `:focus-visible`.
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
- [x] English by default. Urdu toggle uses Nastaliq and right to left
- [x] Sample data badge on seeded content
- [x] Score bars labelled with the number, not colour alone
