/* =====================================================================
   Dolphin Heating Ltd — Holmfirth, West Yorkshire (preview concept)
   Opening hours, instant quote calculator, bubble quick-picks, call-back form
   ===================================================================== */

/* ---------------------------------------------------------------------
   OPENING HOURS — the ONE place to edit Fay's hours.
   Only "closes 6pm" is confirmed. Mon–Fri 8am–6pm is a placeholder until
   Fay confirms her days and start time.
     days    0 = Sunday, 1 = Monday … 6 = Saturday
     opens   24-hour "HH:MM", UK time
     closes  24-hour "HH:MM", UK time
   Everything else is built from this: the "Open now / Closed" badges,
   the hours card, the footer and the LocalBusiness JSON-LD.
   (The HTML holds the same text only as a no-JavaScript fallback.)
   --------------------------------------------------------------------- */
const OPENING_HOURS = {
  days: [1, 2, 3, 4, 5], // Mon–Fri
  opens: '08:00',
  closes: '18:00',
  timeZone: 'Europe/London',
};

/* ---------------------------------------------------------------------
   PRICING CONFIG — every price for this demo lives here.
   Guide ranges in GBP for West Yorkshire, 2026, as supplied for the demo.
   Nothing else in this file or the HTML contains prices.

   Steps (4): service → property size → one follow-up question → urgency

   Follow-up question per service (see QUESTIONS below):
     landlord CP12   → extra gas appliances  (adds perExtraAppliance each)
     radiators       → how many radiators    (perRadiator x count)
     boiler service  → boiler type           (helps Fay bring the right parts; no price change)
     repair          → what's playing up     (no price change)
     gas fire        → kind of gas fire      (no price change)
     new combi       → boiler there now      (no price change; a note shows if it isn't a combi)

   How a range is calculated:
     base  = service.range                                     (most jobs)
             service.range + perExtraAppliance x extra count   (landlord CP12)
             perRadiator x radiator count                      (radiators)
     scale = property[choice].scale        (all 1 until Fay prices by size)
     urg   = urgency[choice].multiplier    (all 1: no surcharge)
     low   = base[0] x scale[0] x urg[0]  → rounded DOWN to roundTo
     high  = base[1] x scale[1] x urg[1]  → rounded UP to roundTo
   --------------------------------------------------------------------- */
const PRICING = {
  currency: '£',
  locale: 'en-GB',
  vatLabel: 'inc. VAT',

  // Step 1 — service. range = [low, high] in £.
  services: {
    service: {
      label: 'Boiler service',
      detail: 'boilerType',
      range: [70, 100],
      roundTo: 5,
    },
    repair: {
      label: 'Boiler or gas appliance repair',
      detail: 'fault',
      range: [80, 220], // call-out and repair
      roundTo: 10,
      note: 'Covers the call-out and the repair. Parts, if any are needed, make the biggest difference to the final cost.',
    },
    landlord: {
      label: 'Landlord gas safety certificate (CP12)',
      detail: 'extraAppliances',
      range: [60, 90], // the certificate, boiler included
      perExtraAppliance: [15, 25], // added for each extra gas appliance
      roundTo: 5,
    },
    fire: {
      label: 'Gas fire service',
      detail: 'fireType',
      range: [60, 90],
      roundTo: 5,
    },
    combi: {
      label: 'New combi boiler (like-for-like swap)',
      detail: 'currentBoiler',
      range: [1900, 2800],
      roundTo: 50,
    },
    radiators: {
      label: 'New or replacement radiator',
      detail: 'radCount',
      perRadiator: [180, 380], // each
      roundTo: 10,
    },
  },

  // Step 2 — property size. scale [low, high]; all 1 for now.
  property: {
    flat: { label: 'Flat', scale: [1, 1] },
    mid: { label: '2–3 bed home', scale: [1, 1] },
    large: { label: '4+ bed home', scale: [1, 1] },
  },

  // Step 3 (landlord CP12) — extra gas appliances besides the boiler.
  // "3 or more" is priced for 3; the result explains each extra one.
  extraAppliances: {
    none: { label: 'None, just the boiler', count: 0 },
    one: { label: '1 extra appliance', count: 1 },
    two: { label: '2 extra appliances', count: 2 },
    more: { label: '3 or more extra appliances', count: 3, plusMore: true },
  },

  // Step 3 (radiators) — how many. "4 or more" is priced for 4.
  radCount: {
    one: { label: '1 radiator', count: 1 },
    two: { label: '2 radiators', count: 2 },
    three: { label: '3 radiators', count: 3 },
    more: { label: '4 or more radiators', count: 4, plusMore: true },
  },

  // Step 4 — urgency. multiplier [low, high]; no surcharge in this demo.
  urgency: {
    standard: { label: 'Standard (next available)', multiplier: [1, 1] },
    week: { label: 'This week', multiplier: [1, 1], soon: true },
  },
};

