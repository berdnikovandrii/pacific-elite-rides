# Design: Pacific Elite Rides

The locked system for pacificeliterides.com. Every design skill (Hallmark, Unslop and any other) reads this first, and every page shares it. Do not deal a new theme, palette or font pairing: change this file on purpose, with the owner's yes, or not at all.

## System
- Genre: atmospheric (quiet luxury, night-time black with gold accents)
- Shape of the first page: full-bleed photo hero, then short sections on black
- Theme: custom (vibe: "black car at night, gold trim, calm, exact")
- Posture: confident and plain; prices stated up front; no hype

## Tokens
`css/style.css` `:root` is the source of truth. Use these names; do not add new colours or fonts.
```css
:root {
  /* paper (backgrounds) */
  --black: #080808;  --black-soft: #0f0f0f;  --black-card: #141414;  --black-border: #1e1e1e;
  /* ink */
  --white: #F8F4EE;  --white-soft: #C8C2B8;  --gray: #8C857C;
  /* accent: gold, for one focal element per view, prices, rules and active states */
  --gold: #C9A84C;  --gold-light: #E2C47A;  --gold-dark: #9A7830;
  --gold-line: rgba(201,164,74,.20);  --gold-faint: rgba(201,164,74,.09);
  /* type */
  --font-head: 'Playfair Display', Georgia, serif;   /* headings; italic 400 for gold sub-lines */
  --font-body: 'Inter', system-ui, -apple-system, sans-serif;
  /* shape */
  --radius-sm: 6px;  --radius: 12px;  --radius-lg: 20px;
  --ease: cubic-bezier(0.4, 0, 0.2, 1);
}
```

## Controls
- Buttons: `.btn .btn-primary` (gold fill, black text) for the one main action (Book); `.btn-outline` for the phone. No other button styles.
- Headings: Playfair 700, sentence case; one word or phrase may be `<em class="gold">` italic gold.
- Labels: Inter 11px, uppercase, letter-spacing 2.5px, gold, with a short gold rule before.
- Icons: thin line icons (`.ico`, stroke 1.5), never emoji.
- Photos: our own Escalade / Suburban / Sprinter photos only; no plates, no TCP number, no faces without consent.

## House rules (content and code)
- Plain HTML, CSS and vanilla JS on GitHub Pages. No React, no Tailwind, no build step.
- Every visible text exists in English and Spanish: `<span class="lang-en">…</span><span class="lang-es">…</span>`.
- After any CSS or JS change run `./bump-assets.sh`.
- Mobile first: most visitors are on a phone. The bottom bar (Call · Text · Quote) stays.
- Motion: subtle only. No scroll-driven video hero (tried and rejected 20.12.2026), no cursor-only effects that phones never see.
- Copy: no "best" or "#1"; prices only from the CRM price table; "Black Escalade or similar"; never imply a partnership with hotels, LEGOLAND or airports.
- New pages and new copy go to the owner for a yes before publishing.
