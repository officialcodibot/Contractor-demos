/* =====================================================================
   AD Heating Services LTD — Brinsworth, Rotherham (preview concept)
   Instant quote calculator, call-back form and 24-hour status
   ===================================================================== */

/* ---------------------------------------------------------------------
   PRICING CONFIG — every price range for this demo lives here.
   All numbers are PLACEHOLDERS in GBP, INCLUDING VAT. Replace them with
   the client's real prices before going live. Nothing else in this file
   or the HTML contains prices.

   Steps: service → property type → bedrooms → urgency

   How a range is calculated:
     base  = service.byBedrooms[bedrooms]  (installs: sized by bedrooms)
             or service.range              (repairs, servicing, LPG:
                                            bedrooms don't change the price)
     scale = property[choice].scale        (all 1 for now)
     urg   = urgency[choice].multiplier    (all 1: no out-of-hours surcharge)
     low   = base[0] x scale[0] x urg[0]  → rounded DOWN to roundTo
     high  = base[1] x scale[1] x urg[1]  → rounded UP to roundTo
   --------------------------------------------------------------------- */
const PRICING = {
  currency: '£',
  locale: 'en-GB',
  vatLabel: 'inc. VAT',

  // Step 1 — service.
  //   range       [low, high] in £ inc. VAT (when bedrooms don't matter)
  //   byBedrooms  { small, three, large } ranges; together they cover the
  //               service's overall placeholder range
  //   note        extra line shown with the result (no prices in notes)
  //   roundTo     rounding for the final numbers
  services: {
    combi: {
      label: 'New boiler (combi swap)',
      // overall £2,000–£3,500
      byBedrooms: { small: [2000, 2800], three: [2300, 3100], large: [2700, 3500] },
      roundTo: 50,
    },
    conversion: {
      label: 'Tank to combi conversion',
      // overall £2,800–£4,500
      byBedrooms: { small: [2800, 3700], three: [3100, 4100], large: [3500, 4500] },
      roundTo: 50,
      note: 'A conversion usually means taking out the old tanks and cylinder. Richard will check your water pressure on the visit.',
    },
    system: {
      label: 'System boiler + unvented cylinder',
      // overall £3,500–£6,000
      byBedrooms: { small: [3500, 4800], three: [3900, 5300], large: [4500, 6000] },
      roundTo: 50,
    },
    repair: {
      label: 'Boiler repair',
      range: [120, 400],
      roundTo: 10,
      note: 'Parts make the biggest difference to the final cost of a repair.',
    },
    servicing: {
      label: 'Boiler service',
      range: [80, 120],
      roundTo: 5,
    },
    lpg: {
      label: 'LPG work',
      range: [150, 600],
      roundTo: 10,
    },
    heatpump: {
      label: 'Air source heat pump',
      // overall £8,000–£14,000, BEFORE any grants
      byBedrooms: { small: [8000, 11000], three: [9000, 12500], large: [10500, 14000] },
      roundTo: 100,
      note: 'Price shown is before any grants. Ask Richard about grants.',
    },
  },

  // Step 2 — property type. scale [low, high]; all 1 until the client
  // says property type changes their prices.
  property: {
    flat: { label: 'Flat', scale: [1, 1] },
    terraced: { label: 'Terraced', scale: [1, 1] },
    semi: { label: 'Semi-detached', scale: [1, 1] },
    detached: { label: 'Detached', scale: [1, 1] },
    bungalow: { label: 'Bungalow', scale: [1, 1] },
  },

  // Step 3 — bedrooms (labels only; ranges live on each service above)
  bedrooms: {
    small: { label: '1–2 bedrooms' },
    three: { label: '3 bedrooms' },
    large: { label: '4+ bedrooms' },
  },

  // Step 4 — urgency. multiplier [low, high]; no surcharge in this demo.
  // urgent: true shows the "call or WhatsApp Richard now" box.
  // labelBy: different wording for some services. notUrgentFor: services
  // where "now" just means "as soon as possible" (no urgent box).
  urgency: {
    now: {
      label: 'No heat or hot water now',
      labelBy: {
        servicing: 'As soon as possible',
        heatpump: 'As soon as possible',
      },
      multiplier: [1, 1],
      urgent: true,
      notUrgentFor: ['servicing', 'heatpump'],
    },
    week: { label: 'This week', multiplier: [1, 1], urgent: false },
    planning: { label: 'Just planning', multiplier: [1, 1], urgent: false },
  },
};

