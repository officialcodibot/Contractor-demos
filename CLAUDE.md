# Codibot Web Studio — contractor demo sites

Static site repo of mobile-first demo landing pages for US/UK home-service contractors
(roofers, plumbers, HVAC). Hosted on Netlify free tier; publish directory is the repo root.

## Stack (hard rules)

- Plain HTML, CSS and vanilla JS only. No frameworks, no npm, no build step, no bundlers.
- No external JS libraries. Max one Google Font per page (system font stack is fine too).
  A "font pairing" therefore means one Google Font + a system stack (e.g. display font for
  headings, system UI for body), or two system stacks.
- No stock photos of people. Use CSS / inline SVG for imagery and icons.
- `netlify.toml` at the root: `publish = "."`, no build command.

## Repo layout

- `/index.html` — Codibot Web Studio homepage (may be indexed).
- `/<business-slug>-<city-slug>/` — one folder per demo, each with its own
  `index.html`, `style.css`, `script.js`.
- Each demo is self-contained. **Never touch another client's folder unless asked.**
- **Never link demo folders from the homepage** (or from any other demo).

## Every demo must include

1. `<meta name="robots" content="noindex, nofollow">` in `<head>`.
2. A slim sticky top banner: "Preview concept prepared for [Business Name] — not the official website".
3. A sticky mobile bottom bar with **Call** (`tel:`) and **Text** (`sms:`) buttons.
4. Hero: headline, subheadline, CTA button "Get my instant estimate" (scrolls to the calculator).
5. Instant quote calculator (rules below).
6. Services.
7. Why choose us.
8. Google reviews: star rating, review count, up to 3 short review excerpts **provided by the user,
   quoted exactly**, attributed as first name + last initial.
9. Service areas: main city + nearby areas.
10. FAQ with exactly 4 items (use `<details>/<summary>`).
11. Footer with business details and "Demo by Codibot Web Studio".

## Quote calculator rules

- One question per step, 4–5 tap steps following the trade-specific list in "Design quality bar",
  big touch targets (min 48px), real `<button>`s.
- Shows a price **RANGE**, never a single exact price.
- Always show an "estimate only" note next to the range:
  - **Roofing:** "Estimate only — final price confirmed after a free inspection".
  - **HVAC and plumbing:** "Estimate only — final price confirmed after an on-site visit"
    (may name the business, e.g. "Final price confirmed once Golden has taken a look").
    These trades usually charge a call-out fee, so **never promise a free inspection,
    free visit or free call-out** for HVAC or plumbing unless the user says the client offers one.
- Then a lead form: name, phone, optional email, ZIP (US) / postcode (UK), best time to call.
  - Netlify Forms: `data-netlify="true"`, a **unique form name per client**
    (e.g. `quote-<business-slug>-<city-slug>`), honeypot field (`netlify-honeypot="bot-field"`).
  - Hidden inputs carry the calculator answers + estimate range into the submission.
  - Include `<input type="hidden" name="form-name" value="...">`.
- A "Text this estimate" button opening `sms:` with the estimate summary prefilled.
- **All price ranges live in one commented config object at the top of that demo's `script.js`.**
  No prices hard-coded anywhere else.

## Locale

- **US:** `$`, US spelling (color, center, licensed), "ZIP code", US phone format.
- **UK:** `£`, UK spelling (colour, centre, licenced/licensed as noun/verb), "postcode",
  and state "prices include VAT" next to estimates.

## Accessibility

- Real `<label>`s for every input, real `<button>`s for actions (no clickable divs).
- WCAG AA contrast (4.5:1 body text, 3:1 large text / UI).
- Visible focus styles, `lang` attribute, logical heading order, `aria-live` for calculator results.
- Respect `prefers-reduced-motion`.

## Content honesty (never break)

- **Never invent** licences, certifications, awards, years in business, guarantees, insurance claims,
  warranties or reviews. Use only facts the user provides; otherwise write neutral copy.
- Review excerpts must be quoted exactly as provided. Fictional/test demos must label reviews
  "Sample review".
- Rating and review count only as provided.

## Design quality bar (applies to every demo)

### 1. No two demos look alike
Before building, choose and **state** a design direction:
- **Palette** from the business's logo / van / photo colours the user describes; if none, a fitting
  trade palette. Check every text/background pair against WCAG AA.
- **Font pairing** (within the one-Google-Font rule above).
- **One hero layout**: split image/text · bold full-bleed type · card stack · calculator-first.
- Never reuse the previous demo's palette + font + hero combination. Check the **Design log** at
  the bottom of this file first, and add a row for every new or redesigned demo.

