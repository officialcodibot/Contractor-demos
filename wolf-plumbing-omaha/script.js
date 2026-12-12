/* =====================================================================
   Wolf Plumbing — Omaha metro (preview concept)
   Instant quote calculator, call-back form and open-now status
   ===================================================================== */

/* ---------------------------------------------------------------------
   PRICING CONFIG — every price range for this demo lives here.
   All numbers are PLACEHOLDERS in USD. Replace them with Kyler's real
   prices before going live. Nothing else in this file or the HTML
   contains prices.

   Steps: service
          → (water heater only: tank or tankless)
          → home size
          → urgency

   How a range is calculated:
     base  = service.range
             · water heater: heaterType[choice].range replaces it
     size  = when service.sizeAffects is true, homeSize[choice].band picks
             a slice of the base range: [start, end] as fractions of it.
             e.g. base $1,500–$3,000 and band [0.2, 0.8] → $1,800–$2,700.
             When sizeAffects is false the full base range is shown.
     urg   = urgency[choice].multiplier   (all 1: no rush surcharge)
     low   = (base low  from band) x urg[0] → rounded DOWN to roundTo
     high  = (base high from band) x urg[1] → rounded UP to roundTo
   --------------------------------------------------------------------- */
const PRICING = {
  currency: '$',
  locale: 'en-US',

  // Step 1 — service.
  //   range       [low, high] in $
  //   detailStep  'heaterType' adds the tank / tankless step
  //   sizeAffects true: home size narrows the range (see homeSize below)
  //   roundTo     rounding for the final numbers
  //   note        extra line shown with the result (no prices in notes)
  //   tipLink     true: the note links to "Frozen pipe? Do this first"
  services: {
    leak: {
      label: 'Leak, frozen or burst pipe',
      range: [200, 900],
      sizeAffects: false,
      roundTo: 10,
      note: 'Frozen but not burst yet? Start with the tips in',
      tipLink: true,
    },
    heater: {
      label: 'Water heater',
      detailStep: 'heaterType', // range comes from heaterType below
      sizeAffects: true,
      roundTo: 50,
      note: 'Hard water is tough on water heaters. Ask Kyler whether a water softener makes sense for your home.',
    },
    drain: {
      label: 'Drain clog',
      range: [150, 450],
      sizeAffects: false,
      roundTo: 10,
    },
    softener: {
      label: 'Water softener',
      range: [1200, 3000],
      sizeAffects: true,
      roundTo: 50,
    },
    fixture: {
      label: 'Fixture install',
      range: [200, 600],
      sizeAffects: false,
      roundTo: 10,
      note: 'Priced per fixture. Several fixtures? Mention it when you text Kyler.',
    },
    remodel: {
      label: 'Remodel or new build',
      range: [2500, 8000],
      sizeAffects: true,
      roundTo: 100,
      note: 'Remodel and new-build plumbing varies a lot with the plans. Kyler confirms scope on the visit.',
    },
  },

  // Step 2 (water heater only) — supplied and installed.
  heaterType: {
    tank: { label: 'Tank', range: [1500, 3000] },
    tankless: { label: 'Tankless', range: [3500, 6500] },
  },

  // Step 3 — home size. band [start, end] = slice of the service range,
  // used only when the service has sizeAffects: true.
  homeSize: {
    small: { label: 'Under 1,500 sq ft', band: [0, 0.6] },
    mid: { label: '1,500–2,500 sq ft', band: [0.2, 0.8] },
    large: { label: '2,500+ sq ft', band: [0.4, 1] },
  },

  // Step 4 — urgency. multiplier [low, high]; no rush surcharge in this
  // demo. urgent: true shows the "shut off your main valve" box.
  // labelBy: different wording for some services. notUrgentFor: services
  // where "now" just means "as soon as possible" (no urgent box).
  urgency: {
    now: {
      label: 'Water everywhere right now',
      labelBy: {
        softener: 'As soon as possible',
        fixture: 'As soon as possible',
        remodel: 'As soon as possible',
      },
      multiplier: [1, 1],
      urgent: true,
      notUrgentFor: ['softener', 'fixture', 'remodel'],
    },
    week: { label: 'This week', multiplier: [1, 1], urgent: false },
    planning: { label: 'Just planning', multiplier: [1, 1], urgent: false },
  },
};

