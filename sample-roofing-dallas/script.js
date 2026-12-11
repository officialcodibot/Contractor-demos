/* =====================================================================
   Lone Star Sample Roofing — Dallas, TX (FICTIONAL demo business)
   Instant quote calculator + lead form
   ===================================================================== */

/* ---------------------------------------------------------------------
   PRICING CONFIG — every price range for this demo lives here.
   All numbers are PLACEHOLDERS (USD) — replace with the client's real
   prices before going live. Nothing else in this file or the HTML
   contains prices.

   Steps: service → roof size → material → stories/pitch → urgency
   (services with usesMaterial: false skip the material step).

   How a range is calculated:
     low  = sizes[size][0] x materials[material][0] x height[h][0] x urgency[u][0]
     high = sizes[size][1] x materials[material][1] x height[h][1] x urgency[u][1]
   then low is rounded DOWN and high rounded UP to `roundTo`.
   --------------------------------------------------------------------- */
const PRICING = {
  currency: '$',
  locale: 'en-US',
  roundTo: 50,

  // Step 1 — service. sizes = base [low, high] for an asphalt, 1-story roof.
  services: {
    repair: {
      label: 'Roof repair',
      usesMaterial: true,
      sizes: { small: [350, 900], medium: [450, 1200], large: [600, 1600] },
      // Material multipliers [low, high] relative to asphalt
      materials: { asphalt: [1, 1], metal: [1.3, 1.5], tile: [1.4, 1.8] },
    },
    storm: {
      label: 'Hail / storm damage',
      usesMaterial: true,
      // Typical storm-damage repair range found at inspection
      sizes: { small: [500, 2500], medium: [700, 3500], large: [900, 5000] },
      materials: { asphalt: [1, 1], metal: [1.3, 1.6], tile: [1.5, 1.9] },
    },
    replacement: {
      label: 'New roof',
      usesMaterial: true,
      sizes: { small: [8000, 12000], medium: [11000, 17000], large: [16000, 26000] },
      materials: { asphalt: [1, 1], metal: [1.8, 2.2], tile: [2.2, 2.8] },
    },
    gutters: {
      label: 'Gutters',
      usesMaterial: false, // roof material doesn't affect gutter pricing
      sizes: { small: [900, 1600], medium: [1300, 2400], large: [1900, 3400] },
    },
  },

  // Step 2 — roof size labels
  sizes: {
    small: 'Under 1,500 sq ft',
    medium: '1,500–2,500 sq ft',
    large: '2,500+ sq ft',
  },

  // Step 3 — material labels (multipliers are per service, above)
  materials: {
    asphalt: 'Asphalt shingle',
    metal: 'Metal',
    tile: 'Clay or concrete tile',
  },

  // Step 4 — stories / pitch multipliers [low, high] (access + safety work)
  height: {
    low: { label: '1 story, gentle slope', multiplier: [1, 1] },
    mid: { label: '2 stories or steep slope', multiplier: [1.1, 1.2] },
    high: { label: '2+ stories and steep', multiplier: [1.2, 1.35] },
  },

  // Step 5 — urgency multipliers [low, high]
  urgency: {
    emergency: { label: 'Leaking now', multiplier: [1.15, 1.3] },
    soon: { label: 'Within 2 weeks', multiplier: [1, 1] },
    planning: { label: 'Planning ahead', multiplier: [1, 1] },
  },
};

/* Business details used in sms: links and messages */
const BUSINESS = {
  name: 'Lone Star Sample Roofing',
  smsNumber: '+12145550100',
  phoneDisplay: '(214) 555-0100',
};

/* ===================================================================== */

