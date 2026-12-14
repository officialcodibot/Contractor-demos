/* =====================================================================
   Sabre Heating Ltd — Sheffield (preview concept)
   Instant quote calculator, call-back form and "closes 5pm" status
   ===================================================================== */

/* ---------------------------------------------------------------------
   PRICING CONFIG — every price range for this demo lives here.
   All numbers are guide ranges in GBP, INCLUDING VAT, as supplied for the
   demo. Nothing else in this file or the HTML contains prices.

   Steps: service → property type → one follow-up question → urgency
     (commercial gas: service → premises → job type → urgency)

   Follow-up question per service (see QUESTIONS below):
     new boiler, boiler move, heat pump → bedrooms (sets the price)
     radiators                          → how many (sets the price)
     repair / service / cylinder / bathroom / commercial → a detail that
       helps the engineer plan the visit (does NOT change the price)

   How a range is calculated:
     base  = service.byBedrooms[bedrooms]                (installs)
             or perRadiator x PRICING.radCount[n].count  (radiators)
             or service.range                            (everything else)
     scale = property[choice].scale        (all 1 for now)
     urg   = urgency[choice].multiplier    (all 1: no surcharge)
     low   = base[0] x scale[0] x urg[0]  → rounded DOWN to roundTo
     high  = base[1] x scale[1] x urg[1]  → rounded UP to roundTo
   Commercial gas has no price: bespoke: true shows bespokeText instead.
   --------------------------------------------------------------------- */
