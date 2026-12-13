/* =====================================================================
   Promax Roofing & Construction — Oklahoma City, OK (preview concept)
   Instant quote calculator + free inspection form
   ===================================================================== */

/* ---------------------------------------------------------------------
   PRICING CONFIG — every price range for this demo lives here.
   All numbers are PLACEHOLDERS (USD) — replace with the client's real
   prices before going live. Nothing else in this file or the HTML
   contains prices.

   Steps: service → (hail/storm only: insurance claim?) → home size
          → (roof services only: material) → stories → urgency

   How a range is calculated:
     base  = basis table for the service, by home size
     low   = base[0] x material[basis][0] x stories[0] x urgency[0]
     high  = base[1] x material[basis][1] x stories[1] x urgency[1]
   (services without the material step use a material multiplier of 1)
   low is rounded DOWN and high rounded UP to `roundTo`.

   Hail/storm damage shows the replacement range for the home (what a
   claim usually covers when hail totals a roof) plus a line with the
   repair range in case the inspection finds only minor damage.
   --------------------------------------------------------------------- */
const PRICING = {
  currency: '$',
  locale: 'en-US',
  roundTo: 50,

  // Step 1 — service. `basis` picks the price table below.
  services: {
    storm: {
      label: 'Hail / storm damage',
      basis: 'replacement',
      askInsurance: true,      // adds the "Filing an insurance claim?" step
      askMaterial: true,       // adds the roof material step
      showRepairNote: true,    // also show the repair range as a note
      roof: true,              // roof job: "water coming in" callout on ASAP
      resultLabel: 'Estimated range if your roof needs replacing',
    },
    replacement: {
      label: 'Roof replacement',
      basis: 'replacement',
      askMaterial: true,
      roof: true,
      resultLabel: 'Your estimated price range',
    },
    repair: {
      label: 'Roof repair',
      basis: 'repair',
      askMaterial: true,
      roof: true,
      resultLabel: 'Your estimated price range',
    },
    painting: {
      label: 'Exterior painting',
      basis: 'painting',
      askMaterial: false,      // material doesn't matter for paint
      roof: false,
      resultLabel: 'Your estimated price range',
    },
  },

  // Price tables [low, high] for an asphalt-shingle, 1-story home
  basis: {
    replacement: {
      small: [8000, 14000],    // under 1,500 sq ft
      medium: [12000, 19000],  // 1,500–2,500 sq ft
      large: [16000, 26000],   // 2,500+ sq ft
    },
    repair: {
      small: [350, 1500],      // repairs: one range whatever the home size
      medium: [350, 1500],
      large: [350, 1500],
    },
    painting: {
      small: [3000, 6500],     // under 1,500 sq ft
      medium: [4500, 8500],    // 1,500–2,500 sq ft
      large: [6500, 12000],    // 2,500+ sq ft
    },
  },

  // Step 2 (hail/storm only) — insurance claim. No price change;
  // showNote shows the insurance note on the result.
  insurance: {
    yes: { label: 'Yes', showNote: true },
    unsure: { label: 'Not sure', showNote: true },
    no: { label: 'No', showNote: false },
  },

  // Step 3 — home size labels
  sizes: {
    small: 'Under 1,500 sq ft',
    medium: '1,500–2,500 sq ft',
    large: '2,500+ sq ft',
  },

  // Step 4 (roof services only) — material multipliers [low, high] per price table
  materials: {
    asphalt: { label: 'Asphalt shingle', replacement: [1, 1], repair: [1, 1] },
    metal: { label: 'Metal', replacement: [1.8, 1.8], repair: [1, 1] },
  },

  // Step 5 — stories multipliers [low, high]
  stories: {
    one: { label: '1 story', multiplier: [1, 1] },
    two: { label: '2+ stories', multiplier: [1.15, 1.15] },
  },

  // Step 6 — urgency multipliers [low, high]. leakCallout shows the
  // "call or text now" note on the result for roof jobs.
  urgency: {
    asap: { label: 'As soon as possible', multiplier: [1, 1], leakCallout: true },
    soon: { label: 'Within a few weeks', multiplier: [1, 1], leakCallout: false },
    planning: { label: 'Just planning ahead', multiplier: [1, 1], leakCallout: false },
  },
};

/* Business details used in sms: links and messages */
const BUSINESS = {
  name: 'Promax Roofing',
  smsNumber: '+14052481992',
  phoneDisplay: '(405) 248-1992',
  // Open/closed badge always uses the business's own clock (Oklahoma City),
  // never the visitor's.
  timeZone: 'America/Chicago',
  // Opening hours by day (0 = Sunday). Must match the page and the JSON-LD.
  hours: {
    0: null,
    1: ['08:00', '18:00'], 2: ['08:00', '18:00'], 3: ['08:00', '18:00'],
    4: ['08:00', '18:00'], 5: ['08:00', '18:00'], 6: ['08:00', '18:00'],
  },
};

