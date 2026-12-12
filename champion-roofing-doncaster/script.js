/* =====================================================================
   Champion Roofing Services Ltd (Champion Driveways) — Doncaster
   Preview concept: instant quote calculator, free-quote form and
   open-now status
   ===================================================================== */

/* ---------------------------------------------------------------------
   PRICING CONFIG — every price range for this demo lives here.
   All numbers are PLACEHOLDERS in GBP, INCLUDING VAT. Replace them with
   the client's real prices before going live. Nothing else in this file
   or the HTML contains prices.

   Steps: service → property type → size → urgency
          (size is roof size in bedrooms, flat-roof size, or car spaces
           for driveways — see sizeSets)

   How a range is calculated:
     base  = service.range
             · driveway: sizeSets.drive[size].range replaces it
     band  = when service.sizeAffects is true, size[choice].band picks a
             slice of the base range: [start, end] as fractions of it,
             e.g. £6,000–£14,000 with band [0.2, 0.8] → £7,600–£12,400.
             When sizeAffects is false the full base range is shown.
     scale = property[choice].scale       (all 1 until the client says
                                           property type changes prices)
     urg   = urgency[choice].multiplier   (all 1: no emergency surcharge)
     low   = band low  x scale[0] x urg[0] → rounded DOWN to roundTo
     high  = band high x scale[1] x urg[1] → rounded UP to roundTo
   --------------------------------------------------------------------- */
const PRICING = {
  currency: '£',
  locale: 'en-GB',
  vatLabel: 'inc. VAT',

  // Step 1 — service.
  //   range       [low, high] in £ inc. VAT
  //   sizeSet     which wording the size step uses ('roof', 'flat', 'drive')
  //   sizeAffects true: size narrows the range (see size.band below)
  //   roundTo     rounding for the final numbers
  //   note        extra line shown with the result (no prices in notes)
  services: {
    reroof: {
      label: 'Roof replacement',
      range: [6000, 14000],
      sizeSet: 'roof',
      sizeAffects: true,
      roundTo: 100,
    },
    repair: {
      label: 'Roof repair / leak',
      range: [150, 600],
      sizeSet: 'roof',
      sizeAffects: false,
      roundTo: 10,
      note: 'Most repairs are priced by the job, not the size of the house.',
    },
    flat: {
      label: 'Flat roof',
      range: [1500, 4500],
      sizeSet: 'flat',
      sizeAffects: true,
      roundTo: 50,
    },
    fascia: {
      label: 'Fascias, soffits & guttering',
      range: [1200, 4000],
      sizeSet: 'roof',
      sizeAffects: true,
      roundTo: 50,
    },
    chimney: {
      label: 'Chimney work',
      range: [300, 1500],
      sizeSet: 'roof',
      sizeAffects: false,
      roundTo: 10,
      note: 'Chimney prices depend on the work needed, from repointing to removal.',
    },
    driveway: {
      label: 'Driveway or patio',
      sizeSet: 'drive', // range comes from sizeSets.drive below
      sizeAffects: false,
      roundTo: 100,
      note: 'Range shown is for a resin bound or block-paved driveway. Patios and pathways are priced on the quote visit.',
    },
  },

  // Step 2 — property type. scale [low, high]; all 1 for now.
  property: {
    terraced: { label: 'Terraced', scale: [1, 1] },
    semi: { label: 'Semi-detached', scale: [1, 1] },
    detached: { label: 'Detached', scale: [1, 1] },
    bungalow: { label: 'Bungalow', scale: [1, 1] },
  },

  // Step 3 — size. band [start, end] = slice of the service range, used
  // only when the service has sizeAffects: true.
  size: {
    small: { band: [0, 0.6] },
    medium: { band: [0.2, 0.8] },
    large: { band: [0.4, 1] },
  },

  // Step 3 wording per service type (and driveway prices by car spaces).
  sizeSets: {
    roof: {
      legend: 'How big is the house?',
      hint: 'Rough is fine. It\'s confirmed on the quote visit.',
      small: { badge: 'S', label: '1–2 bedrooms' },
      medium: { badge: 'M', label: '3 bedrooms' },
      large: { badge: 'L', label: '4+ bedrooms' },
    },
    flat: {
      legend: 'How big is the flat roof?',
      hint: 'Rough is fine. It\'s measured on the quote visit.',
      small: { badge: 'S', label: 'Porch, dormer or garage' },
      medium: { badge: 'M', label: 'Single-storey extension' },
      large: { badge: 'L', label: 'Large extension or bigger' },
    },
    drive: {
      legend: 'How many cars should it fit?',
      hint: 'Doing a patio or path instead? Pick the closest size.',
      small: { badge: '1', label: '1 car', range: [3000, 5000] },
      medium: { badge: '2', label: '2 cars', range: [4500, 7500] },
      large: { badge: '3+', label: '3 or more cars', range: [6500, 11000] },
    },
  },

  // Step 4 — urgency. multiplier [low, high]; no surcharge in this demo.
  // urgent: true shows the "call or WhatsApp now" box. labelBy: different
  // wording for some services. notUrgentFor: services where "now" just
  // means "as soon as possible" (no urgent box).
  urgency: {
    now: {
      label: 'Leaking now',
      labelBy: { fascia: 'Leaking or overflowing now', driveway: 'As soon as possible' },
      multiplier: [1, 1],
      urgent: true,
      notUrgentFor: ['driveway'],
    },
    month: { label: 'Within a month', multiplier: [1, 1], urgent: false },
    planning: { label: 'Just planning', multiplier: [1, 1], urgent: false },
  },
};