/* Follow-up questions (no prices here). num = short badge text,
   icon = sprite id. Labels for appliances / radiators come from PRICING. */
const QUESTIONS = {
  boilerType: {
    legend: 'What kind of boiler is it?',
    summary: 'Boiler',
    hint: 'Not sure? No problem. It just helps Fay bring the right parts.',
    options: [
      { value: 'combi', icon: 'i-boiler', label: 'Combi (no hot water tank)' },
      { value: 'system', icon: 'i-cylinder', label: 'System (hot water cylinder)' },
      { value: 'regular', icon: 'i-tank', label: 'Regular (tank in the loft)' },
      { value: 'unsure', icon: 'i-help', label: 'Not sure' },
    ],
  },
  fault: {
    legend: 'What\'s playing up?',
    summary: 'Problem',
    hint: 'Smell gas? Don\'t wait for a quote: call the National Gas Emergency Service on 0800 111 999.',
    options: [
      { value: 'noheat', icon: 'i-snow', label: 'No heating or hot water' },
      { value: 'hotwater', icon: 'i-tap', label: 'Hot water only' },
      { value: 'pressure', icon: 'i-drop', label: 'Leaking or losing pressure' },
      { value: 'appliance', icon: 'i-fire', label: 'Gas fire, hob or other appliance' },
    ],
  },
  extraAppliances: {
    legend: 'Besides the boiler, how many gas appliances?',
    summary: 'Extra appliances',
    hint: 'For example a gas hob, cooker or gas fire. Each one is checked and goes on the certificate.',
    options: [
      { value: 'none', num: '0' },
      { value: 'one', num: '1' },
      { value: 'two', num: '2' },
      { value: 'more', num: '3+' },
    ],
  },
  fireType: {
    legend: 'What kind of gas fire is it?',
    summary: 'Gas fire',
    options: [
      { value: 'fire', icon: 'i-fire', label: 'A gas fire' },
      { value: 'backboiler', icon: 'i-boiler', label: 'Gas fire with a back boiler behind it' },
      { value: 'unsure', icon: 'i-help', label: 'Not sure' },
    ],
  },
  currentBoiler: {
    legend: 'What boiler do you have now?',
    summary: 'Boiler now',
    options: [
      { value: 'combi', icon: 'i-boiler', label: 'A combi (no hot water tank)' },
      {
        value: 'system', icon: 'i-cylinder', label: 'System (hot water cylinder)',
        note: 'This range is for swapping a combi for a new combi. Changing from a cylinder system is a bigger job, so Fay will price it when she visits.',
      },
      {
        value: 'regular', icon: 'i-tank', label: 'Regular (tank in the loft)',
        note: 'This range is for swapping a combi for a new combi. Changing from a loft tank system is a bigger job, so Fay will price it when she visits.',
      },
      { value: 'unsure', icon: 'i-help', label: 'Not sure' },
    ],
  },
  radCount: {
    legend: 'How many radiators?',
    summary: 'Radiators',
    hint: 'New or replacement radiators both count.',
    options: [
      { value: 'one', num: '1' },
      { value: 'two', num: '2' },
      { value: 'three', num: '3' },
      { value: 'more', num: '4+' },
    ],
  },
};

/* Business details (no prices here) */
const BUSINESS = {
  greeting: 'Hi Fay',
  smsNumber: '07810276618',
  phoneDisplay: '07810 276618',
};

/* ===================================================================== */