/* ---------- Open now / closed (Oklahoma City time) ---------- */
(function () {
  'use strict';

  const chips = document.querySelectorAll('[data-open-chip]');
  if (!chips.length) return;
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  function toMin(hhmm) { const p = hhmm.split(':'); return +p[0] * 60 + +p[1]; }
  function clock(hhmm) {
    const p = hhmm.split(':');
    const h = +p[0];
    return (h % 12 || 12) + (p[1] === '00' ? '' : ':' + p[1]) + ' ' + (h < 12 ? 'am' : 'pm');
  }

  function businessNow() {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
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
    const now = businessNow();
    if (!now) return null;
    const today = BUSINESS.hours[now.day];
    if (today && now.min >= toMin(today[0]) && now.min < toMin(today[1])) {
      return { open: true, text: 'Open now · until ' + clock(today[1]) };
    }
    if (today && now.min < toMin(today[0])) {
      return { open: false, text: 'Closed now · opens ' + clock(today[0]) + ' today' };
    }
    for (let i = 1; i <= 7; i++) {
      const d = (now.day + i) % 7;
      const h = BUSINESS.hours[d];
      if (h) {
        return { open: false, text: 'Closed now · opens ' + (i === 1 ? 'tomorrow' : DAYS[d]) + ' ' + clock(h[0]) };
      }
    }
    return null;
  }

  function render() {
    const st = openStatus();
    if (!st) return; // keep the static hours text
    chips.forEach(function (el) {
      el.classList.toggle('is-open', st.open);
      el.classList.toggle('is-closed', !st.open);
      el.querySelector('[data-open-status]').textContent = st.text;
    });
  }
  render();
  setInterval(render, 60000);
})();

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
  const resultWrap = card.querySelector('[data-result]');
  const resultLabel = card.querySelector('[data-result-label]');
  const lowEl = card.querySelector('[data-low]');
  const highEl = card.querySelector('[data-high]');
  const liveEl = card.querySelector('[data-live]');
  const summaryList = card.querySelector('[data-summary]');
  const repairNote = card.querySelector('[data-repair-note]');
  const insuranceNote = card.querySelector('[data-insurance-note]');
  const leakNote = card.querySelector('[data-leak-note]');
  const smsLink = card.querySelector('[data-sms-estimate]');
  const restartBtn = card.querySelector('[data-restart]');

  const formCard = document.getElementById('book');
  const form = document.querySelector('[data-lead-form]');
  const formIntro = document.querySelector('[data-form-intro]');
  const attachedEl = document.querySelector('[data-attached]');
  const statusEl = document.querySelector('[data-form-status]');

  const answers = {};
  let history = []; // stack of visited step names
  let countFrame = 0;
  let stepLock = false; // ignore double taps while a step is changing

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const SENT_MSG = 'Thanks! We\'ve got your details and we\'ll call you at the time you chose to book your free inspection. ' +
    'Need us sooner? Call or text ' + BUSINESS.phoneDisplay + ', Mon–Sat 8 am–6 pm.';

  /* ---------- helpers ---------- */
  // Step order depends on the service (hail/storm adds insurance, painting skips material)
  function order() {
    const svc = PRICING.services[answers.service];
    const list = ['service'];
    if (svc && svc.askInsurance) list.push('insurance');
    list.push('size');
    if (!svc || svc.askMaterial) list.push('material');
    return list.concat(['stories', 'urgency']);
  }

  function money(n) {
    return PRICING.currency + Math.round(n).toLocaleString(PRICING.locale);
  }

  function rangeFor(basis) {
    const svc = PRICING.services[answers.service];
    const base = PRICING.basis[basis][answers.size];
    const mat = svc.askMaterial ? PRICING.materials[answers.material][basis] : [1, 1];
    const st = PRICING.stories[answers.stories].multiplier;
    const ur = PRICING.urgency[answers.urgency].multiplier;
    const r = PRICING.roundTo;
    // round to cents first so float noise (e.g. 13799.999…) doesn't drop a step
    const low = Math.round(base[0] * mat[0] * st[0] * ur[0] * 100) / 100;
    const high = Math.round(base[1] * mat[1] * st[1] * ur[1] * 100) / 100;
    return [Math.floor(low / r) * r, Math.ceil(high / r) * r];
  }

  function rangeText(range) {
    return money(range[0]) + ' – ' + money(range[1]);
  }

  function summaryItems() {
    const svc = PRICING.services[answers.service];
    const items = [['Service', svc.label]];
    if (svc.askInsurance) items.push(['Insurance claim', PRICING.insurance[answers.insurance].label]);
    items.push(['Home size', PRICING.sizes[answers.size]]);
    if (svc.askMaterial) items.push(['Material', PRICING.materials[answers.material].label]);
    items.push(
      ['Stories', PRICING.stories[answers.stories].label],
      ['Timing', PRICING.urgency[answers.urgency].label]
    );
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
    if (top < 30 || top > window.innerHeight * 0.5) {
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

  // Put calculator answers into the lead form's hidden fields (or reset them)
  function attachToForm(text) {
    const f = form.elements;
    const names = ['service', 'insurance_claim', 'home_size', 'material', 'stories', 'urgency', 'estimate'];
    if (!text) {
      names.forEach(function (n) { f[n].value = 'Not completed'; });
      attachedEl.hidden = true;
      attachedEl.textContent = '';
      return;
    }
    const svc = PRICING.services[answers.service];
    f.service.value = svc.label;
    f.insurance_claim.value = svc.askInsurance ? PRICING.insurance[answers.insurance].label : 'n/a';
    f.home_size.value = PRICING.sizes[answers.size];
    f.material.value = svc.askMaterial ? PRICING.materials[answers.material].label : 'n/a';
    f.stories.value = PRICING.stories[answers.stories].label;
    f.urgency.value = PRICING.urgency[answers.urgency].label;
    f.estimate.value = text;
    attachedEl.hidden = false;
    attachedEl.textContent = 'Your estimate is attached: ' +
      summaryItems().map(function (it) { return it[1]; }).join(' · ') + ' · ' + text.replace(/ – /g, ' – ') + '.';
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

    stepCount.textContent = 'Step ' + (index + 1) + ' of ' + total;
    progressBar.style.width = ((index + 1) / (total + 1)) * 100 + '%';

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
    const svc = PRICING.services[answers.service];
    const range = rangeFor(svc.basis);
    const text = rangeText(range);
    const items = summaryItems();
    const insured = svc.askInsurance && PRICING.insurance[answers.insurance].showNote;
    const leaking = svc.roof && PRICING.urgency[answers.urgency].leakCallout;
    let repairText = '';

    steps.forEach(function (s) { s.hidden = true; });
    progressBar.style.width = '100%';
    stepCount.textContent = 'Your estimate is ready';
    nav.hidden = false;

    resultLabel.textContent = svc.resultLabel;

    if (svc.showRepairNote) {
      repairText = 'If the inspection finds only minor damage, a repair typically runs ' +
        rangeText(rangeFor('repair')) + '.';
      repairNote.textContent = repairText.replace(/ – /g, ' – '); // keep the range together
    }
    repairNote.hidden = !svc.showRepairNote;
    insuranceNote.hidden = !insured;
    leakNote.hidden = !leaking;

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
      items.map(function (it) { return it[0] + ': ' + it[1]; }).join(', ') +
      '. Estimate: ' + text + '. Can I book a free inspection?';
    smsLink.href = 'sms:' + BUSINESS.smsNumber + '?&body=' + encodeURIComponent(body);

    attachToForm(text);

    resultWrap.hidden = false;
    animateIn(resultWrap, 'is-revealed');
    animateRange(range[0], range[1]);
    liveEl.textContent = svc.resultLabel + ': ' + money(range[0]) + ' to ' + money(range[1]) +
      '. Estimate only — final price confirmed after a free inspection.' +
      (repairText ? ' ' + repairText : '') +
      (insured ? ' ' + insuranceNote.textContent.trim() : '') +
      (leaking ? ' Water coming in right now? Call or text ' + BUSINESS.phoneDisplay + ' now.' : '');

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
        const svc = PRICING.services[answers.service];
        if (!svc.askInsurance) delete answers.insurance;
        if (!svc.askMaterial) delete answers.material;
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

  // "Book my free inspection" on the result: move to the form, focus the name field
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
      showStep(order()[1], false, 'fwd');
    });
  });

  // Hero CTA: start from step 1 if no estimate is in progress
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
        statusEl.textContent = 'Sorry, that didn\'t send. Please call or text ' + BUSINESS.phoneDisplay + ' instead.';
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

  // After a no-JS POST redirect (?sent=1), confirm submission
  if (/[?&]sent=1\b/.test(window.location.search)) showSent();
})();