/* Business details and fixed copy used in messages (no prices here) */
const BUSINESS = {
  name: 'Champion Roofing',
  contact: 'Jez',
  whatsapp: '447940416770',
  phoneDisplay: '07940 416770',
  timeZone: 'Europe/London',
  // Opening hours by day (0 = Sunday). Must match the page and the JSON-LD.
  hours: {
    0: null,
    1: ['09:00', '17:00'], 2: ['09:00', '17:00'], 3: ['09:00', '17:00'],
    4: ['09:00', '17:00'], 5: ['09:00', '17:00'], 6: ['09:00', '17:00'],
  },
  hoursText: 'Mon–Sat 9am–5pm, Sun closed.',
  urgentText: 'Leaking now? Call or WhatsApp and ask for Jez.',
  safetyText: 'Put a bucket under the drip, and please don\'t climb onto the roof yourself.',
  // out of hours: {opens} is filled in, e.g. "Mon 9am"
  closedText: 'We\'re closed right now (back {opens}). WhatsApp the details and a photo now so Jez has them.',
};

/* ===================================================================== */

(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function scrollBehavior() { return reducedMotion.matches ? 'auto' : 'smooth'; }
  function waLink(text) { return 'https://wa.me/' + BUSINESS.whatsapp + '?text=' + encodeURIComponent(text); }

  /* ---------- Open now / closed (UK time) ---------- */
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  function toMin(hhmm) { const p = hhmm.split(':'); return +p[0] * 60 + +p[1]; }
  function clock(hhmm) {
    const p = hhmm.split(':');
    const h = +p[0];
    const m = p[1] === '00' ? '' : ':' + p[1];
    return (h % 12 || 12) + m + (h < 12 ? 'am' : 'pm');
  }

  function ukNow() {
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: BUSINESS.timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
      }).formatToParts(new Date());
      const get = function (t) { return (parts.find(function (x) { return x.type === t; }) || {}).value; };
      const day = DAYS.indexOf(get('weekday'));
      if (day < 0) return null;
      return { day: day, min: (+get('hour') % 24) * 60 + +get('minute') };
    } catch (e) {
      return null;
    }
  }

  function openStatus() {
    const now = ukNow();
    if (!now) return null;
    const today = BUSINESS.hours[now.day];
    if (today && now.min >= toMin(today[0]) && now.min < toMin(today[1])) {
      return { open: true, text: 'Open now · until ' + clock(today[1]) };
    }
    if (today && now.min < toMin(today[0])) {
      return { open: false, text: 'Closed · opens ' + clock(today[0]) + ' today', opens: clock(today[0]) + ' today' };
    }
    for (let i = 1; i <= 7; i++) {
      const d = (now.day + i) % 7;
      const h = BUSINESS.hours[d];
      if (h) {
        const when = i === 1 ? 'tomorrow' : DAYS[d];
        return { open: false, text: 'Closed · opens ' + when + ' ' + clock(h[0]), opens: when + ' ' + clock(h[0]) };
      }
    }
    return null;
  }

  function renderStatus() {
    const st = openStatus();
    document.querySelectorAll('[data-open-chip]').forEach(function (el) {
      if (!st) { el.hidden = true; return; }
      el.hidden = false;
      el.classList.toggle('is-open', st.open);
      el.querySelector('[data-open-status]').textContent = st.text;
    });
  }
  renderStatus();
  setInterval(renderStatus, 60000);

  /* ---------- Calculator ---------- */
  const card = document.querySelector('.calc-card');
  if (!card) return;

  const steps = Array.from(card.querySelectorAll('.calc-step'));
  const stepCount = card.querySelector('[data-step-count]');
  const progress = card.querySelector('[data-calc-progress]');
  const progressBar = card.querySelector('[data-progress-bar]');
  const nav = card.querySelector('[data-calc-nav]');
  const backBtn = card.querySelector('[data-back]');
  const resultWrap = card.querySelector('[data-result]');
  const lowEl = card.querySelector('[data-low]');
  const highEl = card.querySelector('[data-high]');
  const liveEl = card.querySelector('[data-live]');
  const summaryList = card.querySelector('[data-summary]');
  const extraNote = card.querySelector('[data-extra-note]');
  const urgentNote = card.querySelector('[data-urgent-note]');
  const urgentText = card.querySelector('[data-urgent-text]');
  const urgentHours = card.querySelector('[data-urgent-hours]');
  const waEstimate = card.querySelector('[data-wa-estimate]');
  const waUrgent = card.querySelector('[data-wa-urgent]');
  const restartBtn = card.querySelector('[data-restart]');
  const nowLabel = card.querySelector('[data-now-label]');
  const sizeLegend = card.querySelector('[data-size-legend]');
  const sizeHint = card.querySelector('[data-size-hint]');

  const formCard = document.getElementById('book');
  const form = document.querySelector('[data-lead-form]');
  const attachedEl = document.querySelector('[data-attached]');
  const statusEl = document.querySelector('[data-form-status]');

  const ORDER = ['service', 'property', 'size', 'urgency'];
  const answers = {};
  let history = []; // stack of visited step names
  let countFrame = 0;
  let stepLock = false; // ignore double taps while a step is changing

  const SENT_MSG = 'Thanks! Champion has your details and will call you back at the time you chose to arrange your free quote. ' +
    'In a hurry? Call or WhatsApp ' + BUSINESS.phoneDisplay + '.';

  /* ---------- helpers ---------- */
  function svc() { return PRICING.services[answers.service]; }
  function sizeSet() { return PRICING.sizeSets[(svc() || {}).sizeSet || 'roof']; }

  function money(n) {
    return PRICING.currency + Math.round(n).toLocaleString(PRICING.locale);
  }

  function range() {
    const s = svc();
    const base = s.range || sizeSet()[answers.size].range;
    let lo = base[0];
    let hi = base[1];
    if (s.sizeAffects) {
      const band = PRICING.size[answers.size].band;
      const span = base[1] - base[0];
      lo = base[0] + span * band[0];
      hi = base[0] + span * band[1];
    }
    const sc = PRICING.property[answers.property].scale;
    const ur = PRICING.urgency[answers.urgency].multiplier;
    const r = s.roundTo;
    // round to pennies first so float noise doesn't push a value over a step
    const low = Math.round(lo * sc[0] * ur[0] * 100) / 100;
    const high = Math.round(hi * sc[1] * ur[1] * 100) / 100;
    return [Math.floor(low / r) * r, Math.ceil(high / r) * r];
  }

  function rangeText(rg) {
    return money(rg[0]) + '–' + money(rg[1]) + ' ' + PRICING.vatLabel;
  }

  function urgencyLabel(key) {
    const u = PRICING.urgency[key];
    return (u.labelBy && u.labelBy[answers.service]) || u.label;
  }

  function isUrgent() {
    const u = PRICING.urgency[answers.urgency];
    return u.urgent && (u.notUrgentFor || []).indexOf(answers.service) === -1;
  }

  function sizeLabel() { return sizeSet()[answers.size].label; }

  function summaryItems() {
    return [
      ['Job', svc().label],
      ['Property', PRICING.property[answers.property].label],
      [svc().sizeSet === 'drive' ? 'Fits' : 'Size', sizeLabel()],
      ['Timing', urgencyLabel(answers.urgency)],
    ];
  }

  // Re-trigger a CSS entrance animation on an element
  function animateIn(el, cls) {
    el.classList.remove('is-in-fwd', 'is-in-back', 'is-revealed');
    void el.offsetWidth; // restart animation
    el.classList.add(cls);
  }

  // Keep the calculator's top in view (below the sticky preview banner)
  function keepCardInView() {
    const top = card.getBoundingClientRect().top;
    if (top < 30 || top > window.innerHeight * 0.5) {
      card.scrollIntoView({ block: 'start', behavior: scrollBehavior() });
    }
  }

  // Count the visible (aria-hidden) range up from ~60% to its final value.
  // Screen readers get the final text once, via the aria-live region.
  function animateRange(low, high, step) {
    cancelAnimationFrame(countFrame);
    if (reducedMotion.matches) {
      lowEl.textContent = money(low);
      highEl.textContent = money(high);
      return;
    }
    const duration = 900;
    const start = performance.now();
    function frame(now) {
      const t = Math.min(1, (now - start) / duration);
      const e = 1 - Math.pow(1 - t, 3); // ease-out cubic
      const f = 0.6 + 0.4 * e;
      lowEl.textContent = money(t < 1 ? Math.round((low * f) / step) * step : low);
      highEl.textContent = money(t < 1 ? Math.round((high * f) / step) * step : high);
      if (t < 1) countFrame = requestAnimationFrame(frame);
    }
    countFrame = requestAnimationFrame(frame);
  }

  // Put calculator answers into the lead form's hidden fields (or reset them)
  function attachToForm(text) {
    const f = form.elements;
    const names = ['service', 'property_type', 'size', 'urgency', 'estimate'];
    if (!text) {
      names.forEach(function (n) { f[n].value = 'Not completed'; });
      attachedEl.hidden = true;
      attachedEl.textContent = '';
      return;
    }
    f.service.value = svc().label;
    f.property_type.value = PRICING.property[answers.property].label;
    f.size.value = sizeLabel();
    f.urgency.value = urgencyLabel(answers.urgency);
    f.estimate.value = text + ' (estimate only)';
    attachedEl.hidden = false;
    attachedEl.textContent = 'Your estimate is attached: ' +
      summaryItems().map(function (it) { return it[1]; }).join(' · ') + ' · ' + text + '.';
  }

  // Size step wording follows the service (house / flat roof / car spaces)
  function labelSizeStep() {
    const set = sizeSet();
    sizeLegend.textContent = set.legend;
    sizeHint.textContent = set.hint;
    card.querySelectorAll('[data-step="size"] .opt').forEach(function (b) {
      const o = set[b.dataset.value];
      b.querySelector('[data-size-badge]').textContent = o.badge;
      b.querySelector('[data-size-label]').textContent = o.label;
    });
  }

  /* ---------- rendering ---------- */
  function showStep(name, focus, dir) {
    const index = ORDER.indexOf(name);
    const total = ORDER.length;

    cancelAnimationFrame(countFrame);
    steps.forEach(function (s) { s.hidden = s.dataset.step !== name; });
    resultWrap.hidden = true;
    progress.hidden = false;
    nav.hidden = history.length === 0;
    liveEl.textContent = '';

    stepCount.textContent = 'Step ' + (index + 1) + ' of ' + total;
    progressBar.style.width = ((index + 1) / (total + 1)) * 100 + '%';

    const current = steps.find(function (s) { return s.dataset.step === name; });
    current.querySelectorAll('.opt').forEach(function (b) {
      b.setAttribute('aria-pressed', String(answers[name] === b.dataset.value));
    });

    if (name === 'size') labelSizeStep();
    if (name === 'urgency') nowLabel.textContent = urgencyLabel('now');

    if (dir) animateIn(current, dir === 'back' ? 'is-in-back' : 'is-in-fwd');

    if (focus) {
      keepCardInView();
      current.querySelector('legend').focus({ preventScroll: true });
    }
  }

  function showResult() {
    const s = svc();
    const rg = range();
    const text = rangeText(rg);
    const items = summaryItems();
    const urgent = isUrgent();

    steps.forEach(function (st) { st.hidden = true; });
    progressBar.style.width = '100%';
    stepCount.textContent = 'Your estimate is ready';
    nav.hidden = false;

    extraNote.textContent = s.note || '';
    extraNote.hidden = !s.note;
    const st = openStatus();
    const uText = st && !st.open ? BUSINESS.closedText.replace('{opens}', st.opens) : BUSINESS.urgentText;
    urgentText.textContent = uText;
    urgentHours.textContent = BUSINESS.safetyText + ' ' + BUSINESS.phoneDisplay + ' · ' + BUSINESS.hoursText;
    urgentNote.hidden = !urgent;

    summaryList.innerHTML = '';
    items.forEach(function (it) {
      const li = document.createElement('li');
      const b = document.createElement('b');
      b.textContent = it[0] + ': ';
      li.appendChild(b);
      li.appendChild(document.createTextNode(it[1]));
      summaryList.appendChild(li);
    });

    // "WhatsApp this estimate": prefilled WhatsApp message
    const details = items.map(function (it) { return it[0] + ': ' + it[1]; }).join(', ');
    waEstimate.href = waLink('Hi ' + BUSINESS.name + ', I got an instant estimate on your website. ' +
      details + '. Estimate: ' + text + ' (estimate only). Could I book a free quote visit?');
    waUrgent.href = waLink('Hi ' + BUSINESS.name + ', I need help as soon as possible. ' + details + '.');

    attachToForm(text);

    resultWrap.hidden = false;
    animateIn(resultWrap, 'is-revealed');
    animateRange(rg[0], rg[1], s.roundTo);
    liveEl.textContent = (urgent ? uText + ' ' + BUSINESS.safetyText + ' ' + BUSINESS.phoneDisplay + '. ' : '') +
      'Your estimated price range: ' + money(rg[0]) + ' to ' + money(rg[1]) +
      ', including VAT. Estimate only. Final price confirmed after a free, no-obligation quote visit.' +
      (s.note ? ' ' + s.note : '');

    resultWrap.scrollIntoView({ block: 'start', behavior: scrollBehavior() });
    resultWrap.focus({ preventScroll: true });
  }

  function next(fromStep) {
    const i = ORDER.indexOf(fromStep);
    history.push(fromStep);
    if (i < ORDER.length - 1) {
      showStep(ORDER[i + 1], true, 'fwd');
    } else {
      showResult();
    }
  }

  function clearAnswers() {
    Object.keys(answers).forEach(function (k) { delete answers[k]; });
  }

  function restart() {
    clearAnswers();
    history = [];
    attachToForm(null);
    showStep('service', true, 'back');
  }

  /* ---------- events ---------- */
  steps.forEach(function (step) {
    step.addEventListener('click', function (e) {
      const btn = e.target.closest('.opt');
      if (!btn || stepLock) return;
      stepLock = true;
      const name = step.dataset.step;
      // a different service means different size wording: clear the old size
      if (name === 'service' && answers.service !== btn.dataset.value) delete answers.size;
      answers[name] = btn.dataset.value;
      step.querySelectorAll('.opt').forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      // brief pause so the tap feedback is visible before the step changes
      setTimeout(function () { stepLock = false; next(name); }, reducedMotion.matches ? 0 : 140);
    });
  });

  backBtn.addEventListener('click', function () {
    const prev = history.pop();
    if (prev) showStep(prev, true, 'back');
  });

  restartBtn.addEventListener('click', restart);

  // "Book my free quote visit" on the result: move to the form, focus the name field
  card.querySelector('[data-to-book]').addEventListener('click', function (e) {
    e.preventDefault();
    formCard.scrollIntoView({ block: 'start', behavior: scrollBehavior() });
    form.elements.name.focus({ preventScroll: true });
  });

  // Service links preselect step 1 and jump to the next step
  document.querySelectorAll('[data-preselect]').forEach(function (link) {
    link.addEventListener('click', function () {
      clearAnswers();
      answers.service = link.dataset.preselect;
      history = ['service'];
      attachToForm(null);
      showStep(ORDER[1], false, 'fwd');
    });
  });

  // Estimate CTAs: start from step 1 if no estimate is in progress
  document.querySelectorAll('[data-start-estimate]').forEach(function (link) {
    link.addEventListener('click', function () {
      if (!answers.service) showStep('service', false);
    });
  });

  // Netlify form submit via fetch (falls back to a normal POST if fetch is missing)
  form.addEventListener('submit', function (e) {
    if (!window.fetch) return;
    e.preventDefault();
    const submitBtn = form.querySelector('[type="submit"]');
    submitBtn.disabled = true;
    statusEl.className = 'form-status';
    statusEl.textContent = 'Sending…';

    fetch(form.getAttribute('action'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(new FormData(form)).toString(),
    })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        showSent();
      })
      .catch(function () {
        statusEl.className = 'form-status err';
        statusEl.textContent = 'Sorry, that didn\'t send. Please call or WhatsApp ' + BUSINESS.phoneDisplay + ' instead.';
      })
      .finally(function () { submitBtn.disabled = false; });
  });

  function showSent() {
    form.querySelectorAll('.field').forEach(function (f) { f.hidden = true; });
    form.querySelector('[type="submit"]').hidden = true;
    attachedEl.hidden = true;
    statusEl.className = 'form-status ok';
    statusEl.textContent = SENT_MSG;
  }

  /* ---------- init ---------- */
  showStep('service', false);

  // After a no-JS POST redirect (?sent=1), confirm submission
  if (/[?&]sent=1\b/.test(window.location.search)) showSent();
})();
