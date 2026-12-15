/* =====================================================================
   Jubilee Gas Services Ltd — Hemingfield, Barnsley (preview concept)
   Instant quote calculator, call-back form and live "open till 8pm" dial
   ===================================================================== */

/* ---------------------------------------------------------------------
   PRICING CONFIG — every price range for this demo lives here.
   All numbers are guide ranges in GBP, INCLUDING VAT, as supplied for the
   demo. Nothing else in this file or the HTML contains prices.

   Steps (4): service → property type → one follow-up question → urgency

   Follow-up question per service (see QUESTIONS below):
     new combi, system boiler + cylinder → bedrooms   (sets the price)
     radiators                           → how many   (sets the price)
     repair, service                     → boiler type (helps Damon bring the
                                           right parts; does NOT change the price)
     leak or emergency                   → where it's leaking (does NOT change the price)

   How a range is calculated:
     base  = service.byBedrooms[bedrooms]                (installs)
             or perRadiator x PRICING.radCount[n].count  (radiators)
             or service.range                            (everything else)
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
    system: {
      label: 'System boiler + unvented cylinder',
      detail: 'bedrooms',
      // overall £3,500–£6,000
      byBedrooms: { small: [3500, 4600], three: [4000, 5200], large: [4700, 6000] },
      roundTo: 50,
      note: 'Cylinder size depends on how many bathrooms and showers you run at once. Damon will size it with you on the visit.',
    },
    repair: {
      label: 'Boiler repair or breakdown',
      detail: 'boilerType',
      range: [120, 400],
      roundTo: 10,
      note: 'Parts make the biggest difference to the final cost of a repair.',
    },
    servicing: {
      label: 'Boiler service',
      detail: 'boilerType',
      range: [80, 120],
      roundTo: 5,
    },
    leak: {
      label: 'Leak or emergency',
      detail: 'leakFrom',
      range: [120, 350],
      roundTo: 10,
      note: 'If you can, turn the water off at the stopcock and switch the boiler off while you wait.',
    },
    radiators: {
      label: 'Radiators',
      detail: 'radCount',
      perRadiator: [200, 450], // £ inc. VAT, each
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

  // Step 3 (radiators) — count [min, max] multiplies perRadiator.
  // "4+" is priced for 4; the result explains each extra one.
  radCount: {
    one: { label: '1 radiator', count: [1, 1] },
    few: { label: '2–3 radiators', count: [2, 3] },
    many: { label: '4 or more radiators', count: [4, 4], plusMore: true },
  },

  // Step 4 — urgency. multiplier [low, high]; no surcharge in this demo.
  // urgent: true shows the "Call or WhatsApp Damon now" box.
  // labelBy: different wording for some services. notUrgentFor: services
  // where "now" just means "as soon as possible" (no urgent box).
  urgency: {
    now: {
      label: 'No heating or hot water now',
      labelBy: {
        leak: 'It\'s leaking now',
        servicing: 'As soon as possible',
        radiators: 'As soon as possible',
      },
      multiplier: [1, 1],
      urgent: true,
      notUrgentFor: ['servicing', 'radiators'],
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
    hint: 'New, replacement or extra radiators all count.',
    options: [
      { value: 'one', num: '1' },
      { value: 'few', num: '2–3' },
      { value: 'many', num: '4+' },
    ],
  },
  boilerType: {
    legend: 'What kind of boiler is it?',
    summary: 'Boiler',
    hint: 'Not sure? No problem. It just helps Damon bring the right parts.',
    options: [
      { value: 'combi', icon: 'i-boiler', label: 'Combi (no hot water tank)' },
      { value: 'system', icon: 'i-cylinder', label: 'System (with a hot water cylinder)' },
      { value: 'regular', icon: 'i-tank', label: 'Regular (tank in the loft)' },
      { value: 'unsure', icon: 'i-alert', label: 'Not sure' },
    ],
  },
  leakFrom: {
    legend: 'Where is it leaking from?',
    summary: 'Leak',
    options: [
      { value: 'boiler', icon: 'i-boiler', label: 'The boiler' },
      { value: 'pipe', icon: 'i-pipe', label: 'A pipe or radiator' },
      { value: 'cylinder', icon: 'i-cylinder', label: 'Hot water cylinder or tank' },
      { value: 'unsure', icon: 'i-alert', label: 'Not sure' },
    ],
  },
};

/* Business details and opening hours (no prices here) */
const BUSINESS = {
  greeting: 'Hi Damon',
  waNumber: '447885261349', // wa.me format: country code, no + or spaces
  phoneDisplay: '07885 261349',
  timeZone: 'Europe/London',
  openDays: [1, 2, 3, 4, 5, 6], // Mon–Sat (0 = Sunday, closed)
  opensHour: 8, // 8am
  closesHour: 20, // 8pm
  urgentText: 'Call or WhatsApp Damon now, open till 8pm.',
};