(function () {
  'use strict';

  const card = document.querySelector('.calc-card');
  if (!card) return;

  const steps = Array.from(card.querySelectorAll('.calc-step'));
  const stepCount = card.querySelector('[data-step-count]');
  const progress = card.querySelector('[data-calc-progress]');
  const progressBar = card.querySelector('[data-progress-bar]');
  const nav = card.querySelector('[data-calc-nav]');
  const backBtn = card.querySelector('[data-back]');
  const resultWrap = card.querySelector('[data-result-summary]');
  const lowEl = card.querySelector('[data-low]');
  const highEl = card.querySelector('[data-high]');
  const liveEl = card.querySelector('[data-live]');
  const summaryList = card.querySelector('[data-summary]');
  const smsLink = card.querySelector('[data-sms-estimate]');
  const restartBtn = card.querySelector('[data-restart]');
  const form = card.querySelector('[data-lead-form]');
  const statusEl = card.querySelector('[data-form-status]');

  const answers = { service: null, size: null, material: null, height: null, urgency: null };
  let history = []; // stack of visited step names
  let countFrame = 0;
  let stepLock = false; // ignore double taps while a step is changing

  // Lead form stays hidden until an estimate is shown (visible without JS).
  form.hidden = true;

  /* ---------- helpers ---------- */
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function stepOrder() {
    const svc = answers.service && PRICING.services[answers.service];
    const order = ['service', 'size'];
    if (!svc || svc.usesMaterial) order.push('material');
    order.push('height', 'urgency');
    return order;
  }

  function money(n) {
    return PRICING.currency + Math.round(n).toLocaleString(PRICING.locale);
  }

  function calcRange() {
    const svc = PRICING.services[answers.service];
    const base = svc.sizes[answers.size];
    const mat = svc.usesMaterial ? svc.materials[answers.material] : [1, 1];
    const hgt = PRICING.height[answers.height].multiplier;
    const urg = PRICING.urgency[answers.urgency].multiplier;
    const r = PRICING.roundTo;
    const low = Math.floor((base[0] * mat[0] * hgt[0] * urg[0]) / r) * r;
    const high = Math.ceil((base[1] * mat[1] * hgt[1] * urg[1]) / r) * r;
    return [low, high];
  }

  function summaryItems() {
    const svc = PRICING.services[answers.service];
    const items = [
      ['Service', svc.label],
      ['Size', PRICING.sizes[answers.size]],
    ];
    if (svc.usesMaterial) items.push(['Material', PRICING.materials[answers.material]]);
    items.push(['Roof', PRICING.height[answers.height].label]);
    items.push(['Timing', PRICING.urgency[answers.urgency].label]);
    return items;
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

  // Count the range up from ~60% to its final value (screen readers get the
  // final text once, via the aria-live region, not every frame).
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

  /* ---------- rendering ---------- */
  function showStep(name, focus, dir) {
    const order = stepOrder();
    const index = order.indexOf(name);

    cancelAnimationFrame(countFrame);
    steps.forEach(function (s) { s.hidden = s.dataset.step !== name; });
    resultWrap.hidden = true;
    form.hidden = true;
    progress.hidden = false;
    nav.hidden = history.length === 0;
    liveEl.textContent = '';

    stepCount.textContent = 'Step ' + (index + 1) + ' of ' + order.length;
    progressBar.style.width = ((index + 1) / order.length) * 100 + '%';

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

    // "Text this estimate" — prefilled sms body
    const body =
      'Hi ' + BUSINESS.name + ', I got an instant estimate on your website: ' +
      items.map(function (it) { return it[1]; }).join(', ') +
      '. Estimate: ' + rangeText + '. Can I book a free inspection?';
    smsLink.href = 'sms:' + BUSINESS.smsNumber + '?&body=' + encodeURIComponent(body);

    // Copy answers into the Netlify form's hidden fields
    const svc = PRICING.services[answers.service];
    form.elements.service.value = svc.label;
    form.elements.roof_size.value = PRICING.sizes[answers.size];
    form.elements.material.value = svc.usesMaterial ? PRICING.materials[answers.material] : 'n/a';
    form.elements.stories_pitch.value = PRICING.height[answers.height].label;
    form.elements.urgency.value = PRICING.urgency[answers.urgency].label;
    form.elements.estimate.value = rangeText;

    resultWrap.hidden = false;
    form.hidden = false;
    statusEl.textContent = '';
    statusEl.className = 'form-status';

    animateIn(resultWrap, 'is-revealed');
    animateRange(range[0], range[1]);
    liveEl.textContent = 'Your estimated price range is ' + money(range[0]) + ' to ' + money(range[1]) +
      '. Estimate only — final price confirmed after a free inspection.';

    resultWrap.scrollIntoView({ block: 'start', behavior: scrollBehavior() });
    resultWrap.focus({ preventScroll: true });
  }

  function next(fromStep) {
    const order = stepOrder();
    const i = order.indexOf(fromStep);
    history.push(fromStep);
    if (i < order.length - 1) {
      showStep(order[i + 1], true, 'fwd');
    } else {
      showResult();
    }
  }

  function restart() {
    answers.service = answers.size = answers.material = answers.height = answers.urgency = null;
    history = [];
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
      btn.setAttribute('aria-pressed', 'true');
      if (name === 'service' && !PRICING.services[btn.dataset.value].usesMaterial) {
        answers.material = null;
      }
      // brief pause so the tap feedback is visible before the step changes
      setTimeout(function () { stepLock = false; next(name); }, reducedMotion.matches ? 0 : 140);
    });
  });

  backBtn.addEventListener('click', function () {
    const prev = history.pop();
    if (prev) showStep(prev, true, 'back');
  });

  restartBtn.addEventListener('click', restart);

  // Service cards preselect step 1 and jump to step 2
  document.querySelectorAll('[data-preselect]').forEach(function (link) {
    link.addEventListener('click', function () {
      answers.service = link.dataset.preselect;
      answers.size = answers.material = answers.height = answers.urgency = null;
      history = ['service'];
      showStep('size', false, 'fwd');
    });
  });

  // Hero CTA: always start from step 1 if no estimate is in progress
  document.querySelectorAll('[data-start-estimate]').forEach(function (link) {
    link.addEventListener('click', function () {
      if (!answers.service) showStep('service', false);
    });
  });

  // Netlify form submit via fetch (falls back to normal POST if fetch is missing)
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
        form.querySelectorAll('.field').forEach(function (f) { f.hidden = true; });
        submitBtn.hidden = true;
        statusEl.className = 'form-status ok';
        statusEl.textContent = 'Thanks! Your details have been sent. We\'ll call you at the time you chose.';
      })
      .catch(function () {
        statusEl.className = 'form-status err';
        statusEl.textContent = 'Sorry, that didn\'t send. Please call or text ' + BUSINESS.phoneDisplay + ' instead.';
      })
      .finally(function () { submitBtn.disabled = false; });
  });

  /* ---------- init ---------- */
  showStep('service', false);

  // After a no-JS-style POST redirect (?sent=1), confirm submission
  if (/[?&]sent=1\b/.test(window.location.search)) {
    steps.forEach(function (s) { s.hidden = true; });
    progress.hidden = true;
    form.hidden = false;
    form.querySelectorAll('.field').forEach(function (f) { f.hidden = true; });
    form.querySelector('[type="submit"]').hidden = true;
    statusEl.className = 'form-status ok';
    statusEl.textContent = 'Thanks! Your details have been sent. We\'ll call you at the time you chose.';
  }
})();