/* Business details and fixed copy used in messages (no prices here) */
const BUSINESS = {
  name: 'Richard',
  waNumber: '447810895628', // wa.me format: country code, no + or spaces
  phoneDisplay: '07810 895628',
  timeZone: 'Europe/London',
  hoursText: 'Open 24 hours, 7 days.', // must match the page and the JSON-LD
  urgentText: 'Open 24 hours. Call or WhatsApp Richard now.',
  bedHintInstall: 'Bedrooms are a good guide to how much heat and hot water you need.',
  bedHintOther: 'Rough is fine. It helps Richard plan the visit.',
};

/* ===================================================================== */

(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function scrollBehavior() { return reducedMotion.matches ? 'auto' : 'smooth'; }

  function waLink(text) {
    return 'https://wa.me/' + BUSINESS.waNumber + '?text=' + encodeURIComponent(text);
  }

  /* ---------- 24-hour status with the local (UK) time ---------- */
  function ukClock() {
    try {
      return new Intl.DateTimeFormat('en-GB', {
        timeZone: BUSINESS.timeZone, hour: 'numeric', minute: '2-digit', hour12: true,
      }).format(new Date()).replace(/\s/g, '').toLowerCase();
    } catch (e) {
      return '';
    }
  }

  function renderStatus() {
    const t = ukClock();
    const text = 'Open now · 24 hours' + (t ? ' · it\'s ' + t + ' in Rotherham' : '');
    document.querySelectorAll('[data-open-status]').forEach(function (el) {
      el.textContent = el.dataset.openStatus === 'short' ? 'Open now · 24 hours, 7 days' : text;
    });
  }
  renderStatus();
  setInterval(renderStatus, 30000);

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
  const waEstimate = card.querySelector('[data-wa-estimate]');
  const waUrgent = card.querySelector('[data-wa-urgent]');
  const restartBtn = card.querySelector('[data-restart]');
  const nowLabel = card.querySelector('[data-now-label]');
  const bedHint = card.querySelector('[data-bed-hint]');

  const formCard = document.getElementById('book');
  const form = document.querySelector('[data-lead-form]');
  const attachedEl = document.querySelector('[data-attached]');
  const statusEl = document.querySelector('[data-form-status]');

  const answers = {};
  let history = []; // stack of visited step names
  let countFrame = 0;
  let stepLock = false; // ignore double taps while a step is changing

  const SENT_MSG = 'Thanks! Richard has your details and will call you back at the time you chose. ' +
    'Can\'t wait? Call or WhatsApp ' + BUSINESS.phoneDisplay + ', open 24 hours.';

  /* ---------- helpers ---------- */
  function svc() { return PRICING.services[answers.service]; }

  // Same four steps for every service
  function order() {
    return ['service', 'property', 'bedrooms', 'urgency'];
  }

  function money(n) {
    return PRICING.currency + Math.round(n).toLocaleString(PRICING.locale);
  }

  function range() {
    const s = svc();
    const base = s.byBedrooms ? s.byBedrooms[answers.bedrooms] : s.range;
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

  function summaryItems() {
    const s = svc();
    return [
      ['Job', s.label],
      ['Property', PRICING.property[answers.property].label],
      ['Bedrooms', PRICING.bedrooms[answers.bedrooms].label],
      ['Timing', urgencyLabel(answers.urgency)],
    ];
  }

  function extraNoteText() {
    return svc().note || '';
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
    const names = ['service', 'property_type', 'bedrooms', 'urgency', 'estimate'];
    if (!text) {
      names.forEach(function (n) { f[n].value = 'Not completed'; });
      attachedEl.hidden = true;
      attachedEl.textContent = '';
      return;
    }
    const s = svc();
    f.service.value = s.label;
    f.property_type.value = PRICING.property[answers.property].label;
    f.bedrooms.value = PRICING.bedrooms[answers.bedrooms].label;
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
    if (name === 'bedrooms') bedHint.textContent = svc() && svc().byBedrooms ? BUSINESS.bedHintInstall : BUSINESS.bedHintOther;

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
    const uText = BUSINESS.urgentText;
    urgentText.textContent = uText;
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
    waUrgent.href = waLink('Hi ' + BUSINESS.name + ', I\'ve got no heat or hot water and need help as soon as possible. ' + details + '.');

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

  // Service links preselect step 1 and jump to step 2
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