/* ===================================================================== */

(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function scrollBehavior() { return reducedMotion.matches ? 'auto' : 'smooth'; }

  function waLink(text) {
    return 'https://wa.me/' + BUSINESS.waNumber + '?text=' + encodeURIComponent(text);
  }

  /* ---------- Opening hours, live in UK time ---------- */
  const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const WEEKDAY_INDEX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

  function ukNow() {
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: BUSINESS.timeZone, weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
      }).formatToParts(new Date());
      const get = function (t) { return (parts.find(function (p) { return p.type === t; }) || {}).value; };
      return { day: WEEKDAY_INDEX[get('weekday')], hour: parseInt(get('hour'), 10), minute: parseInt(get('minute'), 10) };
    } catch (e) {
      const d = new Date();
      return { day: d.getDay(), hour: d.getHours(), minute: d.getMinutes() };
    }
  }

  function isOpenDay(day) { return BUSINESS.openDays.indexOf(day) !== -1; }

  // Where we are in the week: open now, or when we next open
  function hoursState() {
    const now = ukNow();
    const t = now.hour + now.minute / 60;
    const openDay = isOpenDay(now.day);
    const open = openDay && t >= BUSINESS.opensHour && t < BUSINESS.closesHour;
    let next = '';
    if (!open) {
      if (openDay && t < BUSINESS.opensHour) {
        next = 'today';
      } else {
        let d = (now.day + 1) % 7;
        while (!isOpenDay(d)) d = (d + 1) % 7;
        next = d === (now.day + 1) % 7 ? 'tomorrow' : DAY_NAMES[d];
      }
    }
    return { now: now, t: t, openDay: openDay, open: open, next: next };
  }

  function statusText(s) {
    if (s.open) return 'Open now · till 8pm today';
    if (!s.openDay) return 'Closed Sundays · open 8am ' + s.next;
    return 'Closed now · opens 8am ' + s.next;
  }

  function urgentMessage() {
    const s = hoursState();
    if (s.open) return BUSINESS.urgentText;
    return 'We\'re closed right now (Mon–Sat 8am–8pm). WhatsApp Damon and your message will be waiting when we open at 8am ' + s.next + '.';
  }

  const dial = document.querySelector('[data-dial]');
  const needle = dial && dial.querySelector('[data-needle]');
  const dialFill = dial && dial.querySelector('[data-dial-fill]');
  const hourDots = dial ? Array.from(dial.querySelectorAll('.hd')) : [];

  function renderHours() {
    const s = hoursState();
    const text = statusText(s);
    document.querySelectorAll('[data-hours-status]').forEach(function (el) { el.textContent = text; });
    document.querySelectorAll('[data-live-dot]').forEach(function (el) { el.classList.toggle('is-open', s.open); });
    document.querySelectorAll('.week [data-day]').forEach(function (li) {
      const today = parseInt(li.dataset.day, 10) === s.now.day;
      li.classList.toggle('is-today', today);
      if (today) li.setAttribute('aria-current', 'date'); else li.removeAttribute('aria-current');
    });

    if (!dial) return;
    // 8am → 8pm across 180°; clamp outside opening hours
    const span = BUSINESS.closesHour - BUSINESS.opensHour;
    const pos = s.openDay ? Math.max(0, Math.min(span, s.t - BUSINESS.opensHour)) : 0;
    needle.style.transform = 'rotate(' + (pos / span) * 180 + 'deg)';
    dialFill.style.strokeDashoffset = String(100 - (pos / span) * 100);
    hourDots.forEach(function (c) {
      c.classList.toggle('is-past', s.openDay && parseInt(c.dataset.h, 10) <= s.t);
    });
    dial.classList.toggle('is-closed', !s.openDay);
    dial.classList.add('is-ready');
  }
  renderHours();
  setInterval(renderHours, 60000);

  /* ---------- Calculator ---------- */
  const card = document.querySelector('.calc-card');
  if (!card) return;

  const steps = Array.from(card.querySelectorAll('.calc-step'));
  const dynStep = card.querySelector('[data-step="dynamic"]');
  const dynLegend = card.querySelector('[data-dyn-legend]');
  const dynOptions = card.querySelector('[data-dyn-options]');
  const dynHint = card.querySelector('[data-dyn-hint]');
  const stepCount = card.querySelector('[data-step-count]');
  const progressSegs = Array.from(card.querySelectorAll('[data-progress] li'));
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

  const formCard = document.getElementById('book');
  const form = document.querySelector('[data-lead-form]');
  const attachedEl = document.querySelector('[data-attached]');
  const statusEl = document.querySelector('[data-form-status]');

  const answers = {};
  let history = []; // stack of visited step keys
  let countFrame = 0;
  let stepLock = false; // ignore double taps while a step is changing

  const SENT_MSG = 'Thanks! Damon has your details and will call you back at the time you chose. ' +
    'Can\'t wait? Call or WhatsApp ' + BUSINESS.phoneDisplay + '.';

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

  // Progress: segments before the current step are full, the current one is started
  function setProgress(index, done) {
    progressSegs.forEach(function (seg, i) {
      seg.classList.toggle('is-done', done || i < index);
      seg.classList.toggle('is-current', !done && i === index);
    });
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

    // after step 1, remind people which job they picked (handy after a service link)
    stepCount.textContent = 'Step ' + (index + 1) + ' of ' + list.length + (index > 0 && svc() ? ' · ' + svc().label : '');
    setProgress(index, false);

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
    const items = summaryItems();
    const note = extraNoteText();
    const urgent = isUrgent();
    const uText = urgentMessage();
    const details = items.map(function (it) { return it[0] + ': ' + it[1]; }).join(', ');
    const rg = range();
    const text = rangeText(rg);

    steps.forEach(function (st) { st.hidden = true; });
    setProgress(0, true);
    stepCount.textContent = 'Your estimate is ready';
    nav.hidden = false;

    extraNote.textContent = note;
    extraNote.hidden = !note;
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

    waEstimate.href = waLink(BUSINESS.greeting + ', I got an instant estimate on your website. ' +
      details + '. Estimate: ' + text + '. Could you give me a call back?');
    waUrgent.href = waLink(BUSINESS.greeting + ', ' +
      (answers.service === 'leak' ? 'I\'ve got a leak and need help as soon as possible. ' : 'I\'ve got no heating or hot water and need help as soon as possible. ') +
      details + '.');
    animateRange(rg[0], rg[1], svc().roundTo);

    attachToForm(text);

    resultWrap.hidden = false;
    animateIn(resultWrap, 'is-revealed');
    liveEl.textContent = 'Your estimated price range: ' + money(rg[0]) + ' to ' + money(rg[1]) +
      ', including VAT. Estimate only. Final price confirmed after an on-site visit.' +
      (note ? ' ' + note : '') + (urgent ? ' ' + uText + ' ' + BUSINESS.phoneDisplay + '.' : '');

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

  // "Ask Damon to call me" on the result: move to the form, focus the name field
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
      showStep('property', false, 'fwd');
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
