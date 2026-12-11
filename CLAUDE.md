# Codibot Web Studio — contractor demo sites

Static site repo of mobile-first demo landing pages for US/UK home-service contractors
(roofers, plumbers, HVAC). Hosted on Netlify free tier; publish directory is the repo root.

## Stack (hard rules)

- Plain HTML, CSS and vanilla JS only. No frameworks, no npm, no build step, no bundlers.
- No external JS libraries. Max one Google Font per page (system font stack is fine too).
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

- 3–4 tap steps, one question per step, big touch targets (min 48px), real `<button>`s.
- Shows a price **RANGE**, never a single exact price.
- Always show: "Estimate only — final price confirmed after a free inspection".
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

## Design checklist before committing

- Design at 375px first, then enhance with `min-width` media queries.
- Check every changed page at 375px width (no horizontal scroll, bottom bar doesn't cover content,
  calculator usable one-handed).
- Fast: inline SVG, no images where CSS will do, `defer` scripts, `font-display: swap`.