/* Business details and fixed copy used in messages (no prices here) */
const BUSINESS = {
  name: 'Wolf Plumbing',
  contact: 'Kyler',
  smsNumber: '+14026896020',
  phoneDisplay: '(402) 689-6020',
  timeZone: 'America/Chicago',
  // Opening hours by day (0 = Sunday). Must match the page and the JSON-LD.
  hours: {
    0: ['07:00', '17:00'], 1: ['07:00', '17:00'], 2: ['07:00', '17:00'], 3: ['07:00', '17:00'],
    4: ['07:00', '17:00'], 5: ['07:00', '17:00'], 6: ['07:00', '17:00'],
  },
  hoursText: 'Open every day, 7am–5pm.',
  urgentText: 'Shut off your main water valve, then call or text Kyler now.',
  // out of hours: {opens} is filled in, e.g. "7am tomorrow"
  closedText: 'Shut off your main water valve first. We\'re closed right now (back {opens}), so text Kyler the details now.',
};

/* ===================================================================== */

(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function scrollBehavior() { return reducedMotion.matches ? 'auto' : 'smooth'; }

  /* ---------- Open now / closed (Omaha time) ---------- */
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  function toMin(hhmm) { const p = hhmm.split(':'); return +p[0] * 60 + +p[1]; }
  function clock(hhmm) {
    const p = hhmm.split(':');
    const h = +p[0];
    const m = p[1] === '00' ? '' : ':' + p[1];
    return (h % 12 || 12) + m + (h < 12 ? 'am' : 'pm');
  }

  function localNow() {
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
    const now = localNow();
    if (!now) return null;
    const today = BUSINESS.hours[now.day];
    if (today && now.min >= toMin(today[0]) && now.min < toMin(today[1])) {
      return { open: true, text: 'Open now · until ' + clock(today[1]), short: 'Open · until ' + clock(today[1]) };
    }
    if (today && now.min < toMin(today[0])) {
      return { open: false, text: 'Closed · opens ' + clock(today[0]) + ' today', short: 'Opens ' + clock(today[0]) + ' today', opens: clock(today[0]) + ' today' };
    }
    for (let i = 1; i <= 7; i++) {
      const d = (now.day + i) % 7;
      const h = BUSINESS.hours[d];
      if (h) {
        const when = i === 1 ? 'tomorrow' : DAYS[d];
        return { open: false, text: 'Closed · opens ' + clock(h[0]) + ' ' + when, short: 'Opens ' + clock(h[0]) + ' ' + when, opens: clock(h[0]) + ' ' + when };
      }
    }
    return null;
  }

  function renderStatus() {
    const st = openStatus();
    document.querySelectorAll('[data-open-chip]').forEach(function (el) {
      if (!st) { el.hidden = true; return; }
      el.hidden = false;
      el.classList.toggle('is-open', st.open);
      // the hero chip uses the short wording so both chips fit one row at 375px
      el.querySelector('[data-open-status]').textContent = el.hasAttribute('data-short') ? st.short : st.text;
    });
  }
  renderStatus();
  setInterval(renderStatus, 60000);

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
  const urgentHours = card.querySelector('[data-urgent-hours]');
  const smsLink = card.querySelector('[data-sms-estimate]');
  const smsUrgent = card.querySelector('[data-sms-urgent]');
  const restartBtn = card.querySelector('[data-restart]');
  const nowLabel = card.querySelector('[data-now-label]');

  const formCard = document.getElementById('book');
  const form = document.querySelector('[data-lead-form]');
  const attachedEl = document.querySelector('[data-attached]');
  const statusEl = document.querySelector('[data-form-status]');

  const answers = {};
  let history = []; // stack of visited step names
  let countFrame = 0;
  let stepLock = false; // ignore double taps while a step is changing

  const SENT_MSG = 'Thanks! Kyler has your details and will call you back at the time you chose. ' +
    'In a hurry? Call or text ' + BUSINESS.phoneDisplay + '.';

  /* ---------- helpers ---------- */
  function svc() { return PRICING.services[answers.service]; }

  // Step order depends on the service
  function order() {
    const s = svc();
    const list = ['service'];
    if (!s) list.push('heaterType'); // unknown yet: assume the longest path for the counter
    else if (s.detailStep) list.push(s.detailStep);
    list.push('size', 'urgency');
    return list;
  }

  function money(n) {
    return PRICING.currency + Math.round(n).toLocaleString(PRICING.locale);
  }

  function range() {
    const s = svc();
    const base = s.detailStep ? PRICING[s.detailStep][answers[s.detailStep]].range : s.range;
    let lo = base[0];
    let hi = base[1];
    if (s.sizeAffects) {
      const band = PRICING.homeSize[answers.size].band;
      const span = base[1] - base[0];
      lo = base[0] + span * band[0];
      hi = base[0] + span * band[1];
    }
    const ur = PRICING.urgency[answers.urgency].multiplier;
    const r = s.roundTo;
    // round to cents first so float noise doesn't push a value over a step
    const low = Math.round(lo * ur[0] * 100) / 100;
    const high = Math.round(hi * ur[1] * 100) / 100;
    return [Math.floor(low / r) * r, Math.ceil(high / r) * r];
  }

  function rangeText(rg) {
    return money(rg[0]) + '–' + money(rg[1]);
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
    const items = [['Job', s.label]];
    if (s.detailStep === 'heaterType') items.push(['Type', PRICING.heaterType[answers.heaterType].label]);
    items.push(['Home', PRICING.homeSize[answers.size].label]);
    items.push(['Timing', urgencyLabel(answers.urgency)]);
    return items;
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
    const names = ['service', 'heater_type', 'home_size', 'urgency', 'estimate'];
    if (!text) {
      names.forEach(function (n) { f[n].value = 'Not completed'; });
      attachedEl.hidden = true;
      attachedEl.textContent = '';
      return;
    }
    const s = svc();
    f.service.value = s.label;
    f.heater_type.value = s.detailStep === 'heaterType' ? PRICING.heaterType[answers.heaterType].label : 'n/a';
    f.home_size.value = PRICING.homeSize[answers.size].label;
    f.urgency.value = urgencyLabel(answers.urgency);
    f.estimate.value = text + ' (estimate only)';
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

    const current = steps.find(function (s) { return s.dataset.step === name; });
    current.querySelectorAll('.opt').forEach(function (b) {
      b.setAttribute('aria-pressed', String(answers[name] === b.dataset.value));
    });

    if (name === 'urgency') nowLabel.textContent = urgencyLabel('now');

    if (dir) animateIn(current, dir === 'back' ? 'is-in-back' : 'is-in-fwd');

    if (focus) {
      keepCardInView();
      current.querySelector('legend').focus({ preventScroll: true });
    }
  }

  function renderNote(s) {
    extraNote.textContent = '';
    if (!s.note) { extraNote.hidden = true; return; }
    extraNote.appendChild(document.createTextNode(s.note + ' '));
    if (s.tipLink) {
      const a = document.createElement('a');
      a.href = '#frozen-tip';
      a.textContent = '“Frozen pipe? Do this first”';
      extraNote.appendChild(a);
      extraNote.appendChild(document.createTextNode('.'));
    }
    extraNote.hidden = false;
  }

  function showResult() {
    const s = svc();
    const rg = range();
    const text = rangeText(rg);
    const items = summaryItems();
    const urgent = isUrgent();

    steps.forEach(function (st) { st.hidden = true; });
    progressBar.style.width = '100%';
    stepCount.textContent = 'Your estimate is ready';
    nav.hidden = false;

    renderNote(s);
    const st = openStatus();
    const uText = st && !st.open ? BUSINESS.closedText.replace('{opens}', st.opens) : BUSINESS.urgentText;
    urgentText.textContent = uText;
    urgentHours.textContent = BUSINESS.phoneDisplay + ' · ' + BUSINESS.hoursText;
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

    // "Text this estimate": prefilled SMS body
    const details = items.map(function (it) { return it[0] + ': ' + it[1]; }).join(', ');
    const body = 'Hi ' + BUSINESS.contact + ', I got an instant estimate on the ' + BUSINESS.name + ' website. ' +
      details + '. Estimate: ' + text + ' (estimate only). Could you call or text me back?';
    smsLink.href = 'sms:' + BUSINESS.smsNumber + '?&body=' + encodeURIComponent(body);
    const urgentBody = 'Hi ' + BUSINESS.contact + ', I need a plumber as soon as possible. ' + details + '.';
    smsUrgent.href = 'sms:' + BUSINESS.smsNumber + '?&body=' + encodeURIComponent(urgentBody);

    attachToForm(text);

    resultWrap.hidden = false;
    animateIn(resultWrap, 'is-revealed');
    animateRange(rg[0], rg[1], s.roundTo);
    liveEl.textContent = (urgent ? uText + ' ' + BUSINESS.phoneDisplay + '. ' : '') +
      'Your estimated price range: ' + money(rg[0]) + ' to ' + money(rg[1]) +
      '. Estimate only. Final price confirmed after an on-site visit.' +
      (s.note ? ' ' + s.note + (s.tipLink ? ' “Frozen pipe? Do this first”, on this page.' : '') : '');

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
      // drop the tank/tankless answer if the new service doesn't use it
      if (name === 'service' && order().indexOf('heaterType') === -1) delete answers.heaterType;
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
