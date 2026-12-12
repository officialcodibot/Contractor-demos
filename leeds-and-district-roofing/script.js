/* =====================================================================
   Leeds And District Roofing Services LTD — Leeds (preview concept)
   Instant quote calculator + callback form
   ===================================================================== */

/* ---------------------------------------------------------------------
   PRICING CONFIG — every price range for this demo lives here.
   All numbers are PLACEHOLDERS in GBP, INCLUDING VAT — replace with the
   client's real prices before going live. Nothing else in this file or
   the HTML contains prices.

   Steps: service → property type → size → urgency

   How a range is calculated:
     low  = services[s].sizes[size][0] x property[p].multiplier[0]
     high = services[s].sizes[size][1] x property[p].multiplier[1]
   low is rounded DOWN and high rounded UP to `roundTo`, then both are
   kept inside the service's `bounds` (the overall placeholder range).

   Urgency never changes the price: "emergency" only shows a callout note
   with a Call button (see urgency.emergency.showCallout).
   --------------------------------------------------------------------- */
const PRICING = {
  currency: '£',
  locale: 'en-GB',
  roundTo: 50,
  vatNote: 'inc. VAT',

  // Step 1 — service. bounds = overall placeholder range for the service.
  // sizes = [low, high] for a semi-detached home of that size.
  services: {
    repair: {
      label: 'Leak or roof repair',
      bounds: [150, 600],
      sizes: { small: [150, 400], medium: [175, 475], large: [200, 550] },
    },
    flat: {
      label: 'Flat roof replacement',
      bounds: [1500, 4500],
      sizes: { small: [1500, 2800], medium: [1800, 3600], large: [2200, 4500] },
    },
    reroof: {
      label: 'New pitched roof / re-roof',
      bounds: [6000, 14000],
      sizes: { small: [6000, 9000], medium: [7500, 11500], large: [9500, 14000] },
    },
    roofline: {
      label: 'Fascias, soffits & guttering',
      bounds: [1200, 4000],
      sizes: { small: [1200, 2200], medium: [1600, 3000], large: [2200, 4000] },
    },
    chimney: {
      label: 'Chimney or ridge repointing',
      bounds: [300, 1500],
      sizes: { small: [300, 800], medium: [400, 1100], large: [500, 1500] },
    },
  },

  // Step 2 — property type multipliers [low, high], relative to semi-detached
  property: {
    terraced: { label: 'Terraced', multiplier: [0.9, 0.9] },
    semi: { label: 'Semi-detached', multiplier: [1, 1] },
    detached: { label: 'Detached', multiplier: [1.1, 1.15] },
    bungalow: { label: 'Bungalow', multiplier: [0.95, 1.05] },
  },

  // Step 3 — size labels (prices per size are per service, above)
  sizes: {
    small: '1–2 bedrooms',
    medium: '3 bedrooms',
    large: '4+ bedrooms / 3 storeys',
  },

  // Step 4 — urgency. No price change; emergency shows the callout note.
  urgency: {
    emergency: { label: 'Emergency — leaking today', showCallout: true },
    soon: { label: 'Within 2 weeks', showCallout: false },
    planning: { label: 'Just planning', showCallout: false },
  },
};

/* Business details used in messages */
const BUSINESS = {
  name: 'Leeds And District Roofing Services LTD',
  phoneDisplay: '0113 347 0889',
};

/* ===================================================================== */

