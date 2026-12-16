/* =====================================================================
   East Midlands Gas Services Ltd — Mansfield, Nottinghamshire (preview concept)
   Instant quote calculator, call-back form and the hob-burner quick picks
   ===================================================================== */

/* ---------------------------------------------------------------------
   PRICING CONFIG — every price range for this demo lives here.
   All numbers are guide ranges in GBP, INCLUDING VAT, as supplied for the
   demo. Nothing else in this file or the HTML contains prices.

   Steps (4): service → property type → one follow-up question → urgency

   Follow-up question per service (see QUESTIONS below):
     new combi boiler   → bedrooms          (sets the price)
     radiators          → how many          (sets the price)
     cooker / hob fit   → which appliance   (sets the price)
     repair, service    → boiler type       (helps bring the right parts; does NOT change the price)
     gas pipe work      → what it's for     (does NOT change the price)
     plumbing repair    → what's the problem (does NOT change the price)

   How a range is calculated:
     base  = service.byBedrooms[bedrooms]                  (new combi)
             or PRICING.appliances[appliance].range        (cooker / hob / range cooker)
             or perRadiator x PRICING.radCount[n].count    (radiators)
             or service.range                              (everything else)
     scale = property[choice].scale        (all 1 for now)
     urg   = urgency[choice].multiplier    (all 1: no surcharge)
     low   = base[0] x scale[0] x urg[0]  → rounded DOWN to roundTo
     high  = base[1] x scale[1] x urg[1]  → rounded UP to roundTo
   --------------------------------------------------------------------- */