### 2. Trade-specific calculators (one question per step)
- **Roofing:** service → roof size → material → stories/pitch → urgency.
  (Services where material doesn't matter, e.g. gutters, may skip the material step.)
- **Plumbing:** job type (leak, blocked drain, water heater/boiler, bathroom, emergency) →
  property type → urgency → after-hours toggle.
- **HVAC:** service (AC repair, new system, furnace/boiler, tune-up plan) → home size →
  system age → urgency.
- **UK:** say *boiler*, never *furnace*; "postcode"; prices in £ and labelled "inc. VAT";
  UK spelling (storeys, colour, centre). US: "stories", "ZIP code", $.
- Every multiplier/price for these steps lives in the commented config object in `script.js`.

### 3. Local copy
- Mention real neighbourhoods/districts of the main city and nearby towns.
- Speak to local pain points (e.g. hail and spring storms in Texas, damp and heavy rain in the UK,
  frozen pipes in the Midwest, summer heat on AC units in the South).
- Pull the recurring themes from the real reviews the user pastes (punctual, tidy, fair price…)
  into headlines and selling points. When a selling point comes from a review, attribute or quote
  it exactly — don't turn a review into an invented guarantee.

### 4. Feel premium
- Progress bar in the calculator, smooth step transitions, animated price-range reveal.
- All motion off under `prefers-reduced-motion: reduce` (CSS and JS).
- Real buttons, generous spacing, crisp inline SVG icons (consistent stroke width).
- Price animations must not spam screen readers: animate an `aria-hidden` copy and put the final
  text in the `aria-live` region.

### 5. Trust
- Google rating badge (rating + count as provided) linking to the business's Google Maps URL
  provided by the user. If no URL is provided (fictional/sample demos), link to `#reviews` and
  leave an HTML comment `<!-- TODO: Google Maps URL -->`. Never guess a Maps URL.
- `LocalBusiness` JSON-LD (most specific subtype: `RoofingContractor`, `Plumber`, `HVACBusiness`)
  with name, phone, locality, `areaServed` and `openingHoursSpecification`, matching the visible
  page exactly. No `aggregateRating`/`review` in the schema (self-serving review markup).
- Clear opening hours and service area visible on the page. Hours only as provided by the user
  (fictional demos may use sample hours, since the whole business is labelled fictional).

### 6. Speed
- Total page weight (HTML + CSS + JS + fonts) under **200 KB**.
- No external JS. Load only the font weights used, with `display=swap`.
- Lighthouse mobile score **90+** (performance, accessibility, best practices).

### 7. Final review (before finishing every demo)
1. Review at 375px **twice**: once as a picky homeowner (is it clear, trustworthy, fast to a
   price, easy to call/text?), once as the business owner (does it sound like my business,
   are the leads useful, is anything wrong or over-promised?).
2. List **3 improvements**, apply them.
3. Report the design direction in **one line**, e.g.
   `Direction: <palette> · <font pairing> · <hero layout>`.

## Design checklist before committing

- Design at 375px first, then enhance with `min-width` media queries.
- Check every changed page at 375px width (no horizontal scroll, bottom bar doesn't cover content,
  calculator usable one-handed).
- Fast: inline SVG, no images where CSS will do, `defer` scripts, `font-display: swap`.

## Design log (check before choosing a direction; add a row per demo)

| Demo folder | Palette | Fonts | Hero layout |
|---|---|---|---|
| `sample-roofing-dallas` | Storm charcoal `#1c1f22` · brick red `#b3261e` · limestone `#f5f0e8` | Barlow Condensed 700 (headings) + system UI | Calculator-first |
| `leeds-and-district-roofing` | Van navy `#0f2747` · white `#ffffff` · warm amber `#f5a524` (ice `#eef3f9` sections) | Bricolage Grotesque 700 (headings) + system UI | Split text / illustration (SVG Leeds terraced rooftops in rain) |
| `one-way-roofing-owasso` | Truck black `#0c0c0d` · signal red `#d41f26` (bright `#ff5a5f` on black) · white `#ffffff` (steel `#f1f2f4` sections) | Archivo Black 400 (headings) + system UI | Bold full-bleed type (giant headline + edge-to-edge red "ROOFING" truck lettering band) |
| `promax-roofing-okc` | Evergreen `#0f3b32` · wheat gold `#e8b64c` · cream `#f7f2e7` (mint `#e3eee8` tints) | DM Serif Display 400 (headings) + system UI | Card stack (rotated review/rating cards beside the headline) |
| `golden-air-tulsa` | Deep charcoal `#16171a` · warm gold `#e8b23a` · icy blue `#9fd7f2` (ice tint `#ebf6fc` sections, cold-to-warm ice→gold gradient rules) | Sora 700 (headings, gold uppercase wordmark) + system UI | Calculator-first (headline + live calculator side by side on desktop, stacked on mobile) |
| `rotherplumb-rotherham` | Royal blue `#1d4ed8` · white `#ffffff` · fresh aqua `#5eead4` (deep teal `#0f766e` text, aqua tint `#e8fbf7` / blue tint `#eef3ff` sections, royal→aqua "water" gradient rules) | Unbounded 700 (headings, blue "JR" monogram badge) + system UI | Card stack (fanned "Ask for Lewis" / 5.0 rating / review cards over a water-ripple royal-blue hero with wave edge) + SVG bathroom before/after slider |
| `wolf-plumbing-omaha` | First LIGHT theme: snow white `#ffffff` / frost off-white `#f7f6f2` dominant · graphite `#1d1f22` type · copper-pipe accent `#b4531c` (deep `#a34515` text, tint `#fbefe6`; graphite footer only) | Space Grotesk 700 (headings, letter-spaced WOLF wordmark + geometric SVG wolf mark) + system UI | Centered type + copper "pipeline" (3 numbered steps strung along a pipe that thaws from frost to copper) |
| `champion-roofing-doncaster` | Light mist `#f2f5f7` / white + dawn-sky peach hero · Yorkshire slate `#26333f` · roof-tile red `#c0392b` (deep text `#a93226`, blush `#fdf0ec`, salmon `#ffb4a8` on slate) · WhatsApp green `#1e7e45` for WhatsApp buttons only | Outfit 800 (headings, text-only "Champion" wordmark with red roof rule) + system UI | Poster stack (centered headline on a dawn sky over a full-width SVG "one-day re-roof" scene: old vs new tiles, sun arc 9am → 5pm) |
| `aquagas-barnsley` | LIGHT van-white `#ffffff` dominant · deep navy `#0b2f6b` · "aqua" blue `#0a5cc2` · bold "gas" red `#d7141f` (deep `#b8101a` text, sky `#eef5fd` / blush `#fdeeee` tints, navy livery band) | Rubik 800 (headings + bold red "gas") + system UI (blue "aqua", body) — text wordmark only | Diagonal van-livery split (headline on the white van panel, then blue/red livery stripes sweeping into a navy band holding a "what's playing up?" service quick-pick; van back-door lettering panel on desktop) |
| `ad-heating-rotherham` | Warm charcoal `#1e1a17` dominant · polished copper `#d68a52` (sheen gradient, `#e8a06a` text on dark, `#8a4a1f` on cream) · cream `#f6eee1` / paper `#fffaf2` sections | Zilla Slab 700 (headings, slab wordmark + copper flame mark) + system UI | Data-plate split (headline beside a riveted copper "boiler data plate" of Richard's facts, copper pipe run with brass fittings and a valve underneath) + tank-to-combi SVG explainer |
| `sabre-heating-sheffield` | Van white `#ffffff` dominant · Sabre purple `#6526b0` (deep `#4a1a86`, lilac tint `#f4eefc`, `#c9b2f6` on ink) · deep ink navy `#11162e` (calculator, history card, footer) · tapered purple "sabre blade" rules | Saira 800 (headings + text-only wordmark: purple "Sabre", dark "Heating Ltd") + system UI | Question + three-way chooser over a "heating history" timeline (giant "Boiler, heat pump or full bathroom?" with New boiler / Heat pump / Bathroom tiles that jump into the calculator, beside an ink timeline: heating maintained for years → boiler replaced and moved → Mark C.'s exact quote) |
| `jubilee-gas-barnsley` | Friendly LIGHT theme: warm white `#fffaf2` / oat `#f6efe3` dominant · deep charcoal `#24211f` type and primary buttons · small logo-dot accents red `#d6362a` / green `#2b9a48` / blue `#2470d6` / orange `#f29100` (text shades `#b9271c` / `#1d7a3a` / `#1c5fbf` / `#a65400`; green `#1d7a3a` for WhatsApp buttons) | Fredoka 600 (headings, uppercase "JUBILEE / GAS SERVICES LTD" text wordmark with a row of four coloured dots) + system UI | Split headline + live "open till 8pm" day dial (an 8am→8pm arc whose hour markers are the logo's coloured dots, a hand that follows UK time, Mon–Sun strip) above an "Ask for Damon" card; four-colour segmented calculator progress |
| `east-midlands-gas` | Deep flame blue `#0b2a6f` dominant (night `#071c4d` hob/footer, `#1747b8` links/buttons, flame-light `#9cc0ff` on blue) · soft white `#f7f8fb` / white sections · brass gold `#d9ab52` (brushed brass gradient, `#7a5710` text on light, `#fbf4e4` tint) · WhatsApp green `#167d3f` for WhatsApp buttons only | Fraunces 700 (headings, text-only wordmark: brass letter-spaced "EAST MIDLANDS" over "Gas Services Ltd") + system UI | Range-cooker hob (headline above a brass-trimmed top-down four-burner hob; each burner is a button that lights a blue flame ring and jumps into the calculator; fascia with brass knobs + "Open 24 hours" pilot light) · brass gas-line progress bar with a flame tip |
| `mm-heating-batley` | Warm cream paper `#faf4e8` dominant (deeper cream `#f3e9d6` sections) · deep navy `#14213d` type, "why" band and footer · ember orange `#f07a2a` from the flame logo (navy text on ember buttons; deep ember `#b3410c` for text, `#ff9a52` on navy, tint `#fde6d3`) · WhatsApp green `#1a7f43` for WhatsApp buttons only | Instrument Serif 400 + italic (editorial headings, ember italic accents) + system UI; SVG round flame-over-radiator badge + serif "MM Heating" wordmark | Editorial front page (live dateline with UK-time open/closed badge, giant serif "New boiler fitted in *days*, not ~~weeks~~." with an ember strike, rotating logo seal + Andrew E. pull-quote, numbered "cover lines" from review themes, double-rule base) · radiator-fin progress bar that warms from cold grey to ember |
