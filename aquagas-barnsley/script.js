/* =====================================================================
   AQUAGAS Plumbing and Heating Solutions Ltd — Barnsley (preview concept)
   Instant quote calculator, call-back form and open-now status
   ===================================================================== */

/* ---------------------------------------------------------------------
   PRICING CONFIG — every price range for this demo lives here.
   All numbers are PLACEHOLDERS in GBP, INCLUDING VAT. Replace them with
   the client's real prices before going live. Nothing else in this file
   or the HTML contains prices.

   Steps: service
          → property type
          → (new boiler only: bedrooms)  /  (radiators only: how many)
          → urgency

   How a range is calculated:
     base  = service.range
             · new boiler: bedrooms[choice].range replaces it
             · radiators:  service.perUnit x radCount[choice].units
                           (low price x fewest radiators,
                            high price x most radiators)
     scale = property[choice].scale            (all 1 for now)
     urg   = urgency[choice].multiplier        (all 1: no emergency surcharge)
     low   = base[0] x scale[0] x urg[0]  → rounded DOWN to roundTo
     high  = base[1] x scale[1] x urg[1]  → rounded UP to roundTo
   --------------------------------------------------------------------- */
const PRICING = {
  currency: '£',
  locale: 'en-GB',
  vatLabel: 'inc. VAT',

  // Step 1 — service.
  //   range      [low, high] in £ inc. VAT
  //   detailStep 'bedrooms' or 'radCount' adds that step after property type
  //   perUnit    radiators only: [low, high] price per radiator
  //   note       extra line shown with the result (no prices in notes)
  //   roundTo    rounding for the final numbers
  services: {
    servicing: {
      label: 'Boiler service',
      range: [80, 120],
      roundTo: 5,
    },
    repair: {
      label: 'Boiler repair',
      range: [120, 400],
      roundTo: 10,
      note: 'Parts make the biggest difference to the final cost of a repair.',
    },
    boiler: {
      label: 'New combi boiler',
      detailStep: 'bedrooms', // range comes from bedrooms below
      roundTo: 50,
    },
    bathroom: {
      label: 'Bathroom refit',
      range: [5000, 11000],
      roundTo: 100,
      note: 'Depends mostly on the suite, tiling and layout you choose.',
    },
    leak: {
      label: 'Kitchen, tap or leak repair',
      range: [80, 250],
      roundTo: 10,
    },
    radiators: {
      label: 'Radiators',
      detailStep: 'radCount',
      perUnit: [200, 450], // each, fitted
      roundTo: 10,
    },
  },

  // Step 2 — property type. scale [low, high]; all 1 until the client
  // says property type changes their prices.
  property: {
    flat: { label: 'Flat', scale: [1, 1] },
    terraced: { label: 'Terraced', scale: [1, 1] },
    semi: { label: 'Semi-detached', scale: [1, 1] },
    detached: { label: 'Detached', scale: [1, 1] },
  },

  // Step 3 (new boiler only) — supplied and fitted combi boiler ranges.
  // Together they cover the £2,000–£3,800 placeholder range.
  bedrooms: {
    small: { label: '1–2 bedrooms', range: [2000, 2900] },
    three: { label: '3 bedrooms', range: [2400, 3300] },
    large: { label: '4+ bedrooms', range: [2900, 3800] },
  },

  // Step 3 (radiators only) — how many: units [fewest, most] multiply perUnit.
  radCount: {
    one: { label: '1 radiator', units: [1, 1] },
    few: { label: '2–3 radiators', units: [2, 3] },
    many: {
      label: '4+ radiators', units: [4, 6],
      note: 'Priced for 4 to 6 radiators. A bigger job is priced on the visit.',
    },
  },

  // Step 4 — urgency. multiplier [low, high]; no emergency surcharge in
  // this demo. urgent: true shows the "call or WhatsApp now" box.
  // labelBy: different wording for some services. notUrgentFor: services
  // where "now" just means "as soon as possible" (no urgent box).
  urgency: {
    now: {
      label: 'No heating or hot water now',
      labelBy: {
        radiators: 'Rooms not heating now',
        leak: 'Leaking right now',
        bathroom: 'As soon as possible',
        servicing: 'As soon as possible',
      },
      multiplier: [1, 1],
      urgent: true,
      notUrgentFor: ['bathroom', 'servicing'],
    },
    week: { label: 'This week', multiplier: [1, 1], urgent: false },
    planning: { label: 'Just planning', multiplier: [1, 1], urgent: false },
  },
};

