---
name: Furry Fediverse
description: A cosy, community-run doorway to the furry corner of the social web.
colors:
  ground: "#12374a"
  surface: "#103345"
  surface-high: "#245a75"
  surface-band: "#235670"
  deep: "#0d2a39"
  scrim: "#0a212d"
  art-tint: "#24546c"
  ink: "#12374a"
  teal: "#31dcb2"
  teal-pressed: "#28c4a0"
  header-teal: "#005458"
  white: "#ffffff"
typography:
  display:
    fontFamily: "Space Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3.75rem"
    fontWeight: 700
    lineHeight: 1
  headline:
    fontFamily: "Space Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.333
  title:
    fontFamily: "Space Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.375
  body:
    fontFamily: "ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.43
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  xl: "12px"
  full: "9999px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "20px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.teal}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "12px 24px"
  button-primary-hover:
    backgroundColor: "{colors.teal-pressed}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.white}"
    rounded: "{rounded.xl}"
    padding: "20px"
  popover:
    backgroundColor: "{colors.deep}"
    textColor: "{colors.white}"
    rounded: "{rounded.lg}"
    padding: "12px"
  breadcrumb:
    backgroundColor: "{colors.teal}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
---

# Design System: Furry Fediverse

Sources: the brand guide by Kilcat (2023/02) for logo and colour, and the
site itself for everything else. The guide leaves its hex fields blank, so the
values here were sampled from its pages; teal is also confirmed by the logo SVG.
Site tokens live in `@theme` in `src/styles/global.css`.

## Overview

**Creative North Star: "Night in the Grove"**

The site is a painted forest after dusk. Commissioned art by Withelias runs
behind every page, pulled into the brand's dark blue. Solid cards sit on top of
it like lit signs, and teal marks the things you can act on.

The logo is a cat-eared figure hugging a globe. The interface should feel the
same way: soft corners, plain words, furry emojis in small doses. It should read
as something a community made for itself.

**Key Characteristics:**
- Dark blue everywhere, one teal accent
- Artwork behind the page, never behind small text at full brightness
- Solid, gently rounded cards
- Space Grotesk headings over system body text

## Colors

Dark blue carries the page, white carries the text, teal carries the action.

### Primary
- **Teal** (#31dcb2): primary buttons, links, active tabs, breadcrumbs, focus
  rings, and the globe in the full-colour logo. Text on teal is always Ink.
- **Teal Pressed** (#28c4a0): hover state of teal buttons.

### Neutral
- **Dark Blue / Ground** (#12374a): the brand's main colour. Scrim over the art
  and base for every other blue. Also used as Ink on teal.
- **Surface** (#103345): cards, panels, dialogs, tables.
- **Surface High** (#245a75) and **Surface Band** (#235670): placeholders where
  a server thumbnail or profile header is missing.
- **Deep** (#0d2a39): footer and hint popovers. Popovers use the `popover` token,
  which has the same value.
- **Scrim** (#0a212d, 50%): the homepage panel.
- **White** (#ffffff): text. Use 100% for headings, 80% for body, 60 to 70% for
  secondary text.

### Brand secondary (not used on the site yet)
- **Yellow** (#e3dd06), **Pink** (#ff8799), **Red** (#cd2824). The guide says to
  use these sparingly, and more freely in marketing material.

### Named Rules
**The 60 Rule.** White text never goes below 60% opacity. At 60% it reaches
4.7:1 on the brightest part of the art and 5.8:1 on a card; at 50% it fails.

**The Capped Art Rule.** Background art is multiplied with `art-tint` and covered
with 45% Ground, so white in the painting lands at about #1c475d. Change
the tint only after re-checking the 60 Rule.

## Typography

**Display Font:** Space Grotesk, self-hosted, matched by eye to the headings in
the brand guide (its text is outlined, so the font name is not recorded there).
**Body Font:** the visitor's system sans.

The guide sets its running text in what looks like Space Mono. The site does not
use it; long text reads better in a proportional face. The logotype is artwork,
so never retype it in a font.

### Hierarchy
- **Display** (700, 36px phone / 60px desktop, 1.0): homepage welcome only.
- **Headline** (700, 24px, or 30px on admin and account pages): page titles.
- **Title** (700, 18 to 20px): cards and sections. Card titles take two lines.
- **Body** (400, 16px): running text, kept under about 75 characters.
- **Label** (500, 14px): form labels, tabs, filters. Metadata uses 12px.

## Layout

Pages use 8px side padding on phones, 20px from 768px, 240px from 1024px and
320px from 1536px. The wide gutters show the art and hold first-visit hints.
Card grids go from one to two columns at 768px and three at 1280px, with 20px
gaps. Wide admin tables scroll sideways and keep the action column pinned.

## Elevation & Depth

Depth comes from solid cards on painted art, plus a 10% white border. Cards
have no shadow. Only things that float get one.

### Shadow Vocabulary
- **Floating** (Tailwind `shadow-xl`): hints in the gutter and menus.

## Shapes

Corners are gently rounded: 12px for cards and panels, 8px for buttons and
inputs, 6px for breadcrumbs and server cards, 4px for square tags, full for avatars
and pills. The homepage panel follows the same rule as every other page.

## Components

### Buttons
Friendly and plain.
- **Primary:** teal fill, Ink text, 600 weight, 8px corners, 12px by 24px.
  Hover goes to Teal Pressed.
- **Secondary:** 5 to 10% white fill with a 20% white border. Hover brightens.
- **Focus:** 2px teal outline with a 2px offset. **Disabled:** 40 to 50% opacity.

### Cards
Solid Surface, 10% white border, 12px corners, 16 to 24px padding. Clickable
cards turn their border teal on hover.

### Inputs
5% white fill, 20% white border, 8px corners, 12px by 16px. Focus turns the
border and a 1px ring teal. Placeholders are 60% white.

### Tabs
A 12px-corner tray with teal for the active tab. On phones the tabs share the
width equally and labels may wrap.

### Hints
One-time notes on a first visit: Deep fill, 40% teal border. They float in the
gutter when there is one. Otherwise they open inside the card, push content
down, and close with "Got it".

### Furry emojis
volpeon's neofox, gphn and drgn, unmodified (CC BY-NC-SA 4.0). Use them at 24px
or larger; below that the faces cannot be told apart.

### Logo
- **Full colour** (white with a teal globe): only on Dark Blue, when the logo is
  the main focus.
- **Monochrome:** on images or other colours, and where the logo is not the
  focus, such as a website header.
- **Logomark:** favicon, app icon and very small sizes.
- **Clear space:** one arm-width above and below, two on each side. The supplied
  files already include it.

Known gap: the site header shows the full-colour logo on Header Teal (#005458),
which the guide does not allow. Header Teal is not a brand colour either.

## Do's and Don'ts

### Do:
- **Do** put small or dense text on a solid Surface card.
- **Do** show fediverse handles in full, as `@name@server`.
- **Do** keep teal for things people can act on, plus one highlighted phrase in a
  heading.
- **Do** credit Withelias, volpeon and Space Grotesk on the attributions page.

### Don't:
- **Don't** use white text below 60% opacity.
- **Don't** put a solid column between the art and the cards.
- **Don't** skew, stretch, shade or recolour the logo, or place it on mid grey.
- **Don't** write colour values in components. Add or use a token.
- **Don't** hide content or buttons outside the screen on phones without a way to
  reach them.
