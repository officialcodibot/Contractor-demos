/* =====================================================================
   MM Heating Limited — Batley, West Yorkshire (preview concept)
   Instant quote calculator, call-back form and live open/closed badge
   ===================================================================== */

/* ---------------------------------------------------------------------
   PRICING CONFIG — every price range for this demo lives here.
   Guide ranges in GBP, INCLUDING VAT, West Yorkshire 2026, as supplied for
   the demo. Nothing else in this file or the HTML contains prices.

   Steps (4): job → property size → one follow-up question → urgency

   Follow-up question per job (see QUESTIONS below):
     new combi (swap)   → age of the current boiler   (does NOT change the price)
     combi conversion   → what system you have now    (does NOT change the price)
     repair, service    → age of the boiler           (does NOT change the price)
     radiators          → how many                    (sets the price)
     leak repair        → where the leak is           (does NOT change the price)

   How a range is calculated:
     base  = job.byProperty[size]            (boiler installs)
             or job.perRadiator x count      (radiators)
             or job.range                    (everything else)
     add   = urgency[choice].add             (emergency only: + £40–£80)
     low   = base[0] + add[0]  → rounded DOWN to roundTo
     high  = base[1] + add[1]  → rounded UP to roundTo
   --------------------------------------------------------------------- */
const PRICING = {
  currency: '£',
  locale: 'en-GB',
  vatLabel: 'inc. VAT',

  // Step 1 — job type.
  //   range           [low, high] in £ inc. VAT
  //   byProperty      [low, high] per property size. Each split stays inside the
  //                   supplied overall range; set all three to the overall range
  //                   if size shouldn't change the price.
  //   perRadiator     [low, high] per radiator, multiplied by PRICING.radCount
  //   detail          key of the follow-up question (QUESTIONS below)
  //   emergency       true = the "Emergency" urgency option (+ call-out extra) is offered
  //   roundTo         rounding for the final numbers
  services: {
    combi: {
      label: 'New combi boiler (like-for-like swap)',
      short: 'a new combi boiler',
      detail: 'boilerAge',
      // overall £1,900–£2,800
      byProperty: { flat: [1900, 2400], mid: [2100, 2600], large: [2300, 2800] },
      roundTo: 50,
    },
    conversion: {
      label: 'Combi conversion',
      short: 'a combi conversion',
      detail: 'currentSystem',
      // overall £2,800–£4,200 (conventional / system boiler to combi)
      byProperty: { flat: [2800, 3500], mid: [3100, 3900], large: [3400, 4200] },
      roundTo: 50,
      note: 'Includes taking out the old cylinder and tanks where needed. We\'ll check a combi suits your water pressure on the visit.',
    },
    repair: {
      label: 'Boiler repair or breakdown',
      short: 'a boiler repair',
      detail: 'boilerAge',
      range: [90, 250],
      roundTo: 10,
      emergency: true,
      note: 'Parts make the biggest difference to the final cost of a repair.',
    },
    service: {
      label: 'Annual boiler service',
      short: 'a boiler service',
      detail: 'boilerAge',
      range: [70, 110],
      roundTo: 5,
    },
    radiators: {
      label: 'New or replacement radiators',
      short: 'radiators',
      detail: 'radCount',
      perRadiator: [180, 380], // £ inc. VAT, each
      roundTo: 10,
    },
    leak: {
      label: 'Leak repair',
      short: 'a leak repair',
      detail: 'leakWhere',
      range: [90, 300],
      roundTo: 10,
      emergency: true,
    },
  },

  // Step 2 — property size (labels only; prices come from byProperty above).
  property: {
    flat: { label: 'Flat' },
    mid: { label: '2–3 bed house' },
    large: { label: '4+ bed house' },
  },

  // Step 3 (radiators) — count [min, max] multiplies perRadiator.
  // "4+" is priced for 4; the result explains each extra one.
  radCount: {
    one: { label: '1 radiator', count: [1, 1] },
    few: { label: '2–3 radiators', count: [2, 3] },
    many: { label: '4 or more radiators', count: [4, 4], plusMore: true },
  },

  // Step 4 — urgency. add [low, high] in £ inc. VAT is added to the range.
  // urgent: true shows the "call or WhatsApp now" box with the result.
  urgency: {
    standard: { label: 'Standard', sub: 'Whenever suits', icon: 'i-cal', add: [0, 0] },
    week: { label: 'This week', sub: 'In the next few days', icon: 'i-clock', add: [0, 0] },
    emergency: {
      label: 'Emergency',
      sub: 'No heating, no hot water or a leak now',
      icon: 'i-bolt',
      add: [40, 80],
      urgent: true,
    },
  },
};