/* Business details and fixed copy used in messages (no prices here) */
const BUSINESS = {
  name: 'AQUAGAS',
  waNumber: '447958648769', // wa.me format: country code, no + or spaces
  phoneDisplay: '07958 648769',
  timeZone: 'Europe/London',
  // Opening hours by day (0 = Sunday). Must match the page and the JSON-LD.
  hours: {
    0: null,
    1: ['08:00', '17:00'], 2: ['08:00', '17:00'], 3: ['08:00', '17:00'],
    4: ['08:00', '17:00'], 5: ['08:00', '17:00'],
    6: null,
  },
  hoursText: 'Mon–Fri 8am–5pm.',
  urgentText: 'Call or WhatsApp AQUAGAS now and say it\'s urgent.',
  // out of hours: {opens} is filled in, e.g. "Mon 8am"
  closedText: 'Closed right now (opens {opens}). WhatsApp the details now so they\'re waiting.',
};

/* ===================================================================== */

(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function scrollBehavior() { return reducedMotion.matches ? 'auto' : 'smooth'; }

  function waLink(text) {
    return 'https://wa.me/' + BUSINESS.waNumber + '?text=' + encodeURIComponent(text);
  }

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

  const formCard = document.getElementById('book');
  const form = document.querySelector('[data-lead-form]');
  const attachedEl = document.querySelector('[data-attached]');
  const statusEl = document.querySelector('[data-form-status]');

  const answers = {};
  let history = []; // stack of visited step names
  let countFrame = 0;
  let stepLock = false; // ignore double taps while a step is changing

  const SENT_MSG = 'Thanks! AQUAGAS has your details and will call you back at the time you chose. ' +
    'In a hurry? Call or WhatsApp ' + BUSINESS.phoneDisplay + '.';

  /* ---------- helpers ---------- */
  function svc() { return PRICING.services[answers.service]; }

  // Step order depends on the service
  function order() {
    const s = svc();
    const list = ['service', 'property'];
    if (!s) list.push('detail'); // not chosen yet: assume the longest path for the counter
    else if (s.detailStep) list.push(s.detailStep);
    list.push('urgency');
    return list;
  }

  function money(n) {
    return PRICING.currency + Math.round(n).toLocaleString(PRICING.locale);
  }

  function range() {
    const s = svc();
    let base;
    if (s.detailStep === 'bedrooms') {
      base = PRICING.bedrooms[answers.bedrooms].range;
    } else if (s.detailStep === 'radCount') {
      const u = PRICING.radCount[answers.radCount].units;
      base = [s.perUnit[0] * u[0], s.perUnit[1] * u[1]];
    } else {
      base = s.range;
    }
    const sc = PRICING.property[answers.property].scale;
    const ur = PRICING.urgency[answers.urgency].multiplier;
    const r = s.roundTo;
    // round to pennies first so float noise doesn't push a value over a step
    const low = Math.round(base[0] * sc[0] * ur[0] * 100) / 100;
    const high = Math.round(base[1] * sc[1] * ur[1] * 100) / 100;
    return [Math.floor(low / r) * r, Math.ceil(high / r) * r];
  }

  function rangeText(rg) {
    return money(rg[0]) + ' – ' + money(rg[1]) + ' ' + PRICING.vatLabel;
  }

  function urgencyLabel(key) {
    const u = PRICING.urgency[key];
    return (u.labelBy && u.labelBy[answers.service]) || u.label;
  }

  function isUrgent() {
    const u = PRICING.urgency[answers.urgency];
    return u.urgent && (u.notUrgentFor || []).indexOf(answers.service) === -1;
  }

  function detailLabel() {
    const s = svc();
    return s.detailStep ? PRICING[s.detailStep][answers[s.detailStep]].label : '';
  }

  function summaryItems() {
    const s = svc();
    const items = [['Job', s.label], ['Property', PRICING.property[answers.property].label]];
    if (s.detailStep === 'bedrooms') items.push(['Bedrooms', detailLabel()]);
    if (s.detailStep === 'radCount') items.push(['Radiators', detailLabel()]);
    items.push(['Timing', urgencyLabel(answers.urgency)]);
    return items;
  }

  function extraNoteText() {
    const s = svc();
    const notes = [];
    if (s.note) notes.push(s.note);
    if (s.detailStep && PRICING[s.detailStep][answers[s.detailStep]].note) {
      notes.push(PRICING[s.detailStep][answers[s.detailStep]].note);
    }
    return notes.join(' ');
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
    const names = ['service', 'property_type', 'details', 'urgency', 'estimate'];
    if (!text) {
      names.forEach(function (n) { f[n].value = 'Not completed'; });
      attachedEl.hidden = true;
      attachedEl.textContent = '';
      return;
    }
    const s = svc();
    f.service.value = s.label;
    f.property_type.value = PRICING.property[answers.property].label;
    f.details.value = s.detailStep ? detailLabel() : 'n/a';
    f.urgency.value = urgencyLabel(answers.urgency);
    f.estimate.value = text;
    attachedEl.hidden = false;
    attachedEl.textContent = 'Your estimate is attached: ' +
      summaryItems().map(function (it) { return it[1]; }).join(' · ') + ' · ' + text + '.';
  }

  /* ---------- rendering ---------- */
  function showStep(name, focus, dir) {
    const list = order();
    const index = list.indexOf(name);
    const total = list.length;

    cancelAnimationFrame(countFrame);
    steps.forEach(function (s) { s.hidden = s.dataset.step !== name; });
    resultWrap.hidden = true;
    progress.hidden = false;
    nav.hidden = history.length === 0;
    liveEl.textContent = '';

    // after step 1, remind people which job they picked (handy after a quick-pick tile)
    stepCount.textContent = 'Step ' + (index + 1) + ' of ' + total + (index > 0 && svc() ? ' · ' + svc().label : '');
    progressBar.style.width = ((index + 1) / (total + 1)) * 100 + '%';

    const current = steps.find(function (s) { return s.dataset.step === name; });
    current.querySelectorAll('.opt').forEach(function (b) {
      b.setAttribute('aria-pressed', String(answers[name] === b.dataset.value));
    });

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
    const note = extraNoteText();
    const urgent = isUrgent();

    steps.forEach(function (st) { st.hidden = true; });
    progressBar.style.width = '100%';
    stepCount.textContent = 'Your estimate is ready';
    nav.hidden = false;

    extraNote.textContent = note;
    extraNote.hidden = !note;
    const st = openStatus();
    const uText = st && !st.open ? BUSINESS.closedText.replace('{opens}', st.opens) : BUSINESS.urgentText;
    urgentText.textContent = uText;
    urgentHours.textContent = BUSINESS.phoneDisplay + ' · ' + BUSINESS.hoursText;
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

    // "Text this estimate" goes out on WhatsApp, prefilled
    const details = items.map(function (it) { return it[0] + ': ' + it[1]; }).join(', ');
    waEstimate.href = waLink('Hi ' + BUSINESS.name + ', I got an instant estimate on your website. ' +
      details + '. Estimate: ' + text + '. Could you give me a call back?');
    waUrgent.href = waLink('Hi ' + BUSINESS.name + ', I need help as soon as possible. ' + details + '.');

    attachToForm(text);

    resultWrap.hidden = false;
    animateIn(resultWrap, 'is-revealed');
    animateRange(rg[0], rg[1], s.roundTo);
    liveEl.textContent = 'Your estimated price range: ' + money(rg[0]) + ' to ' + money(rg[1]) +
      ', including VAT. Estimate only. Final price confirmed after an on-site visit.' +
      (note ? ' ' + note : '') +
      (urgent ? ' ' + uText + ' ' + BUSINESS.phoneDisplay + '.' : '');

    resultWrap.scrollIntoView({ block: 'start', behavior: scrollBehavior() });
    resultWrap.focus({ preventScroll: true });
  }

  function next(fromStep) {
    const list = order();
    const i = list.indexOf(fromStep);
    history.push(fromStep);
    if (i < list.length - 1) {
      showStep(list[i + 1], true, 'fwd');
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
      answers[name] = btn.dataset.value;
      if (name === 'service') {
        // drop answers for steps the new service doesn't use
        const keep = order();
        ['radCount', 'bedrooms'].forEach(function (k) {
          if (keep.indexOf(k) === -1) delete answers[k];
        });
      }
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

  // "Request a call back" on the result: move to the form, focus the name field
  card.querySelector('[data-to-book]').addEventListener('click', function (e) {
    e.preventDefault();
    formCard.scrollIntoView({ block: 'start', behavior: scrollBehavior() });
    form.elements.name.focus({ preventScroll: true });
  });

  // Quick-pick tiles and service links preselect step 1 and jump to step 2
  document.querySelectorAll('[data-preselect]').forEach(function (link) {
    link.addEventListener('click', function () {
      clearAnswers();
      answers.service = link.dataset.preselect;
      history = ['service'];
      attachToForm(null);
      showStep(order()[1], false, 'fwd');
      // move focus to the new question once the scroll has started
      setTimeout(function () {
        const legend = card.querySelector('.calc-step:not([hidden]) legend');
        if (legend) legend.focus({ preventScroll: true });
      }, 0);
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
