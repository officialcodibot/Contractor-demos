/* =====================================================================
   Golden Air Heating and Cooling LLC — Tulsa, OK (preview concept)
   Instant quote calculator + call-back form
   ===================================================================== */

/* ---------------------------------------------------------------------
   PRICING CONFIG — every price range for this demo lives here.
   All numbers are PLACEHOLDERS (USD) — replace with the client's real
   prices before going live. Nothing else in this file or the HTML
   contains prices.

   Steps: service
          → (new system only: furnace / AC / full system / heat pump)
          → (water heater only: tank / tankless)
          → home size
          → (not for water heaters: system age)
          → urgency

   How a range is calculated:
     base  = the service's range, or the chosen type's range
     scale = sizeScale[home size] when the service has scaleBySize: true
             (new system installs), otherwise [1, 1]
     low   = base[0] x scale[0] x urgency[0]  → rounded DOWN to roundTo
     high  = base[1] x scale[1] x urgency[1]  → rounded UP to roundTo
   Repairs, tune-ups and water heaters keep one range whatever the size.
   --------------------------------------------------------------------- */
const PRICING = {
  currency: '$',
  locale: 'en-US',

  // Step 1 — service.
  //   range       [low, high] when the service has no type step
  //   typeStep    'systemType' or 'heaterType' adds that step
  //   askAge      adds the system age step
  //   scaleBySize multiplies the range by sizeScale below
  //   repair      shows the "older systems" note when the age is 15+
  //   roundTo     rounding for the final numbers
  services: {
    heat: {
      label: 'No heat / furnace repair',
      range: [150, 650],
      askAge: true, scaleBySize: false, repair: true, roundTo: 1,
    },
    ac: {
      label: 'AC repair',
      range: [150, 650],
      askAge: true, scaleBySize: false, repair: true, roundTo: 1,
    },
    install: {
      label: 'New system install',
      typeStep: 'systemType',
      askAge: true, scaleBySize: true, repair: false, roundTo: 50,
    },
    water: {
      label: 'Water heater',
      typeStep: 'heaterType',
      askAge: false, scaleBySize: false, repair: false, roundTo: 50,
    },
    tuneup: {
      label: 'Tune-up',
      range: [89, 149],
      askAge: true, scaleBySize: false, repair: false, roundTo: 1,
    },
  },

  // Step 2 (new system only) — installed price ranges for a 1,500–2,500 sq ft home
  systemType: {
    furnace: { label: 'New furnace', range: [3500, 6500] },
    ac: { label: 'New AC', range: [4500, 8000] },
    full: { label: 'Full system (furnace + AC)', range: [7500, 13000] },
    heatpump: { label: 'Heat pump', range: [6000, 11000] },
  },

  // Step 2 (water heater only) — installed price ranges
  heaterType: {
    tank: { label: 'Tank water heater', range: [1400, 2800] },
    tankless: { label: 'Tankless water heater', range: [3000, 5500] },
  },

  // Step 3 — home size labels + install scaling [low, high]
  sizes: {
    small: { label: 'Under 1,500 sq ft', scale: [0.9, 0.9] },
    medium: { label: '1,500–2,500 sq ft', scale: [1, 1] },
    large: { label: '2,500+ sq ft', scale: [1.2, 1.2] },
  },

  // Step 4 (not for water heaters) — system age. No price change;
  // replaceNote shows the gentle "replace vs repair" note on repairs.
  ages: {
    young: { label: 'Under 10 years', replaceNote: false },
    mid: { label: '10–15 years', replaceNote: false },
    old: { label: '15+ years', replaceNote: true },
  },

  // Step 5 — urgency multipliers [low, high]. No emergency surcharge in
  // this demo; change the multipliers if the client charges one.
  // urgent: true shows the "open 24 hours, call or text now" box.
  // labelBy: a different wording for one service (keyed by service).
  urgency: {
    now: {
      label: 'No heat or cooling right now',
      labelBy: { water: 'No hot water or leaking right now' },
      multiplier: [1, 1], urgent: true,
    },
    week: { label: 'This week', multiplier: [1, 1], urgent: false },
    planning: { label: 'Just planning', multiplier: [1, 1], urgent: false },
  },
};