/* =====================================================================
   OPENING HOURS — edit here. Times are UK time (Europe/London).
   Only "closes 6pm" is confirmed by the client; Mon–Fri 8am–6pm is a
   placeholder until they confirm the rest.
   The open/closed badge, the hours card, the footer, the FAQ, the
   urgent message and the JSON-LD are all built from this one object.
   (The matching text in index.html is only the no-JavaScript fallback.)
   ===================================================================== */
const HOURS = {
  timeZone: 'Europe/London',
  days: [1, 2, 3, 4, 5], // open days: 0 = Sunday, 1 = Monday … 6 = Saturday
  opens: '08:00', // 24-hour clock
  closes: '18:00',
};

/* Follow-up questions (no prices here). num = short badge text,
   icon = sprite id. Radiator labels come from PRICING.radCount. */
const QUESTIONS = {
  boilerAge: {
    legend: 'How old is your current boiler?',
    summary: 'Boiler age',
    hint: 'A rough guess is fine. It doesn\'t change the estimate, it helps us plan the visit.',
    options: [
      { value: 'u5', num: '<5', label: 'Under 5 years' },
      { value: '5to10', num: '5–10', label: '5 to 10 years' },
      { value: '10plus', num: '10+', label: 'Over 10 years' },
      { value: 'unsure', num: '?', label: 'Not sure' },
    ],
  },
  currentSystem: {
    legend: 'What do you have now?',
    summary: 'Current system',
    hint: 'Not sure? No problem. We\'ll check on the visit.',
    options: [
      { value: 'regular', icon: 'i-tank', label: 'Boiler + tanks in the loft' },
      { value: 'system', icon: 'i-cylinder', label: 'Boiler + hot water cylinder' },
      { value: 'back', icon: 'i-flame', label: 'Old back boiler behind a fire' },
      { value: 'unsure', icon: 'i-alert', label: 'Not sure' },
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
  leakWhere: {
    legend: 'Where is the leak?',
    summary: 'Leak',
    hint: 'If water is pouring, turn it off at the stopcock (often under the kitchen sink).',
    options: [
      { value: 'boiler', icon: 'i-boiler', label: 'From the boiler' },
      { value: 'radiator', icon: 'i-rad', label: 'A radiator or valve' },
      { value: 'pipe', icon: 'i-pipe', label: 'Heating pipework' },
      { value: 'unsure', icon: 'i-alert', label: 'Not sure' },
    ],
  },
};

/* Business details (no prices here) */
const BUSINESS = {
  greeting: 'Hi MM Heating',
  waNumber: '447379924892', // wa.me format: country code, no + or spaces
  smsNumber: '+447379924892',
  phoneDisplay: '07379 924892',
};

/* ===================================================================== */

(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function scrollBehavior() { return reducedMotion.matches ? 'auto' : 'smooth'; }

  function waLink(text) {
    return 'https://wa.me/' + BUSINESS.waNumber + '?text=' + encodeURIComponent(text);
  }
  function smsLink(text) {
    return 'sms:' + BUSINESS.smsNumber + '?&body=' + encodeURIComponent(text);
  }

  /* ---------- Opening hours, live in UK time ---------- */
  const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const WEEKDAY_INDEX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

  function toHours(hhmm) {
    const p = hhmm.split(':');
    return parseInt(p[0], 10) + parseInt(p[1] || '0', 10) / 60;
  }
  const OPENS = toHours(HOURS.opens);
  const CLOSES = toHours(HOURS.closes);

  // "08:00" → "8am", "17:30" → "5:30pm"
  function niceTime(hhmm) {
    const p = hhmm.split(':');
    const h = parseInt(p[0], 10);
    const m = parseInt(p[1] || '0', 10);
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + (m ? ':' + String(m).padStart(2, '0') : '') + (h < 12 ? 'am' : 'pm');
  }

  // [1,2,3,4,5] → "Mon–Fri"; [1,2,3,5,6] → "Mon–Wed, Fri–Sat" (week runs Mon → Sun)
  function dayRangeText() {
    const order = [1, 2, 3, 4, 5, 6, 0];
    const groups = [];
    let run = [];
    order.forEach(function (d) {
      if (HOURS.days.indexOf(d) !== -1) { run.push(d); } else if (run.length) { groups.push(run); run = []; }
    });
    if (run.length) groups.push(run);
    return groups.map(function (g) {
      return g.length === 1 ? DAY_SHORT[g[0]] : DAY_SHORT[g[0]] + '–' + DAY_SHORT[g[g.length - 1]];
    }).join(', ');
  }

  const HOURS_TEXT = dayRangeText() + ' ' + niceTime(HOURS.opens) + '–' + niceTime(HOURS.closes);

  function ukNow() {
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: HOURS.timeZone, weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
      }).formatToParts(new Date());
      const get = function (t) { return (parts.find(function (p) { return p.type === t; }) || {}).value; };
      return { day: WEEKDAY_INDEX[get('weekday')], hour: parseInt(get('hour'), 10), minute: parseInt(get('minute'), 10) };
    } catch (e) {
      const d = new Date();
      return { day: d.getDay(), hour: d.getHours(), minute: d.getMinutes() };
    }
  }

  function isOpenDay(day) { return HOURS.days.indexOf(day) !== -1; }

  // Open now, or when we next open ("today", "tomorrow", "Monday")
  function hoursState() {
    const now = ukNow();
    const t = now.hour + now.minute / 60;
    const open = isOpenDay(now.day) && t >= OPENS && t < CLOSES;
    let next = '';
    if (!open && HOURS.days.length) {
      if (isOpenDay(now.day) && t < OPENS) {
        next = 'today';
      } else {
        let d = (now.day + 1) % 7;
        while (!isOpenDay(d)) d = (d + 1) % 7;
        next = d === (now.day + 1) % 7 ? 'tomorrow' : DAY_NAMES[d];
      }
    }
    return { now: now, open: open, next: next };
  }

  function statusText(s) {
    if (s.open) return 'Open now · closes ' + niceTime(HOURS.closes);
    return 'Closed now · opens ' + niceTime(HOURS.opens) + ' ' + s.next;
  }

  function urgentText() {
    const s = hoursState();
    if (s.open) return 'We\'re open now until ' + niceTime(HOURS.closes) + '. Call or WhatsApp us.';
    return 'We\'re closed right now (' + HOURS_TEXT + '). WhatsApp us and we\'ll pick it up when we open at ' +
      niceTime(HOURS.opens) + ' ' + s.next + '.';
  }

  function renderHours() {
    const s = hoursState();
    document.querySelectorAll('[data-hours-text]').forEach(function (el) { el.textContent = HOURS_TEXT; });
    document.querySelectorAll('[data-hours-status]').forEach(function (el) { el.textContent = statusText(s); });
    document.querySelectorAll('[data-open-badge]').forEach(function (el) {
      el.classList.toggle('is-open', s.open);
      el.classList.toggle('is-closed', !s.open);
    });

    // dateline: "Wednesday 16 December · Batley"
    const today = document.querySelector('[data-today]');
    if (today) {
      try {
        today.textContent = new Intl.DateTimeFormat('en-GB', {
          timeZone: HOURS.timeZone, weekday: 'long', day: 'numeric', month: 'long',
        }).format(new Date()) + ' · Batley';
      } catch (e) { /* keep the static fallback */ }
    }

    // weekly list, Monday first, today highlighted
    const week = document.querySelector('[data-week]');
    if (week) {
      week.innerHTML = '';
      [1, 2, 3, 4, 5, 6, 0].forEach(function (d) {
        const li = document.createElement('li');
        const name = document.createElement('span');
        const time = document.createElement('span');
        name.textContent = DAY_NAMES[d];
        time.textContent = isOpenDay(d) ? niceTime(HOURS.opens) + ' – ' + niceTime(HOURS.closes) : 'Closed';
        li.appendChild(name);
        li.appendChild(time);
        if (d === s.now.day) {
          li.className = 'is-today';
          li.setAttribute('aria-current', 'date');
          const tag = document.createElement('span');
          tag.className = 'sr-only';
          tag.textContent = ' (today)';
          name.appendChild(tag);
        }
        week.appendChild(li);
      });
    }
  }

  // Keep the JSON-LD opening hours in step with HOURS
  function syncSchema() {
    const el = document.querySelector('script[type="application/ld+json"]');
    if (!el) return;
    try {
      const data = JSON.parse(el.textContent);
      data.openingHoursSpecification = [{
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: [1, 2, 3, 4, 5, 6, 0].filter(isOpenDay).map(function (d) { return DAY_NAMES[d]; }),
        opens: HOURS.opens,
        closes: HOURS.closes,
      }];
      el.textContent = JSON.stringify(data, null, 2);
    } catch (e) { /* leave the static schema */ }
  }

  renderHours();
  syncSchema();
  setInterval(renderHours, 60000);

  /* ---------- Calculator ---------- */
  const card = document.querySelector('.calc-card');
  if (!card) return;

  const steps = Array.from(card.querySelectorAll('.calc-step'));
  const dynStep = card.querySelector('[data-step="dynamic"]');
  const dynLegend = card.querySelector('[data-dyn-legend]');
  const dynOptions = card.querySelector('[data-dyn-options]');
  const dynHint = card.querySelector('[data-dyn-hint]');
  const urgOptions = card.querySelector('[data-urgency-options]');
  const urgHint = card.querySelector('[data-urgency-hint]');
  const stepCount = card.querySelector('[data-step-count]');
  const fins = Array.from(card.querySelectorAll('[data-progress] i'));
  const nav = card.querySelector('[data-calc-nav]');
  const backBtn = card.querySelector('[data-back]');
  const resultWrap = card.querySelector('[data-result]');
  const lowEl = card.querySelector('[data-low]');
  const highEl = card.querySelector('[data-high]');
  const liveEl = card.querySelector('[data-live]');
  const summaryList = card.querySelector('[data-summary]');
  const extraNote = card.querySelector('[data-extra-note]');
  const urgentNote = card.querySelector('[data-urgent-note]');
  const urgentTextEl = card.querySelector('[data-urgent-text]');
  const waEstimate = card.querySelector('[data-wa-estimate]');
  const smsEstimate = card.querySelector('[data-sms-estimate]');
  const waUrgent = card.querySelector('[data-wa-urgent]');
  const restartBtn = card.querySelector('[data-restart]');

  const formCard = document.getElementById('book');
  const form = document.querySelector('[data-lead-form]');
  const attachedEl = document.querySelector('[data-attached]');
  const statusEl = document.querySelector('[data-form-status]');

  const answers = {};
  let history = []; // stack of visited step keys
  let countFrame = 0;
  let stepLock = false; // ignore double taps while a step is changing

  const SENT_MSG = 'Thanks! We have your details and will call you back at the time you chose. ' +
    'Rather message? WhatsApp ' + BUSINESS.phoneDisplay + '.';

  /* ---------- helpers ---------- */
  function svc() { return PRICING.services[answers.service]; }

  function order() {
    const s = svc();
    return ['service', 'property', s ? s.detail : 'detail', 'urgency'];
  }

  function money(n) {
    return PRICING.currency + Math.round(n).toLocaleString(PRICING.locale);
  }

  function baseRange() {
    const s = svc();
    if (s.byProperty) return s.byProperty[answers.property];
    if (s.perRadiator) {
      const c = PRICING.radCount[answers.radCount].count;
      return [s.perRadiator[0] * c[0], s.perRadiator[1] * c[1]];
    }
    return s.range;
  }

  function range() {
    const s = svc();
    const base = baseRange();
    const add = PRICING.urgency[answers.urgency].add;
    const r = s.roundTo;
    return [Math.floor((base[0] + add[0]) / r) * r, Math.ceil((base[1] + add[1]) / r) * r];
  }

  function rangeText(rg) {
    return money(rg[0]) + '–' + money(rg[1]) + ' ' + PRICING.vatLabel;
  }

  function optionLabel(key, value) {
    if (key === 'radCount') return PRICING.radCount[value].label;
    const o = QUESTIONS[key].options.find(function (x) { return x.value === value; });
    return o ? o.label : value;
  }

  function urgencyKeys() {
    return Object.keys(PRICING.urgency).filter(function (k) {
      return !PRICING.urgency[k].urgent || (svc() && svc().emergency === true);
    });
  }

  function urgencyLabel(key) {
    const u = PRICING.urgency[key];
    return u.add[1] ? u.label + ' (+' + money(u.add[0]) + '–' + money(u.add[1]) + ')' : u.label;
  }

  function isUrgent() { return !!PRICING.urgency[answers.urgency].urgent; }

  function summaryItems() {
    const s = svc();
    return [
      ['Job', s.label],
      ['Property', PRICING.property[answers.property].label],
      [QUESTIONS[s.detail].summary, optionLabel(s.detail, answers[s.detail])],
      ['Timing', PRICING.urgency[answers.urgency].label],
    ];
  }

  function extraNotes() {
    const s = svc();
    const notes = [];
    if (s.perRadiator) {
      const each = money(s.perRadiator[0]) + '–' + money(s.perRadiator[1]);
      notes.push(PRICING.radCount[answers.radCount].plusMore
        ? 'Shown for 4 radiators. Each extra radiator adds about ' + each + ' ' + PRICING.vatLabel + '.'
        : 'Radiators are about ' + each + ' each, ' + PRICING.vatLabel + '.');
    }
    if (s.note) notes.push(s.note);
    const add = PRICING.urgency[answers.urgency].add;
    if (add[1]) notes.push('Includes the emergency call-out extra of ' + money(add[0]) + '–' + money(add[1]) + '.');
    return notes.join(' ');
  }

  function animateIn(el, cls) {
    el.classList.remove('is-in-fwd', 'is-in-back', 'is-revealed');
    void el.offsetWidth; // restart animation
    el.classList.add(cls);
  }

  function keepCardInView() {
    const top = card.getBoundingClientRect().top;
    if (top < 30 || top > window.innerHeight * 0.5) {
      card.scrollIntoView({ block: 'start', behavior: scrollBehavior() });
    }
  }

  // Progress: radiator fins warm up one by one
  function setProgress(fraction) {
    const lit = Math.round(fraction * fins.length);
    fins.forEach(function (f, i) { f.classList.toggle('is-warm', i < lit); });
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

  // Put calculator answers into the lead form (or reset the hidden fields)
  function attachToForm(text) {
    const f = form.elements;
    const names = ['property_size', 'details', 'urgency', 'estimate'];
    if (!text) {
      names.forEach(function (n) { f[n].value = 'Not completed'; });
      attachedEl.hidden = true;
      attachedEl.textContent = '';
      return;
    }
    const items = summaryItems();
    f.job_type.value = svc().label;
    f.property_size.value = items[1][1];
    f.details.value = items[2][0] + ': ' + items[2][1];
    f.urgency.value = items[3][1];
    f.estimate.value = text;
    attachedEl.hidden = false;
    attachedEl.textContent = 'Your estimate is attached: ' +
      items.map(function (it) { return it[1]; }).join(' · ') + ' · ' + text + '.';
  }

  function iconSvg(id) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS(svgNS, 'use');
    use.setAttribute('href', '#' + id);
    svg.appendChild(use);
    return svg;
  }

  // Fill the shared "dynamic" fieldset with a question from QUESTIONS
  function renderDynamic(key) {
    const q = QUESTIONS[key];
    const nums = !!q.options[0].num;
    dynStep.dataset.key = key;
    dynLegend.textContent = q.legend;
    dynOptions.innerHTML = '';
    dynOptions.className = 'options' + (nums ? ' options-' + q.options.length : ' options-2col');
    q.options.forEach(function (o) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'opt opt-tile';
      b.dataset.value = o.value;
      if (nums) {
        const n = document.createElement('span');
        n.className = 'opt-num';
        n.setAttribute('aria-hidden', 'true');
        n.textContent = o.num;
        b.appendChild(n);
      } else {
        b.appendChild(iconSvg(o.icon));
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

  function renderUrgency() {
    const keys = urgencyKeys();
    urgOptions.innerHTML = '';
    keys.forEach(function (k) {
      const u = PRICING.urgency[k];
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'opt' + (u.urgent ? ' opt-urgent' : '');
      b.dataset.value = k;
      b.appendChild(iconSvg(u.icon));
      const t = document.createElement('span');
      t.textContent = urgencyLabel(k) + ' ';
      const sm = document.createElement('small');
      sm.textContent = u.sub;
      t.appendChild(sm);
      b.appendChild(t);
      b.setAttribute('aria-pressed', String(answers.urgency === k));
      urgOptions.appendChild(b);
    });
    const noEmergency = keys.length < Object.keys(PRICING.urgency).length;
    urgHint.hidden = !noEmergency;
    urgHint.textContent = noEmergency
      ? 'Boiler broken down or leaking right now? Go back and choose a boiler repair or leak repair for an emergency call-out.'
      : '';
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
    if (key === 'urgency') renderUrgency();
    steps.forEach(function (s) { s.hidden = s !== current; });
    resultWrap.hidden = true;
    nav.hidden = history.length === 0;
    liveEl.textContent = '';

    stepCount.textContent = 'Step ' + (index + 1) + ' of ' + list.length + (index > 0 && svc() ? ' · ' + svc().label : '');
    setProgress((index + 0.5) / (list.length + 1));

    if (current !== dynStep && key !== 'urgency') {
      current.querySelectorAll('.opt').forEach(function (b) {
        b.setAttribute('aria-pressed', String(answers[key] === b.dataset.value));
      });
    }

    if (dir) animateIn(current, dir === 'back' ? 'is-in-back' : 'is-in-fwd');

    if (focus) {
      keepCardInView();
      current.querySelector('legend').focus({ preventScroll: true });
    }
  }

  function showResult() {
    const items = summaryItems();
    const note = extraNotes();
    const urgent = isUrgent();
    const details = items.map(function (it) { return it[0] + ': ' + it[1]; }).join(', ');
    const rg = range();
    const text = rangeText(rg);

    steps.forEach(function (st) { st.hidden = true; });
    setProgress(1);
    stepCount.textContent = 'Your estimate is ready';
    nav.hidden = false;

    extraNote.textContent = note;
    extraNote.hidden = !note;
    urgentNote.hidden = !urgent;
    const uText = urgentText();
    urgentTextEl.textContent = uText;

    summaryList.innerHTML = '';
    items.forEach(function (it) {
      const li = document.createElement('li');
      const b = document.createElement('b');
      b.textContent = it[0] + ': ';
      li.appendChild(b);
      li.appendChild(document.createTextNode(it[1]));
      summaryList.appendChild(li);
    });

    const msg = BUSINESS.greeting + ', I\'d like a quote for ' + svc().short + '. ' + details +
      '. Your website estimate: ' + text + '. Could you give me a call back?';
    waEstimate.href = waLink(msg);
    smsEstimate.href = smsLink(msg);
    waUrgent.href = waLink(BUSINESS.greeting + ', it\'s an emergency: I need help with ' + svc().short +
      ' as soon as possible. ' + details + '.');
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

  // Pick a job from outside the calculator and go straight to step 2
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
      // a new job changes the follow-up question: forget older answers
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
      setTimeout(focusCurrentLegend, 0);
    });
  });

  // Estimate CTAs: start from step 1 if no estimate is in progress
  document.querySelectorAll('[data-start-estimate]').forEach(function (link) {
    link.addEventListener('click', function () {
      if (!answers.service) showStep('service', false);
      setTimeout(focusCurrentLegend, 0);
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
