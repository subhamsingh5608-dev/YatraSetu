# YatraSetu Design Guidelines — "Open Road" v4

Reference: a clean travel-app style (white canvas, black pill actions, grey chips, large rounded photo cards with frosted info panels). Colours and type follow that reference; nothing is taken from the Stitch export.

## Principles
1. **Photos lead.** Every depot, route, stop and bus has an image. Imagery carries the first impression, text carries the facts.
2. **Quiet chrome.** White ground, grey chips, one black primary action per screen.
3. **Honest data.** Every time, number and association has a status chip.

## Colour
White #FFFFFF · Soft grey #F3F4F6 · Chip grey #ECEDF0 · Ink #0E0E10 · Ink-2 #6B6E76 · Blue #1D6BE0 (verified/scheduled, links) · Amber #E8780C (terminals, caution; soft #FDEBD8) · Green #1F9D55 (live only) · Rose #E0364E (saved heart). Photo overlays: 18% black top, 62% black bottom. High-contrast mode deepens blue and borders.

## Type
Instrument Sans (variable), Hind for Devanagari. Sizes 12 / 13.5 / 15 / 17 / 23 / 30. Weights 500–700, tight tracking (-0.025em) on headings.

## Shape and depth
Radii: chips 11, cards 24, image cards 30, hero 34 bottom, sheets 30, buttons and pills 999. Shadows are soft and low (`0 1px 2px` + `0 6px 20px`, 5–7% ink). Spacing 4pt grid, 20px gutters.

## Components
- **Image card:** full-bleed photo, white pill badge top-right, frosted glass info panel bottom (blurred dark glass, white text, glass tags).
- **Hero:** 300px photo, rounded bottom, floating circular glass back and heart buttons.
- **Buttons:** black pill primary; grey pill secondary; circular grey icon buttons.
- **Chips:** grey rounded-rect tags; status chips are tinted pills with a line icon.
- **Route badge:** black rounded plate, white bold number (white plate on photos).
- **Dock:** floating white glass pill, active tab filled black.
- **Timeline:** line with ring nodes; terminals and depots filled amber.
- **Icons:** Lucide line icons, 18–26px, 1.5–2px stroke.

## Status system
LIVE (green, pulsing, never shown in the prototype) · SCHEDULED (blue, clock) · UNVERIFIED (amber, "?") · UNAVAILABLE (grey ring). Scheduled times are never shown as live arrivals.

## Imagery
Photos come from the Stitch design file (`app/public/img`). They look AI-generated and are labelled "Illustrative photo". Replace with licensed or self-shot photos before publishing the case study.

## Motion
Push 260 ms, sheet 240 ms, press scale 98.5%. Reduced-motion toggle removes all but fades.