const PRICING = {
  currency: '£',
  locale: 'en-GB',
  vatLabel: 'inc. VAT',

  // Step 1 — service.
  //   detail      key of the follow-up question (QUESTIONS below)
  //   range       [low, high] in £ inc. VAT
  //   note        extra line shown with the result (no prices in notes)
  //   roundTo     rounding for the final numbers
  services: {
    repair: {
      label: 'Boiler repair or breakdown',
      detail: 'boilerType',
      range: [120, 400],
      roundTo: 10,
      note: 'Parts make the biggest difference to the final cost of a repair.',
    },
    service: {
      label: 'Boiler service',
      detail: 'boilerType',
      range: [80, 120],
      roundTo: 5,
    },
    combi: {
      label: 'New boiler (combi)',
      detail: 'bedrooms',
      // overall £2,000–£3,800, split by bedrooms (the splits stay inside the overall range)
      byBedrooms: { small: [2000, 2800], three: [2400, 3300], large: [2900, 3800] },
      roundTo: 50,
    },
    cooker: {
      label: 'Gas cooker, hob or range cooker fit',
      detail: 'appliance',
      roundTo: 10,
    },
    pipe: {
      label: 'Gas pipe or gas line work',
      detail: 'pipeFor',
      range: [150, 500],
      roundTo: 10,
      note: 'The length and route of the pipe make the biggest difference to the final cost.',
    },
    radiators: {
      label: 'Radiators',
      detail: 'radCount',
      perRadiator: [200, 450], // £ inc. VAT, each
      roundTo: 10,
    },
    plumbing: {
      label: 'Plumbing repair',
      detail: 'plumbProblem',
      range: [80, 250],
      roundTo: 10,
    },
  },

  // Step 3 (cooker fit) — which appliance. range [low, high] in £ inc. VAT.
  appliances: {
    cooker: { label: 'Freestanding gas cooker', range: [90, 180] },
    hob: { label: 'Gas hob', range: [90, 180] },
    range: {
      label: 'Range cooker',
      range: [150, 300],
      note: 'Range cookers are big and heavy, so mention any steps or narrow doorways when we talk it through.',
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

  // Step 3 (radiators) — count [min, max] multiplies perRadiator.
  // "4+" is priced for 4; the result explains each extra one.
  radCount: {
    one: { label: '1 radiator', count: [1, 1] },
    few: { label: '2–3 radiators', count: [2, 3] },
    many: { label: '4 or more radiators', count: [4, 4], plusMore: true },
  },

  // Step 4 — urgency. multiplier [low, high]; no surcharge in this demo.
  // urgent: true shows the "Open 24 hours. Call or WhatsApp now." box.
  // labelBy: different wording for some services.
  urgency: {
    now: {
      label: 'No heating or hot water now',
      labelBy: {
        service: 'As soon as possible',
        cooker: 'As soon as possible',
        pipe: 'As soon as possible',
        radiators: 'As soon as possible',
        plumbing: 'It\'s leaking or urgent now',
      },
      multiplier: [1, 1],
      urgent: true,
    },
    week: { label: 'This week', multiplier: [1, 1], urgent: false },
    planning: { label: 'Just planning', multiplier: [1, 1], urgent: false },
  },
};

/* Follow-up questions (no prices here). num = short badge text,
   icon = sprite id. Labels for radiators / appliances come from PRICING. */
const QUESTIONS = {
  bedrooms: {
    legend: 'How many bedrooms?',
    summary: 'Bedrooms',
    hint: 'Bedrooms are a good guide to how much heat and hot water you need.',
    options: [
      { value: 'small', num: '1–2', label: '1–2 bedrooms' },
      { value: 'three', num: '3', label: '3 bedrooms' },
      { value: 'large', num: '4+', label: '4 or more bedrooms' },
    ],
  },
  radCount: {
    legend: 'How many radiators?',
    summary: 'Radiators',
    hint: 'New, replacement or extra radiators all count.',
    options: [
      { value: 'one', num: '1' },
      { value: 'few', num: '2–3' },
      { value: 'many', num: '4+' },
    ],
  },
  appliance: {
    legend: 'What are we fitting?',
    summary: 'Appliance',
    options: [
      { value: 'cooker', icon: 'i-oven' },
      { value: 'hob', icon: 'i-hob' },
      { value: 'range', icon: 'i-range' },
    ],
  },
  boilerType: {
    legend: 'What kind of boiler is it?',
    summary: 'Boiler',
    hint: 'Not sure? No problem. It just helps us bring the right parts.',
    options: [
      { value: 'combi', icon: 'i-boiler', label: 'Combi (no hot water tank)' },
      { value: 'system', icon: 'i-cylinder', label: 'System (with a hot water cylinder)' },
      { value: 'regular', icon: 'i-tank', label: 'Regular (tank in the loft)' },
      { value: 'unsure', icon: 'i-alert', label: 'Not sure' },
    ],
  },
  pipeFor: {
    legend: 'What is the gas pipe for?',
    summary: 'Pipe for',
    options: [
      { value: 'appliance', icon: 'i-range', label: 'A new cooker, hob or range cooker' },
      { value: 'move', icon: 'i-pipe', label: 'Moving or extending an existing pipe' },
      { value: 'other', icon: 'i-alert', label: 'Something else' },
    ],
  },
  plumbProblem: {
    legend: 'What\'s the problem?',
    summary: 'Problem',
    hint: 'If water is leaking, turn it off at the stopcock (often under the kitchen sink).',
    options: [
      { value: 'leak', icon: 'i-drop', label: 'A leak' },
      { value: 'tap', icon: 'i-tap', label: 'Tap, toilet or cistern' },
      { value: 'pipe', icon: 'i-pipe', label: 'Pipework' },
      { value: 'other', icon: 'i-alert', label: 'Something else' },
    ],
  },
};

/* Business details (no prices here) */
const BUSINESS = {
  greeting: 'Hi',
  waNumber: '447923637238', // wa.me format: country code, no + or spaces
  phoneDisplay: '07923 637238',
  urgentText: 'Open 24 hours. Call or WhatsApp now.',
};

/* ===================================================================== */

(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function scrollBehavior() { return reducedMotion.matches ? 'auto' : 'smooth'; }

  function waLink(text) {
    return 'https://wa.me/' + BUSINESS.waNumber + '?text=' + encodeURIComponent(text);
  }

  /* ---------- Calculator ---------- */
  const card = document.querySelector('.calc-card');
  if (!card) return;

  const steps = Array.from(card.querySelectorAll('.calc-step'));
  const dynStep = card.querySelector('[data-step="dynamic"]');
  const dynLegend = card.querySelector('[data-dyn-legend]');
  const dynOptions = card.querySelector('[data-dyn-options]');
  const dynHint = card.querySelector('[data-dyn-hint]');
  const stepCount = card.querySelector('[data-step-count]');
  const progress = card.querySelector('[data-progress]');
  const nav = card.querySelector('[data-calc-nav]');
  const backBtn = card.querySelector('[data-back]');
  const resultWrap = card.querySelector('[data-result]');
  const lowEl = card.querySelector('[data-low]');
  const highEl = card.querySelector('[data-high]');
  const liveEl = card.querySelector('[data-live]');
  const summaryList = card.querySelector('[data-summary]');
  const extraNote = card.querySelector('[data-extra-note]');
  const urgentNote = card.querySelector('[data-urgent-note]');
  const waEstimate = card.querySelector('[data-wa-estimate]');
  const waUrgent = card.querySelector('[data-wa-urgent]');
  const restartBtn = card.querySelector('[data-restart]');
  const nowLabel = card.querySelector('[data-now-label]');

  const formCard = document.getElementById('book');
  const form = document.querySelector('[data-lead-form]');
  const attachedEl = document.querySelector('[data-attached]');
  const statusEl = document.querySelector('[data-form-status]');

  const answers = {};
  let history = []; // stack of visited step keys
  let countFrame = 0;
  let stepLock = false; // ignore double taps while a step is changing

  const SENT_MSG = 'Thanks! We have your details and will call you back at the time you chose. ' +
    'Can\'t wait? Call or WhatsApp ' + BUSINESS.phoneDisplay + ', we\'re open 24 hours.';

  /* ---------- helpers ---------- */
  function svc() { return PRICING.services[answers.service]; }

  // Step keys for the chosen service (always 4)
  function order() {
    const s = svc();
    return ['service', 'property', s ? s.detail : 'detail', 'urgency'];
  }

  function money(n) {
    return PRICING.currency + Math.round(n).toLocaleString(PRICING.locale);
  }

  function baseRange() {
    const s = svc();
    if (s.byBedrooms) return s.byBedrooms[answers.bedrooms];
    if (s.detail === 'appliance') return PRICING.appliances[answers.appliance].range;
    if (s.perRadiator) {
      const c = PRICING.radCount[answers.radCount].count;
      return [s.perRadiator[0] * c[0], s.perRadiator[1] * c[1]];
    }
    return s.range;
  }

  function range() {
    const s = svc();
    const base = baseRange();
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

  function optionLabel(key, value) {
    if (key === 'radCount') return PRICING.radCount[value].label;
    if (key === 'appliance') return PRICING.appliances[value].label;
    const o = QUESTIONS[key].options.find(function (x) { return x.value === value; });
    return o ? o.label : value;
  }

  function urgencyLabel(key) {
    const u = PRICING.urgency[key];
    return (u.labelBy && u.labelBy[answers.service]) || u.label;
  }

  function isUrgent() { return PRICING.urgency[answers.urgency].urgent; }

  function summaryItems() {
    const s = svc();
    return [
      ['Job', s.label],
      ['Property', PRICING.property[answers.property].label],
      [QUESTIONS[s.detail].summary, optionLabel(s.detail, answers[s.detail])],
      ['Timing', urgencyLabel(answers.urgency)],
    ];
  }

  function extraNoteText() {
    const s = svc();
    if (s.perRadiator) {
      const each = money(s.perRadiator[0]) + '–' + money(s.perRadiator[1]);
      return PRICING.radCount[answers.radCount].plusMore
        ? 'Shown for 4 radiators. Each extra radiator adds about ' + each + ' ' + PRICING.vatLabel + '.'
        : 'Radiators are priced at about ' + each + ' each, ' + PRICING.vatLabel + '.';
    }
    if (s.detail === 'appliance') return PRICING.appliances[answers.appliance].note || '';
    return s.note || '';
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

  // Progress: the brass gas line grows towards the flame
  function setProgress(index, total, done) {
    const p = done ? 100 : ((index + 0.5) / total) * 100;
    progress.style.setProperty('--p', p + '%');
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
    const items = summaryItems();
    f.service.value = items[0][1];
    f.property_type.value = items[1][1];
    f.details.value = items[2][0] + ': ' + items[2][1];
    f.urgency.value = items[3][1];
    f.estimate.value = text;
    attachedEl.hidden = false;
    attachedEl.textContent = 'Your estimate is attached: ' +
      items.map(function (it) { return it[1]; }).join(' · ') + ' · ' + text + '.';
  }

  // Fill the shared "dynamic" fieldset with a question from QUESTIONS
  function renderDynamic(key) {
    const q = QUESTIONS[key];
    const tiles = q.options.length === 4 && !q.options[0].num;
    dynStep.dataset.key = key;
    dynLegend.textContent = q.legend;
    dynOptions.innerHTML = '';
    dynOptions.className = 'options' + (tiles ? ' options-2col' : '');
    q.options.forEach(function (o) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'opt' + (tiles ? ' opt-tile' : '');
      b.dataset.value = o.value;
      if (o.num) {
        const n = document.createElement('span');
        n.className = 'opt-num';
        n.setAttribute('aria-hidden', 'true');
        n.textContent = o.num;
        b.appendChild(n);
      } else {
        const svgNS = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(svgNS, 'svg');
        svg.setAttribute('aria-hidden', 'true');
        const use = document.createElementNS(svgNS, 'use');
        use.setAttribute('href', '#' + o.icon);
        svg.appendChild(use);
        b.appendChild(svg);
      }
      const t = document.createElement('span');
      t.textContent = o.label || optionLabel(key, o.value);
      b.appendChild(t);
      b.setAttribute('aria-pressed', String(answers[key] === o.value));
      dynOptions.appendChild(b);
    });
    dynHint.textContent = q.hint || '';
    dynHint.hidden = !q.hint;
  }

  function stepEl(key) {
    return steps.find(function (s) { return s.dataset.step === key; }) || dynStep;
  }

  /* ---------- rendering ---------- */
  function showStep(key, focus, dir) {
    const list = order();
    const index = list.indexOf(key);

    cancelAnimationFrame(countFrame);
    const current = stepEl(key);
    if (current === dynStep) renderDynamic(key);
    steps.forEach(function (s) { s.hidden = s !== current; });
    resultWrap.hidden = true;
    nav.hidden = history.length === 0;
    liveEl.textContent = '';

    // after step 1, remind people which job they picked (handy after a burner or service link)
    stepCount.textContent = 'Step ' + (index + 1) + ' of ' + list.length + (index > 0 && svc() ? ' · ' + svc().label : '');
    setProgress(index, list.length, false);

    if (current !== dynStep) {
      current.querySelectorAll('.opt').forEach(function (b) {
        b.setAttribute('aria-pressed', String(answers[key] === b.dataset.value));
      });
    }
    if (key === 'urgency') nowLabel.textContent = urgencyLabel('now');

    if (dir) animateIn(current, dir === 'back' ? 'is-in-back' : 'is-in-fwd');

    if (focus) {
      keepCardInView();
      current.querySelector('legend').focus({ preventScroll: true });
    }
  }

  function urgentWaText(details) {
    const s = answers.service;
    let need = 'I need help as soon as possible. ';
    if (s === 'repair' || s === 'combi') need = 'I\'ve got no heating or hot water and need help as soon as possible. ';
    if (s === 'plumbing') need = 'I\'ve got an urgent plumbing problem and need help as soon as possible. ';
    return BUSINESS.greeting + ', ' + need + details + '.';
  }

  function showResult() {
    const items = summaryItems();
    const note = extraNoteText();
    const urgent = isUrgent();
    const details = items.map(function (it) { return it[0] + ': ' + it[1]; }).join(', ');
    const rg = range();
    const text = rangeText(rg);

    steps.forEach(function (st) { st.hidden = true; });
    setProgress(0, 1, true);
    stepCount.textContent = 'Your estimate is ready';
    nav.hidden = false;

    extraNote.textContent = note;
    extraNote.hidden = !note;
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

    waEstimate.href = waLink(BUSINESS.greeting + ', I got an instant estimate on your website. ' +
      details + '. Estimate: ' + text + '. Could you give me a call back?');
    waUrgent.href = waLink(urgentWaText(details));
    animateRange(rg[0], rg[1], svc().roundTo);

    attachToForm(text);

    resultWrap.hidden = false;
    animateIn(resultWrap, 'is-revealed');
    liveEl.textContent = 'Your estimated price range: ' + money(rg[0]) + ' to ' + money(rg[1]) +
      ', including VAT. Estimate only. Final price confirmed after an on-site visit.' +
      (note ? ' ' + note : '') + (urgent ? ' ' + BUSINESS.urgentText + ' ' + BUSINESS.phoneDisplay + '.' : '');

    card.scrollIntoView({ block: 'start', behavior: scrollBehavior() });
    resultWrap.focus({ preventScroll: true });
  }

  function next(fromKey) {
    const list = order();
    const i = list.indexOf(fromKey);
    history.push(fromKey);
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

  // Pick a service from outside the calculator and go straight to step 2
  function preselect(service) {
    clearAnswers();
    answers.service = service;
    history = ['service'];
    attachToForm(null);
    showStep('property', false, 'fwd');
  }

  function focusCurrentLegend() {
    const legend = card.querySelector('.calc-step:not([hidden]) legend');
    if (legend) legend.focus({ preventScroll: true });
  }

  /* ---------- events ---------- */
  steps.forEach(function (step) {
    step.addEventListener('click', function (e) {
      const btn = e.target.closest('.opt');
      if (!btn || stepLock) return;
      stepLock = true;
      const key = step === dynStep ? step.dataset.key : step.dataset.step;
      // a new service changes the follow-up question: forget older answers
      if (key === 'service' && answers.service !== btn.dataset.value) {
        clearAnswers();
        history = [];
      }
      answers[key] = btn.dataset.value;
      step.querySelectorAll('.opt').forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      // brief pause so the tap feedback is visible before the step changes
      setTimeout(function () { stepLock = false; next(key); }, reducedMotion.matches ? 0 : 140);
    });
  });

  backBtn.addEventListener('click', function () {
    const prev = history.pop();
    if (prev) showStep(prev, true, 'back');
  });

  restartBtn.addEventListener('click', restart);

  // "Ask us to call me" on the result: move to the form, focus the name field
  card.querySelector('[data-to-book]').addEventListener('click', function (e) {
    e.preventDefault();
    formCard.scrollIntoView({ block: 'start', behavior: scrollBehavior() });
    form.elements.name.focus({ preventScroll: true });
  });

  // Service card links preselect step 1 and jump to step 2
  document.querySelectorAll('[data-preselect]').forEach(function (link) {
    link.addEventListener('click', function () {
      preselect(link.dataset.preselect);
      // move focus to the new question once the scroll has started
      setTimeout(focusCurrentLegend, 0);
    });
  });

  // Hero hob: the burner lights up, then we jump into the calculator with that job picked
  const burners = Array.from(document.querySelectorAll('[data-burner]'));
  burners.forEach(function (b) {
    b.addEventListener('click', function () {
      burners.forEach(function (o) { o.classList.toggle('is-lit', o === b); });
      preselect(b.dataset.burner);
      setTimeout(function () {
        card.scrollIntoView({ block: 'start', behavior: scrollBehavior() });
        focusCurrentLegend();
        // let the flame burn a moment longer, then turn it down
        setTimeout(function () { b.classList.remove('is-lit'); }, 1600);
      }, reducedMotion.matches ? 0 : 520);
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