/* Business details and fixed copy used in messages */
const BUSINESS = {
  name: 'Golden Air',
  smsNumber: '+19184045667',
  phoneDisplay: '(918) 404-5667',
  urgentText: 'We\'re open 24 hours. Call or text now.',
  ageNote: 'Older systems often cost less to replace than to keep repairing. Ask Golden for both options.',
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
  const resultWrap = card.querySelector('[data-result]');
  const lowEl = card.querySelector('[data-low]');
  const highEl = card.querySelector('[data-high]');
  const liveEl = card.querySelector('[data-live]');
  const summaryList = card.querySelector('[data-summary]');
  const ageNote = card.querySelector('[data-age-note]');
  const urgentNote = card.querySelector('[data-urgent-note]');
  const urgentText = card.querySelector('[data-urgent-text]');
  const smsLink = card.querySelector('[data-sms-estimate]');
  const smsUrgent = card.querySelector('[data-sms-urgent]');
  const restartBtn = card.querySelector('[data-restart]');
  const urgentLabel = card.querySelector('[data-urgent-label]');

  const formCard = document.getElementById('book');
  const form = document.querySelector('[data-lead-form]');
  const attachedEl = document.querySelector('[data-attached]');
  const statusEl = document.querySelector('[data-form-status]');

  const answers = {};
  let history = []; // stack of visited step names
  let countFrame = 0;
  let stepLock = false; // ignore double taps while a step is changing

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const SENT_MSG = 'Thanks! Golden has your details and will call you back at the time you chose. ' +
    'Can\'t wait? Call or text ' + BUSINESS.phoneDisplay + '. We\'re open 24 hours.';

  /* ---------- helpers ---------- */
  function svc() { return PRICING.services[answers.service]; }

  // Step order depends on the service
  function order() {
    const s = svc();
    const list = ['service'];
    if (s && s.typeStep) list.push(s.typeStep);
    list.push('size');
    if (!s || s.askAge) list.push('age');
    list.push('urgency');
    return list;
  }

  function money(n) {
    return PRICING.currency + Math.round(n).toLocaleString(PRICING.locale);
  }

  function range() {
    const s = svc();
    const base = s.typeStep ? PRICING[s.typeStep][answers[s.typeStep]].range : s.range;
    const sc = s.scaleBySize ? PRICING.sizes[answers.size].scale : [1, 1];
    const ur = PRICING.urgency[answers.urgency].multiplier;
    const r = s.roundTo;
    // round to cents first so float noise (e.g. 5849.9999…) doesn't drop a step
    const low = Math.round(base[0] * sc[0] * ur[0] * 100) / 100;
    const high = Math.round(base[1] * sc[1] * ur[1] * 100) / 100;
    return [Math.floor(low / r) * r, Math.ceil(high / r) * r];
  }

  function rangeText(rg) {
    return money(rg[0]) + ' – ' + money(rg[1]);
  }

  function typeLabel() {
    const s = svc();
    return s.typeStep ? PRICING[s.typeStep][answers[s.typeStep]].label : '';
  }

  function urgencyLabel(key) {
    const u = PRICING.urgency[key];
    return (u.labelBy && u.labelBy[answers.service]) || u.label;
  }

  function summaryItems() {
    const s = svc();
    const items = [['Service', s.typeStep ? typeLabel() : s.label]];
    items.push(['Home size', PRICING.sizes[answers.size].label]);
    if (s.askAge) items.push(['System age', PRICING.ages[answers.age].label]);
    items.push(['Timing', urgencyLabel(answers.urgency)]);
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
    const names = ['service', 'system_type', 'home_size', 'system_age', 'urgency', 'estimate'];
    if (!text) {
      names.forEach(function (n) { f[n].value = 'Not completed'; });
      attachedEl.hidden = true;
      attachedEl.textContent = '';
      return;
    }
    const s = svc();
    f.service.value = s.label;
    f.system_type.value = s.typeStep ? typeLabel() : 'n/a';
    f.home_size.value = PRICING.sizes[answers.size].label;
    f.system_age.value = s.askAge ? PRICING.ages[answers.age].label : 'n/a';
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

    stepCount.textContent = 'Step ' + (index + 1) + ' of ' + total;
    progressBar.style.width = ((index + 1) / (total + 1)) * 100 + '%';

    // Reflect current selection on buttons
    const current = steps.find(function (s) { return s.dataset.step === name; });
    current.querySelectorAll('.opt').forEach(function (b) {
      b.setAttribute('aria-pressed', String(answers[name] === b.dataset.value));
    });

    if (name === 'urgency') urgentLabel.textContent = urgencyLabel('now');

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
    const showAge = s.repair && s.askAge && PRICING.ages[answers.age].replaceNote;
    const urgent = PRICING.urgency[answers.urgency].urgent;

    steps.forEach(function (st) { st.hidden = true; });
    progressBar.style.width = '100%';
    stepCount.textContent = 'Your estimate is ready';
    nav.hidden = false;

    ageNote.textContent = BUSINESS.ageNote;
    ageNote.hidden = !showAge;
    urgentText.textContent = BUSINESS.urgentText;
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

    // "Text this estimate" — prefilled sms body
    const details = items.map(function (it) { return it[0] + ': ' + it[1]; }).join(', ');
    const body = 'Hi ' + BUSINESS.name + ', I got an instant estimate on your website: ' +
      details + '. Estimate: ' + text + '. Can you call me back?';
    smsLink.href = 'sms:' + BUSINESS.smsNumber + '?&body=' + encodeURIComponent(body);
    const urgentBody = 'Hi ' + BUSINESS.name + ', I need help now. ' + details + '.';
    smsUrgent.href = 'sms:' + BUSINESS.smsNumber + '?&body=' + encodeURIComponent(urgentBody);

    attachToForm(text);

    resultWrap.hidden = false;
    animateIn(resultWrap, 'is-revealed');
    animateRange(rg[0], rg[1], s.roundTo);
    liveEl.textContent = 'Your estimated price range: ' + money(rg[0]) + ' to ' + money(rg[1]) +
      '. Estimate only. Final price confirmed once Golden has taken a look.' +
      (urgent ? ' ' + BUSINESS.urgentText.replace(/\.$/, ': ') + BUSINESS.phoneDisplay + '.' : '') +
      (showAge ? ' ' + BUSINESS.ageNote : '');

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
        ['systemType', 'heaterType', 'age'].forEach(function (k) {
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
        statusEl.textContent = 'Sorry, that didn\'t send. Please call or text ' + BUSINESS.phoneDisplay + ' instead.';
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
