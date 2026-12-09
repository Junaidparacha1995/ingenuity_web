/* Conversational multi-step contact form.
 * Progressive enhancement: the original <select>s stay in the DOM (hidden) and hold the
 * answers, so script.js's submit handler and the backend payload are unchanged. */
(function () {
  const form = document.getElementById('contact-form');
  if (!form || form.dataset.wizard) return;
  const byId = (id) => document.getElementById(id);
  const sel = { interest: byId('interest'), budget: byId('budget'), timeline: byId('timeline'), ai: byId('ai-usage') };
  const fields = ['name', 'email', 'company', 'message'].map(byId);
  const submitBtn = byId('submit-btn');
  const status = byId('contact-status');
  if (Object.values(sel).some((s) => !s) || fields.some((f) => !f) || !submitBtn) return;
  form.dataset.wizard = '1';

  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const track = (name, props) => { try { if (typeof trackSiteEvent === 'function') trackSiteEvent(name, props); } catch (e) { /* analytics must never break the form */ } };

  const svg = (inner) => `<svg viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;
  const bars = (n) => svg([0, 1, 2, 3].map((k) => `<path class="${k < n ? '' : 'dim'}" d="M${5.5 + k * 4.4} 20V${16 - k * 3.4}"/>`).join(''));
  const ICONS = {
    'ai-intelligent-systems': svg('<path d="M11 3l1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8L11 3z"/><path d="M19 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>'),
    'business-process-automation': svg('<path d="M20 11a8 8 0 0 0-14.5-4M4 4v3.5h3.5M4 13a8 8 0 0 0 14.5 4M20 20v-3.5h-3.5"/>'),
    'software-digital-engineering': svg('<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 5l-4 14"/>'),
    'systems-integration-data': svg('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
    'multiple-capabilities': svg('<path d="M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5M3 17.5l9 5 9-5"/>'),
    'not-sure': svg('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5M12 17h.01"/>'),
    'under-1000': bars(1), '1000-5000': bars(2), '5000-25000': bars(3), '25000-plus': bars(4),
    'immediately': svg('<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>'),
    'within-1-month': svg('<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>'),
    '1-3-months': svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    'just-exploring': svg('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.5-4.5"/>'),
    'first-ai-initiative': svg('<path d="M12 21v-8M12 13c0-4 3-6 7-6 0 4-3 6-7 6zM12 15c0-3-2.5-5-6-5 0 3 2.5 5 6 5z"/>'),
    'standalone-tools': svg('<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.5-.5-2.5 2.5-2.5z"/>'),
    'not-well-integrated': svg('<path d="M9 15l6-6M7 12l-2 2a4 4 0 0 0 5.7 5.7l2-2M17 12l2-2a4 4 0 0 0-5.7-5.7l-2 2"/>'),
    'expand-or-improve': svg('<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>')
  };
  const BACK = svg('<path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>');

  // Branching: the AI-usage question only matters for AI / automation / undecided leads.
  const AI_RELEVANT = ['ai-intelligent-systems', 'business-process-automation', 'multiple-capabilities', 'not-sure'];
  const steps = [
    { key: 'interest', select: sel.interest, title: 'What can we help you with?', hint: 'Pick the closest fit. You can refine it later.' },
    { key: 'budget', select: sel.budget, title: 'What budget range are you working with?', hint: 'A rough range is fine. It helps us suggest the right approach.' },
    { key: 'timeline', select: sel.timeline, title: 'When are you looking to get started?', hint: 'An estimate is fine. It helps us plan the right next step.' },
    { key: 'ai', select: sel.ai, title: 'Are you using AI in your business today?', hint: 'There is no wrong answer. It just tells us where you are starting from.', show: () => AI_RELEVANT.includes(sel.interest.value) },
    { key: 'contact', final: true, title: 'Where should we send our reply?', hint: 'Last step: just your contact details.' }
  ];
  const visible = () => steps.filter((s) => !s.show || s.show());

  // The wizard validates its own steps; stop hidden required selects from blocking submit.
  Object.values(sel).forEach((s) => s.removeAttribute('required'));

  // Move everything original into a hidden holder; pull the contact fields back out.
  const source = document.createElement('div');
  source.className = 'cw-source';
  source.setAttribute('aria-hidden', 'true');
  while (form.firstChild) source.appendChild(form.firstChild);
  const wrapper = (el) => el.closest('.form-field');

  const root = document.createElement('div');
  root.className = 'cw';
  root.innerHTML = `<div class="cw-top"><button type="button" class="cw-back" aria-label="Go back">${BACK}Back</button><span class="cw-count" aria-live="polite"></span></div>
    <div class="cw-progress" role="progressbar" aria-label="Form progress" aria-valuemin="1"></div><div class="cw-stage"></div>`;
  form.append(root, source);
  const backBtn = root.querySelector('.cw-back');
  const countEl = root.querySelector('.cw-count');
  const progress = root.querySelector('.cw-progress');
  const stage = root.querySelector('.cw-stage');

  // Final panel (built once so the original inputs/button keep their identity).
  const contactPanel = document.createElement('div');
  contactPanel.className = 'cw-contact';
  const row = document.createElement('div');
  row.className = 'form-row';
  row.append(wrapper(fields[0]), wrapper(fields[1]));
  const actions = document.createElement('div');
  actions.className = 'cw-actions';
  actions.append(submitBtn, status || document.createElement('span'));
  contactPanel.append(row, wrapper(fields[2]), wrapper(fields[3]), actions);

  let idx = 0;
  let busy = false;

  function renderProgress() {
    const list = visible();
    progress.innerHTML = list.map((_, i) => `<span class="cw-seg ${i < idx ? 'is-done' : i === idx ? 'is-current' : ''}"></span>`).join('');
    progress.setAttribute('aria-valuemax', String(list.length));
    progress.setAttribute('aria-valuenow', String(idx + 1));
    countEl.textContent = `Step ${idx + 1} of ${list.length}`;
    backBtn.hidden = idx === 0;
  }

  function buildPanel(step, measure) {
    const panel = document.createElement('div');
    panel.className = 'cw-panel';
    const titleId = `cw-title-${step.key}`;
    panel.innerHTML = `<h2 class="cw-title" id="${titleId}" tabindex="-1"></h2>${step.hint ? '<p class="cw-hint"></p>' : '<p class="cw-hint" hidden></p>'}`;
    panel.querySelector('.cw-title').textContent = step.title;
    if (step.hint) panel.querySelector('.cw-hint').textContent = step.hint;
    if (step.final) { panel.appendChild(measure ? contactPanel.cloneNode(true) : contactPanel); return panel; }
    const group = document.createElement('div');
    group.className = 'cw-options';
    group.setAttribute('role', 'radiogroup');
    group.setAttribute('aria-labelledby', titleId);
    Array.from(step.select.options).filter((o) => o.value).forEach((o) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'cw-card' + (step.select.value === o.value ? ' is-selected' : '');
      card.setAttribute('role', 'radio');
      card.setAttribute('aria-checked', String(step.select.value === o.value));
      card.dataset.value = o.value;
      card.innerHTML = `<span class="cw-ic">${ICONS[o.value] || ''}</span><span class="cw-label"></span>`;
      card.querySelector('.cw-label').textContent = o.textContent.trim();
      card.addEventListener('click', () => choose(step, o.value, card, group));
      group.appendChild(card);
    });
    if (group.children.length < 3) group.classList.add('is-single');
    panel.appendChild(group);
    return panel;
  }

  function show(newIdx, dir) {
    const list = visible();
    idx = Math.max(0, Math.min(newIdx, list.length - 1));
    const next = buildPanel(list[idx]);
    if (dir < 0) next.classList.add('from-left');
    const old = stage.querySelector('.cw-panel');
    const mount = () => {
      if (old) old.remove();
      stage.appendChild(next);
      renderProgress();
      next.querySelector('.cw-title').focus({ preventScroll: true });
      busy = false;
    };
    busy = true;
    if (old && !reduceMotion) {
      old.classList.add('leaving');
      if (dir < 0) old.classList.add('to-right');
      renderProgress();
      setTimeout(mount, 180);
    } else mount();
  }

  function choose(step, value, card, group) {
    if (busy) return;
    step.select.value = value;
    step.select.dispatchEvent(new Event('change', { bubbles: true }));
    group.querySelectorAll('.cw-card').forEach((c) => { const on = c === card; c.classList.toggle('is-selected', on); c.setAttribute('aria-checked', String(on)); });
    // A changed branch must not leave a stale answer for a step that is now skipped.
    if (!AI_RELEVANT.includes(sel.interest.value)) sel.ai.selectedIndex = 0;
    renderProgress();
    track('contact_step_answered', { step: step.key, value });
    busy = true;
    setTimeout(() => show(idx + 1, 1), reduceMotion ? 0 : 280);
  }

  // Keep the form area as tall as its tallest step so the page below never jumps.
  function lockHeight() {
    stage.style.minHeight = '';
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;left:0;right:0;visibility:hidden;pointer-events:none;';
    stage.appendChild(probe);
    let tallest = 0;
    steps.forEach((step) => {
      const panel = buildPanel(step, true);
      panel.style.animation = 'none';
      probe.appendChild(panel);
      tallest = Math.max(tallest, panel.offsetHeight);
      panel.remove();
    });
    probe.remove();
    stage.style.minHeight = tallest + 'px';
  }
  let resizeTimer;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(lockHeight, 150); });
  window.addEventListener('load', lockHeight);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(lockHeight);

  backBtn.addEventListener('click', () => { if (!busy && idx > 0) show(idx - 1, -1); });
  lockHeight();
  show(0, 1);
})();