(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function scrollBehavior() { return reducedMotion.matches ? 'auto' : 'smooth'; }

  function smsLink(text) {
    return 'sms:' + BUSINESS.smsNumber + '?&body=' + encodeURIComponent(text);
  }

  /* ---------- Opening hours, live in UK time ---------- */
  const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const WEEKDAY_INDEX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const H = OPENING_HOURS;

  function toHours(hhmm) {
    const p = hhmm.split(':');
    return parseInt(p[0], 10) + parseInt(p[1], 10) / 60;
  }
  const OPENS = toHours(H.opens);
  const CLOSES = toHours(H.closes);

  // "08:00" → "8am", "17:30" → "5:30pm"
  function clock(hhmm) {
    const p = hhmm.split(':');
    const h = parseInt(p[0], 10);
    const m = p[1];
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + (m === '00' ? '' : ':' + m) + (h < 12 ? 'am' : 'pm');
  }

  // [1,2,3,4,5] → "Mon–Fri"; [1,2,4] → "Mon–Tue, Thu" (week runs Mon → Sun)
  function dayRanges(days, names) {
    const order = [1, 2, 3, 4, 5, 6, 0].filter(function (d) { return days.indexOf(d) !== -1; });
    const runs = [];
    order.forEach(function (d) {
      const pos = [1, 2, 3, 4, 5, 6, 0].indexOf(d);
      const last = runs[runs.length - 1];
      if (last && last.endPos === pos - 1) { last.end = d; last.endPos = pos; } else { runs.push({ start: d, end: d, endPos: pos }); }
    });
    return runs.map(function (r) {
      return r.start === r.end ? names[r.start] : names[r.start] + '–' + names[r.end];
    }).join(', ');
  }

  const HOURS_TEXT = clock(H.opens) + '–' + clock(H.closes);
  const HOURS_LABEL = dayRanges(H.days, DAY_SHORT) + ' ' + HOURS_TEXT;

  function ukNow() {
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: H.timeZone, weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
      }).formatToParts(new Date());
      const get = function (t) { return (parts.find(function (p) { return p.type === t; }) || {}).value; };
      return { day: WEEKDAY_INDEX[get('weekday')], hour: parseInt(get('hour'), 10), minute: parseInt(get('minute'), 10) };
    } catch (e) {
      const d = new Date();
      return { day: d.getDay(), hour: d.getHours(), minute: d.getMinutes() };
    }
  }

  function isOpenDay(day) { return H.days.indexOf(day) !== -1; }

  function hoursState() {
    const now = ukNow();
    const t = now.hour + now.minute / 60;
    const openDay = isOpenDay(now.day);
    const open = openDay && t >= OPENS && t < CLOSES;
    let next = '';
    if (!open && H.days.length) {
      if (openDay && t < OPENS) {
        next = 'today';
      } else {
        let d = (now.day + 1) % 7;
        while (!isOpenDay(d)) d = (d + 1) % 7;
        next = d === (now.day + 1) % 7 ? 'tomorrow' : DAY_LONG[d];
      }
    }
    return { now: now, open: open, next: next };
  }

  function statusText(s) {
    if (s.open) return 'Open now · closes ' + clock(H.closes);
    return 'Closed now · opens ' + clock(H.opens) + ' ' + s.next;
  }

  // Rebuild the week list and the JSON-LD hours from OPENING_HOURS
  function renderStaticHours() {
    document.querySelectorAll('[data-hours-label]').forEach(function (el) { el.textContent = HOURS_LABEL; });

    document.querySelectorAll('[data-week]').forEach(function (list) {
      list.innerHTML = '';
      [1, 2, 3, 4, 5, 6, 0].forEach(function (d) {
        const row = document.createElement('div');
        row.dataset.day = d;
        const dt = document.createElement('dt');
        dt.textContent = DAY_LONG[d];
        const dd = document.createElement('dd');
        dd.textContent = isOpenDay(d) ? HOURS_TEXT : 'Closed';
        if (!isOpenDay(d)) row.className = 'is-off';
        row.appendChild(dt);
        row.appendChild(dd);
        list.appendChild(row);
      });
    });

    const ld = document.getElementById('ld-business');
    if (ld) {
      try {
        const data = JSON.parse(ld.textContent);
        data.openingHoursSpecification = [{
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: [1, 2, 3, 4, 5, 6, 0].filter(isOpenDay).map(function (d) { return DAY_LONG[d]; }),
          opens: H.opens,
          closes: H.closes,
        }];
        ld.textContent = JSON.stringify(data, null, 2);
      } catch (e) { /* leave the static schema as it is */ }
    }
  }

  function renderHours() {
    const s = hoursState();
    const text = statusText(s);
    document.querySelectorAll('[data-hours-status]').forEach(function (el) { el.textContent = text; });
    document.querySelectorAll('[data-open-pill]').forEach(function (el) {
      el.classList.toggle('is-open', s.open);
      el.classList.add('is-ready');
    });
    document.querySelectorAll('[data-week] [data-day]').forEach(function (row) {
      const today = parseInt(row.dataset.day, 10) === s.now.day;
      row.classList.toggle('is-today', today);
      if (today) row.setAttribute('aria-current', 'date'); else row.removeAttribute('aria-current');
    });
  }

  renderStaticHours();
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
  const progress = card.querySelector('[data-progress]');
  const nav = card.querySelector('[data-calc-nav]');
  const backBtn = card.querySelector('[data-back]');
  const resultWrap = card.querySelector('[data-result]');
  const lowEl = card.querySelector('[data-low]');
  const highEl = card.querySelector('[data-high]');
  const liveEl = card.querySelector('[data-live]');
  const summaryList = card.querySelector('[data-summary]');
  const extraNote = card.querySelector('[data-extra-note]');
  const soonNote = card.querySelector('[data-soon-note]');
  const smsEstimate = card.querySelector('[data-sms-estimate]');
  const restartBtn = card.querySelector('[data-restart]');

  const formCard = document.getElementById('book');
  const form = document.querySelector('[data-lead-form]');
  const attachedEl = document.querySelector('[data-attached]');
  const statusEl = document.querySelector('[data-form-status]');

  const answers = {};
  let history = []; // stack of visited step keys
  let countFrame = 0;
  let stepLock = false; // ignore double taps while a step is changing

  const SENT_MSG = 'Thanks! Fay has your details and will get back to you at the time you chose. ' +
    'In a hurry? Call or text ' + BUSINESS.phoneDisplay + '.';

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
    if (s.perExtraAppliance) {
      const n = PRICING.extraAppliances[answers.extraAppliances].count;
      return [s.range[0] + s.perExtraAppliance[0] * n, s.range[1] + s.perExtraAppliance[1] * n];
    }
    if (s.perRadiator) {
      const c = PRICING.radCount[answers.radCount].count;
      return [s.perRadiator[0] * c, s.perRadiator[1] * c];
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

  function findOption(key, value) {
    return QUESTIONS[key].options.find(function (x) { return x.value === value; }) || {};
  }

  function optionLabel(key, value) {
    if (key === 'extraAppliances') return PRICING.extraAppliances[value].label;
    if (key === 'radCount') return PRICING.radCount[value].label;
    return findOption(key, value).label || value;
  }

  function summaryItems() {
    const s = svc();
    return [
      ['Job', s.label],
      ['Home', PRICING.property[answers.property].label],
      [QUESTIONS[s.detail].summary, optionLabel(s.detail, answers[s.detail])],
      ['Timing', PRICING.urgency[answers.urgency].label],
    ];
  }

  function extraNoteText() {
    const s = svc();
    if (s.perExtraAppliance) {
      const each = money(s.perExtraAppliance[0]) + '–' + money(s.perExtraAppliance[1]);
      const a = PRICING.extraAppliances[answers.extraAppliances];
      if (a.plusMore) return 'Includes the boiler plus 3 extra appliances. Each one after that adds about ' + each + '.';
      if (a.count) return 'Includes the boiler plus ' + a.count + ' extra appliance' + (a.count > 1 ? 's' : '') + ', at about ' + each + ' each.';
      return 'Includes the boiler. Each extra gas appliance adds about ' + each + '.';
    }
    if (s.perRadiator) {
      const each = money(s.perRadiator[0]) + '–' + money(s.perRadiator[1]);
      return PRICING.radCount[answers.radCount].plusMore
        ? 'Shown for 4 radiators. Each extra radiator adds about ' + each + '.'
        : 'Radiators are about ' + each + ' each.';
    }
    const opt = findOption(s.detail, answers[s.detail]);
    return opt.note || s.note || '';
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

  // Progress: the dolphin swims along the track
  function setProgress(index, total, done) {
    const p = done ? 100 : (index / total) * 100;
    progress.style.setProperty('--p', p);
    progress.classList.toggle('is-done', !!done);
  }

  // Count the visible (aria-hidden) range up to its final value.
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
      const f = 0.55 + 0.45 * e;
      lowEl.textContent = money(t < 1 ? Math.round((low * f) / step) * step : low);
      highEl.textContent = money(t < 1 ? Math.round((high * f) / step) * step : high);
      if (t < 1) countFrame = requestAnimationFrame(frame);
    }
    countFrame = requestAnimationFrame(frame);
  }

  // Put calculator answers into the lead form (hidden fields + job type)
  function attachToForm(text) {
    const f = form.elements;
    const names = ['calc_job', 'calc_home', 'calc_details', 'calc_timing', 'estimate'];
    if (!text) {
      names.forEach(function (n) { f[n].value = 'Not completed'; });
      attachedEl.hidden = true;
      attachedEl.textContent = '';
      return;
    }
    const items = summaryItems();
    f.calc_job.value = items[0][1];
    f.calc_home.value = items[1][1];
    f.calc_details.value = items[2][0] + ': ' + items[2][1];
    f.calc_timing.value = items[3][1];
    f.estimate.value = text;
    f.job_type.value = svc().label;
    attachedEl.hidden = false;
    attachedEl.textContent = 'Your estimate is attached: ' +
      items.map(function (it) { return it[1]; }).join(' · ') + ' · ' + text + '.';
  }

  // Fill the shared "dynamic" fieldset with a question from QUESTIONS
  function renderDynamic(key) {
    const q = QUESTIONS[key];
    const nums = !!q.options[0].num;
    dynStep.dataset.key = key;
    dynLegend.textContent = q.legend;
    dynOptions.innerHTML = '';
    dynOptions.className = 'options' + (nums ? ' options-nums' : '');
    q.options.forEach(function (o) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'opt' + (nums ? ' opt-num' : '');
      b.dataset.value = o.value;
      if (o.num) {
        const n = document.createElement('span');
        n.className = 'num';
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
      t.className = nums ? 'sub' : '';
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

    stepCount.textContent = 'Step ' + (index + 1) + ' of ' + list.length + (index > 0 && svc() ? ' · ' + svc().label : '');
    setProgress(index, list.length, false);

    if (current !== dynStep) {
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
    const note = extraNoteText();
    const soon = !!PRICING.urgency[answers.urgency].soon;
    const details = items.map(function (it) { return it[0] + ': ' + it[1]; }).join(', ');
    const rg = range();
    const text = rangeText(rg);

    steps.forEach(function (st) { st.hidden = true; });
    setProgress(0, 1, true);
    stepCount.textContent = 'Your estimate is ready';
    nav.hidden = false;

    extraNote.textContent = note;
    extraNote.hidden = !note;
    soonNote.hidden = !soon;

    summaryList.innerHTML = '';
    items.forEach(function (it) {
      const li = document.createElement('li');
      const b = document.createElement('b');
      b.textContent = it[0] + ': ';
      li.appendChild(b);
      li.appendChild(document.createTextNode(it[1]));
      summaryList.appendChild(li);
    });

    smsEstimate.href = smsLink(BUSINESS.greeting + ', I got an instant estimate on your website. ' +
      details + '. Estimate: ' + text + '. Could you get back to me?');
    animateRange(rg[0], rg[1], svc().roundTo);

    attachToForm(text);

    resultWrap.hidden = false;
    animateIn(resultWrap, 'is-revealed');
    liveEl.textContent = 'Your estimated price range: ' + money(rg[0]) + ' to ' + money(rg[1]) +
      ', including VAT. Estimate only. Final price confirmed after an on-site visit.' +
      (note ? ' ' + note : '');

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

  // "Ask Fay to call me" on the result: move to the form, focus the name field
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

  // Hero bubbles: the bubble pops, then we jump into the calculator with that job picked
  const bubbles = Array.from(document.querySelectorAll('[data-bubble]'));
  bubbles.forEach(function (b) {
    b.addEventListener('click', function () {
      bubbles.forEach(function (o) { o.classList.toggle('is-popped', o === b); });
      preselect(b.dataset.bubble);
      setTimeout(function () {
        card.scrollIntoView({ block: 'start', behavior: scrollBehavior() });
        focusCurrentLegend();
        setTimeout(function () { b.classList.remove('is-popped'); }, 900);
      }, reducedMotion.matches ? 0 : 380);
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
        statusEl.textContent = 'Sorry, that didn\'t send. Please call or text Fay on ' + BUSINESS.phoneDisplay + ' instead.';
      })
      .finally(function () { submitBtn.disabled = false; });
  });

  function showSent() {
    form.querySelectorAll('.field, .field-row').forEach(function (f) { f.hidden = true; });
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