const PRICING = {
  currency: '£',
  locale: 'en-GB',
  vatLabel: 'inc. VAT',

  // Step 1 — service.
  //   detail      key of the follow-up question (QUESTIONS below)
  //   range       [low, high] in £ inc. VAT
  //   byBedrooms  { small, three, large } ranges; together they span the
  //               service's overall range
  //   note        extra line shown with the result (no prices in notes)
  //   roundTo     rounding for the final numbers
  services: {
    combi: {
      label: 'New boiler (combi)',
      detail: 'bedrooms',
      // overall £2,000–£3,800
      byBedrooms: { small: [2000, 2800], three: [2400, 3300], large: [2900, 3800] },
      roundTo: 50,
    },
    move: {
      label: 'Boiler move (relocation)',
      detail: 'bedrooms',
      // overall £2,600–£4,800 (includes replacing the boiler)
      byBedrooms: { small: [2600, 3600], three: [3000, 4200], large: [3600, 4800] },
      roundTo: 50,
      note: 'Where the boiler can go depends on the flue and pipe runs. We\'ll look at the options with you on the visit.',
    },
    repair: {
      label: 'Boiler repair',
      detail: 'fault',
      range: [120, 400],
      roundTo: 10,
      note: 'Parts make the biggest difference to the final cost of a repair.',
    },
    servicing: {
      label: 'Boiler service',
      detail: 'lastService',
      range: [80, 120],
      roundTo: 5,
    },
    heatpump: {
      label: 'Air source heat pump',
      detail: 'bedrooms',
      // overall £8,000–£14,000, BEFORE any grants
      byBedrooms: { small: [8000, 11000], three: [9000, 12500], large: [10500, 14000] },
      roundTo: 100,
      note: 'Price shown is before any grants. Ask us about available grants.',
    },
    cylinder: {
      label: 'Unvented hot water cylinder',
      detail: 'bathrooms',
      range: [1800, 3200],
      roundTo: 50,
    },
    radiators: {
      label: 'Radiators',
      detail: 'radCount',
      perRadiator: [200, 450], // £ inc. VAT, each
      roundTo: 10,
    },
    bathroom: {
      label: 'Bathroom refurbishment',
      detail: 'bathPlan',
      range: [6000, 12000],
      roundTo: 100,
      note: 'Back-to-brick, handled end to end. The suite and tiles you choose make the biggest difference.',
    },
    commercial: {
      label: 'Commercial gas',
      propertyStep: 'premises', // asks about the premises instead of the home
      detail: 'commJob',
      bespoke: true,
      bespokeText: 'Bespoke quote: call or WhatsApp',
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
  // urgent: true shows the "call or WhatsApp today" box.
  // labelBy: different wording for some services. notUrgentFor: services
  // where "now" just means "as soon as possible" (no urgent box).
  urgency: {
    now: {
      label: 'No heating or hot water now',
      labelBy: {
        servicing: 'As soon as possible',
        heatpump: 'As soon as possible',
        radiators: 'As soon as possible',
        bathroom: 'As soon as possible',
        commercial: 'Urgent: as soon as possible',
      },
      multiplier: [1, 1],
      urgent: true,
      notUrgentFor: ['servicing', 'heatpump', 'radiators', 'bathroom'],
    },
    week: { label: 'This week', multiplier: [1, 1], urgent: false },
    planning: { label: 'Just planning', multiplier: [1, 1], urgent: false },
  },
};

/* Follow-up questions (no prices here). num = short badge text,
   icon = sprite id. Labels for radiators come from PRICING.radCount. */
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
    hint: 'New, replacement or moved radiators all count.',
    options: [
      { value: 'one', num: '1' },
      { value: 'few', num: '2–3' },
      { value: 'many', num: '4+' },
    ],
  },
  fault: {
    legend: 'What\'s the boiler doing?',
    summary: 'Problem',
    hint: 'It helps us bring the right parts.',
    options: [
      { value: 'noheat', icon: 'i-flame', label: 'No heating' },
      { value: 'nohot', icon: 'i-tap', label: 'No hot water' },
      { value: 'leak', icon: 'i-drop', label: 'Leaking or dripping' },
      { value: 'code', icon: 'i-alert', label: 'Fault code or low pressure' },
    ],
  },
  lastService: {
    legend: 'When was it last serviced?',
    summary: 'Last service',
    options: [
      { value: 'year', icon: 'i-cal', label: 'Within the last year' },
      { value: 'two', icon: 'i-clock', label: '1–2 years ago' },
      { value: 'unsure', icon: 'i-alert', label: 'Longer, or not sure' },
    ],
  },
  bathrooms: {
    legend: 'How many bathrooms and showers?',
    summary: 'Bathrooms',
    hint: 'It helps us size the cylinder.',
    options: [
      { value: 'one', num: '1', label: '1 bathroom' },
      { value: 'two', num: '2', label: '2 (or a bathroom + en-suite)' },
      { value: 'three', num: '3+', label: '3 or more' },
    ],
  },
  bathPlan: {
    legend: 'What are you picturing?',
    summary: 'Plan',
    options: [
      { value: 'bath', icon: 'i-bath', label: 'Bath with shower over' },
      { value: 'shower', icon: 'i-shower', label: 'Shower only (walk-in)' },
      { value: 'both', icon: 'i-bath', label: 'Bath and separate shower' },
      { value: 'unsure', icon: 'i-alert', label: 'Not sure yet' },
    ],
  },
  premises: {
    legend: 'What kind of premises?',
    summary: 'Premises',
    options: [
      { value: 'shop', icon: 'i-building', label: 'Shop or office' },
      { value: 'food', icon: 'i-flame', label: 'Café, restaurant or kitchen' },
      { value: 'unit', icon: 'i-building', label: 'Industrial unit or workshop' },
      { value: 'other', icon: 'i-alert', label: 'Something else' },
    ],
  },
  commJob: {
    legend: 'What\'s the job?',
    summary: 'Work needed',
    options: [
      { value: 'install', icon: 'i-boiler', label: 'New installation' },
      { value: 'repair', icon: 'i-wrench', label: 'Repair or breakdown' },
      { value: 'service', icon: 'i-gauge', label: 'Servicing' },
      { value: 'unsure', icon: 'i-alert', label: 'Not sure yet' },
    ],
  },
};

/* Business details and fixed copy used in messages (no prices here) */
const BUSINESS = {
  greeting: 'Sabre Heating',
  waNumber: '447816456023', // wa.me format: country code, no + or spaces
  phoneDisplay: '07816 456023',
  timeZone: 'Europe/London',
  closesHour: 17, // closes 5pm; opening days/time not known, so never shown
  urgentText: 'No heating or hot water? Call or WhatsApp us today. We close at 5pm.',
  urgentTextLate: 'It\'s after 5pm. WhatsApp us now and we\'ll pick it up when we\'re next in.',
  urgentTextBespoke: 'Urgent commercial job? Call or WhatsApp us today. We close at 5pm.',
};

/* ===================================================================== */