(function () {
  'use strict';

  const card = document.querySelector('.calc-card');
  if (!card) return;

  const ORDER = ['service', 'property', 'size', 'urgency'];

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
  const emergencyNote = card.querySelector('[data-emergency-note]');
  const restartBtn = card.querySelector('[data-restart]');

  const formCard = document.getElementById('callback');
  const form = document.querySelector('[data-lead-form]');
  const formIntro = document.querySelector('[data-form-intro]');
  const attachedEl = document.querySelector('[data-attached]');
  const statusEl = document.querySelector('[data-form-status]');

  const answers = { service: null, property: null, size: null, urgency: null };
  let history = []; // stack of visited step names
  let countFrame = 0;
  let stepLock = false; // ignore double taps while a step is changing

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const SENT_MSG = 'Thanks! Your callback request has been sent. We\'ll ring you at the time you chose. ' +
    'If your roof is leaking now, call ' + BUSINESS.phoneDisplay + ' (open 24 hours).';

  /* ---------- helpers ---------- */
  function money(n) {
    return PRICING.currency + Math.round(n).toLocaleString(PRICING.locale);
  }

  function calcRange() {
    const svc = PRICING.services[answers.service];
    const base = svc.sizes[answers.size];
    const mult = PRICING.property[answers.property].multiplier;
    const r = PRICING.roundTo;
    let low = Math.floor((base[0] * mult[0]) / r) * r;
    let high = Math.ceil((base[1] * mult[1]) / r) * r;
    low = Math.min(Math.max(low, svc.bounds[0]), svc.bounds[1]);
    high = Math.min(Math.max(high, svc.bounds[0]), svc.bounds[1]);
    return [low, high];
  }

  function summaryItems() {
    return [
      ['Service', PRICING.services[answers.service].label],
      ['Property', PRICING.property[answers.property].label],
      ['Size', PRICING.sizes[answers.size]],
      ['Timing', PRICING.urgency[answers.urgency].label],
    ];
  }

  function scrollBehavior() {
    return reducedMotion.matches ? 'auto' : 'smooth';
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
    if (top < 40 || top > window.innerHeight * 0.5) {
      card.scrollIntoView({ block: 'start', behavior: scrollBehavior() });
    }
  }

  // Count the visible (aria-hidden) range up from ~60% to its final value.
  // Screen readers get the final text once, via the aria-live region.
  function animateRange(low, high) {
    cancelAnimationFrame(countFrame);
    if (reducedMotion.matches) {
      lowEl.textContent = money(low);
      highEl.textContent = money(high);
      return;
    }
    const r = PRICING.roundTo;
    const duration = 900;
    const start = performance.now();
    function frame(now) {
      const t = Math.min(1, (now - start) / duration);
      const e = 1 - Math.pow(1 - t, 3); // ease-out cubic
      const f = 0.6 + 0.4 * e;
      lowEl.textContent = money(t < 1 ? Math.round((low * f) / r) * r : low);
      highEl.textContent = money(t < 1 ? Math.round((high * f) / r) * r : high);
      if (t < 1) countFrame = requestAnimationFrame(frame);
    }
    countFrame = requestAnimationFrame(frame);
  }

  // Put calculator answers into the callback form (or reset them)
  function attachToForm(items, rangeText) {
    const f = form.elements;
    if (!items) {
      f.service.value = f.property_type.value = f.property_size.value =
        f.urgency.value = f.estimate.value = 'Not completed';
      attachedEl.hidden = true;
      attachedEl.textContent = '';
      return;
    }
    f.service.value = items[0][1];
    f.property_type.value = items[1][1];
    f.property_size.value = items[2][1];
    f.urgency.value = items[3][1];
    f.estimate.value = rangeText + ' ' + PRICING.vatNote;
    attachedEl.hidden = false;
    attachedEl.textContent = 'Your estimate is attached: ' +
      items.map(function (it) { return it[1]; }).join(' · ') + ' · ' + rangeText + ' ' + PRICING.vatNote + '.';
  }

  /* ---------- rendering ---------- */
  function showStep(name, focus, dir) {
    const index = ORDER.indexOf(name);

    cancelAnimationFrame(countFrame);
    steps.forEach(function (s) { s.hidden = s.dataset.step !== name; });
    resultWrap.hidden = true;
    progress.hidden = false;
    nav.hidden = history.length === 0;
    liveEl.textContent = '';

    stepCount.textContent = 'Step ' + (index + 1) + ' of ' + ORDER.length;
    progressBar.style.width = ((index + 1) / ORDER.length) * 100 + '%';

    // Reflect current selection on buttons
    const current = steps.find(function (s) { return s.dataset.step === name; });
    current.querySelectorAll('.opt').forEach(function (b) {
      b.setAttribute('aria-pressed', String(answers[name] === b.dataset.value));
    });

    if (dir) animateIn(current, dir === 'back' ? 'is-in-back' : 'is-in-fwd');

    if (focus) {
      keepCardInView();
      current.querySelector('legend').focus({ preventScroll: true });
    }
  }

  function showResult() {
    const range = calcRange();
    const rangeText = money(range[0]) + ' – ' + money(range[1]);
    const items = summaryItems();
    const urgent = PRICING.urgency[answers.urgency].showCallout;

    steps.forEach(function (s) { s.hidden = true; });
    progressBar.style.width = '100%';
    stepCount.textContent = 'Your estimate is ready';
    nav.hidden = false;

    summaryList.innerHTML = '';
    items.forEach(function (it) {
      const li = document.createElement('li');
      const b = document.createElement('b');
      b.textContent = it[0] + ': ';
      li.appendChild(b);
      li.appendChild(document.createTextNode(it[1]));
      summaryList.appendChild(li);
    });

    emergencyNote.hidden = !urgent;
    attachToForm(items, rangeText);

    resultWrap.hidden = false;
    animateIn(resultWrap, 'is-revealed');
    animateRange(range[0], range[1]);
    liveEl.textContent = 'Your estimated price range is ' + money(range[0]) + ' to ' + money(range[1]) +
      ', including VAT. Estimate only — final price confirmed after a free inspection.' +
      (urgent ? ' Leaking now? Call ' + BUSINESS.phoneDisplay + ', open 24 hours.' : '');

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

  function restart() {
    answers.service = answers.property = answers.size = answers.urgency = null;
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

  // "Request a callback with this estimate": move to the form, focus the name field
  card.querySelector('[data-to-callback]').addEventListener('click', function (e) {
    e.preventDefault();
    formCard.scrollIntoView({ block: 'start', behavior: scrollBehavior() });
    form.elements.name.focus({ preventScroll: true });
  });

  // Service cards preselect step 1 and jump to step 2
  document.querySelectorAll('[data-preselect]').forEach(function (link) {
    link.addEventListener('click', function () {
      answers.service = link.dataset.preselect;
      answers.property = answers.size = answers.urgency = null;
      history = ['service'];
      showStep('property', false, 'fwd');
    });
  });

  // Hero CTA: always start from step 1 if no estimate is in progress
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
        statusEl.textContent = 'Sorry, that didn\'t send. Please call ' + BUSINESS.phoneDisplay + ' instead — we\'re open 24 hours.';
      })
      .finally(function () { submitBtn.disabled = false; });
  });

  function showSent() {
    form.querySelectorAll('.field').forEach(function (f) { f.hidden = true; });
    form.querySelector('[type="submit"]').hidden = true;
    formIntro.hidden = true;
    attachedEl.hidden = true;
    statusEl.className = 'form-status ok';
    statusEl.textContent = SENT_MSG;
  }

  /* ---------- init ---------- */
  showStep('service', false);

  // After a no-JS-style POST redirect (?sent=1), confirm submission
  if (/[?&]sent=1\b/.test(window.location.search)) showSent();
})();