(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function scrollBehavior() { return reducedMotion.matches ? 'auto' : 'smooth'; }

  function waLink(text) {
    return 'https://wa.me/' + BUSINESS.waNumber + '?text=' + encodeURIComponent(text);
  }

  /* ---------- "closes 5pm" status (UK time) ---------- */
  function ukHour() {
    try {
      const h = new Intl.DateTimeFormat('en-GB', {
        timeZone: BUSINESS.timeZone, hour: 'numeric', hourCycle: 'h23',
      }).format(new Date());
      return parseInt(h, 10);
    } catch (e) {
      return new Date().getHours();
    }
  }
  function isLate() { return ukHour() >= BUSINESS.closesHour; }

  function renderStatus() {
    const late = isLate();
    document.querySelectorAll('[data-hours-status]').forEach(function (el) {
      el.textContent = late
        ? 'After 5pm? WhatsApp us or ask for a call back'
        : 'Call or WhatsApp today · we close at 5pm';
    });
    document.querySelectorAll('[data-after-hours]').forEach(function (el) { el.hidden = !late; });
  }
  renderStatus();
  setInterval(renderStatus, 60000);

  /* ---------- Calculator ---------- */
  const card = document.querySelector('.calc-card');
  if (!card) return;

  const steps = Array.from(card.querySelectorAll('.calc-step'));
  const dynStep = card.querySelector('[data-step="dynamic"]');
  const dynLegend = card.querySelector('[data-dyn-legend]');
  const dynOptions = card.querySelector('[data-dyn-options]');
  const dynHint = card.querySelector('[data-dyn-hint]');
  const stepCount = card.querySelector('[data-step-count]');
  const progressBar = card.querySelector('[data-progress-bar]');
  const nav = card.querySelector('[data-calc-nav]');
  const backBtn = card.querySelector('[data-back]');
  const resultWrap = card.querySelector('[data-result]');
  const pricedWrap = card.querySelector('[data-priced]');
  const bespokeWrap = card.querySelector('[data-bespoke]');
  const bespokeText = card.querySelector('[data-bespoke-text]');
  const lowEl = card.querySelector('[data-low]');
  const highEl = card.querySelector('[data-high]');
  const liveEl = card.querySelector('[data-live]');
  const summaryList = card.querySelector('[data-summary]');
  const extraNote = card.querySelector('[data-extra-note]');
  const urgentNote = card.querySelector('[data-urgent-note]');
  const urgentText = card.querySelector('[data-urgent-text]');
  const waEstimate = card.querySelector('[data-wa-estimate]');
  const waLabel = card.querySelector('[data-wa-label]');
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
    'Can\'t wait? Call or WhatsApp ' + BUSINESS.phoneDisplay + '.';

  /* ---------- helpers ---------- */
  function svc() { return PRICING.services[answers.service]; }

  // Step keys for the chosen service (always 4)
  function order() {
    const s = svc();
    if (!s) return ['service', 'property', 'detail', 'urgency'];
    return ['service', s.propertyStep || 'property', s.detail, 'urgency'];
  }

  function money(n) {
    return PRICING.currency + Math.round(n).toLocaleString(PRICING.locale);
  }

  function baseRange() {
    const s = svc();
    if (s.byBedrooms) return s.byBedrooms[answers.bedrooms];
    if (s.perRadiator) {
      const c = PRICING.radCount[answers.radCount].count;
      return [s.perRadiator[0] * c[0], s.perRadiator[1] * c[1]];
    }
    return s.range;
  }

  function range() {
    const s = svc();
    const base = baseRange();
    const sc = answers.property ? PRICING.property[answers.property].scale : [1, 1];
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
    const o = QUESTIONS[key].options.find(function (x) { return x.value === value; });
    return o ? o.label : value;
  }

  function urgencyLabel(key) {
    const u = PRICING.urgency[key];
    return (u.labelBy && u.labelBy[answers.service]) || u.label;
  }

  function isUrgent() {
    const u = PRICING.urgency[answers.urgency];
    return u.urgent && (u.notUrgentFor || []).indexOf(answers.service) === -1;
  }

  function placeLabel() {
    const s = svc();
    if (s.propertyStep) return optionLabel(s.propertyStep, answers[s.propertyStep]);
    return PRICING.property[answers.property].label;
  }

  function detailLabel() {
    const s = svc();
    return optionLabel(s.detail, answers[s.detail]);
  }

  function summaryItems() {
    const s = svc();
    const q2 = s.propertyStep ? QUESTIONS[s.propertyStep].summary : 'Property';
    return [
      ['Job', s.label],
      [q2, placeLabel()],
      [QUESTIONS[s.detail].summary, detailLabel()],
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
    f.service.value = svc().label;
    f.property_type.value = items[1][0] + ': ' + items[1][1];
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
    dynStep.dataset.key = key;
    dynLegend.textContent = q.legend;
    dynOptions.innerHTML = '';
    dynOptions.className = 'options' + (q.options.length === 4 && !q.options[0].num ? ' options-2col' : '');
    q.options.forEach(function (o) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'opt' + (q.options.length === 4 && !o.num ? ' opt-tile' : '');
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
    const total = list.length;

    cancelAnimationFrame(countFrame);
    const current = stepEl(key);
    if (current === dynStep) renderDynamic(key);
    steps.forEach(function (s) { s.hidden = s !== current; });
    resultWrap.hidden = true;
    nav.hidden = history.length === 0;
    liveEl.textContent = '';

    // after step 1, remind people which job they picked (handy after a quick-pick tile)
    stepCount.textContent = 'Step ' + (index + 1) + ' of ' + total + (index > 0 && svc() ? ' · ' + svc().label : '');
    progressBar.style.width = ((index + 1) / (total + 1)) * 100 + '%';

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

  function showResult() {
    const s = svc();
    const items = summaryItems();
    const note = extraNoteText();
    const urgent = isUrgent();
    const late = isLate();
    const details = items.map(function (it) { return it[0] + ': ' + it[1]; }).join(', ');
    let text;
    let live;

    steps.forEach(function (st) { st.hidden = true; });
    progressBar.style.width = '100%';
    stepCount.textContent = s.bespoke ? 'Your enquiry is ready' : 'Your estimate is ready';
    nav.hidden = false;

    extraNote.textContent = note;
    extraNote.hidden = !note;
    const uText = late ? BUSINESS.urgentTextLate : (s.bespoke ? BUSINESS.urgentTextBespoke : BUSINESS.urgentText);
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

    pricedWrap.hidden = !!s.bespoke;
    bespokeWrap.hidden = !s.bespoke;

    if (s.bespoke) {
      text = s.bespokeText;
      bespokeText.textContent = text;
      waLabel.textContent = 'Send this enquiry on WhatsApp';
      waEstimate.href = waLink('Hi ' + BUSINESS.greeting + ', I have a commercial gas enquiry from your website. ' +
        details + '. Could you give me a call back?');
      live = text + '. Commercial gas work is priced after a site visit.';
    } else {
      const rg = range();
      text = rangeText(rg);
      waLabel.textContent = 'Text this estimate on WhatsApp';
      waEstimate.href = waLink('Hi ' + BUSINESS.greeting + ', I got an instant estimate on your website. ' +
        details + '. Estimate: ' + text + '. Could you give me a call back?');
      animateRange(rg[0], rg[1], s.roundTo);
      live = 'Your estimated price range: ' + money(rg[0]) + ' to ' + money(rg[1]) +
        ', including VAT. Estimate only. Final price confirmed after an on-site visit.';
    }
    waUrgent.href = waLink('Hi ' + BUSINESS.greeting + ', ' +
      (s.bespoke ? 'I have an urgent commercial gas job. ' : 'I\'ve got no heating or hot water and need help as soon as possible. ') +
      details + '.');

    attachToForm(text);

    resultWrap.hidden = false;
    animateIn(resultWrap, 'is-revealed');
    liveEl.textContent = live + (note ? ' ' + note : '') + (urgent ? ' ' + uText + ' ' + BUSINESS.phoneDisplay + '.' : '');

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

  /* ---------- events ---------- */
  steps.forEach(function (step) {
    step.addEventListener('click', function (e) {
      const btn = e.target.closest('.opt');
      if (!btn || stepLock) return;
      stepLock = true;
      const key = step === dynStep ? step.dataset.key : step.dataset.step;
      // a new service changes the follow-up questions: forget older answers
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

  // Hero tiles and service links preselect step 1 and jump to step 2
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
