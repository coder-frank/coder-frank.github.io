(() => {
  'use strict';
  const S = window.SERVICES || [];
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STATUS = {live:'live', dev:'in development', shipped:'delivered', archive:'archived'};
  const dotClass = s => s === 'live' ? 'dot--ok' : 'dot--' + s;

  $('#year').textContent = new Date().getFullYear();

  /* ---------- intro ---------- */
  (function intro() {
    const root = document.documentElement;
    // split the name into letters for the entrance (h1 keeps an aria-label)
    const h1 = $('.hero__name'), txt = h1.firstChild;
    if (txt && txt.nodeType === 3) {
      const frag = document.createDocumentFragment();
      [...txt.textContent].forEach((c, i) => {
        const sp = document.createElement('span');
        sp.className = 'ch'; sp.textContent = c; sp.style.setProperty('--i', i); sp.setAttribute('aria-hidden', 'true');
        frag.appendChild(sp);
      });
      h1.replaceChild(frag, txt);
    }
    const startHero = () => { root.classList.add('intro'); root.classList.remove('intro-pending'); };
    if (!root.classList.contains('booting')) { if (root.classList.contains('intro-pending')) startHero(); return; }

    const boot = $('#boot'), cmdEl = $('#bootCmd'), out = $('#bootOut'), bar = $('#bootBar');
    const cmd = 'curl -sI https://coder-frank.github.io';
    const lines = [
      ['HTTP/2', '200 OK', 'ok'],
      ['x-engineer:', 'Ebuka Mbanusi'],
      ['x-stack:', 'laravel · payments · queues · real-time'],
      ['x-services:', S.length + ' registered'],
      ['x-status:', 'open to work', 'ok'],
    ];
    const total = cmd.length + lines.length * 8;
    let step = 0, done = false;
    const tick = () => { step++; bar.style.width = Math.min(100, step / total * 100) + '%'; };
    const wait = ms => new Promise(r => setTimeout(r, ms));
    function finish() {
      if (done) return; done = true;
      try { sessionStorage.setItem('booted', '1'); } catch (e) {}
      bar.style.width = '100%';
      boot.classList.add('out');
      setTimeout(startHero, 120);
      setTimeout(() => root.classList.remove('booting'), 800);
      removeEventListener('keydown', finish); removeEventListener('pointerdown', finish);
    }
    addEventListener('keydown', finish); addEventListener('pointerdown', finish);
    (async () => {
      for (const c of cmd) { if (done) return; cmdEl.textContent += c; tick(); await wait(13); }
      await wait(140);
      for (const [k, v, cls] of lines) {
        if (done) return;
        const li = document.createElement('li');
        li.innerHTML = `<span class="k">${k}</span> <span class="${cls || 'v'}">${esc(v)}</span>`;
        out.appendChild(li); for (let i = 0; i < 8; i++) tick();
        await wait(105);
      }
      await wait(260);
      finish();
    })();
  })();

  /* ---------- theme ---------- */
  $('#themeToggle').addEventListener('click', toggleTheme);
  // New theme spreads out as a circle from the toggle (or the click point).
  function toggleTheme(e) {
    const root = document.documentElement;
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    const apply = () => {
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (err) {}
    };
    if (!document.startViewTransition || reduced) return apply();

    let x, y;
    if (e && e.clientX) { x = e.clientX; y = e.clientY; }
    else { const r = $('#themeToggle').getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

    root.classList.add('theme-anim');
    const t = document.startViewTransition(apply);
    t.ready.then(() => {
      root.animate(
        {clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`]},
        {duration: 700, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)'}
      );
    }).catch(() => {});
    t.finished.finally(() => root.classList.remove('theme-anim'));
  }

  /* ---------- toast + copy ---------- */
  const toastEl = $('#toast'); let toastT;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 1800);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast('200 OK · email copied'); }
    catch (e) { toast(text); }
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-copy]'); if (b) copy(b.dataset.copy);
  });

  /* ---------- header ---------- */
  const top = $('.top');
  addEventListener('scroll', () => top.classList.toggle('is-scrolled', scrollY > 8), {passive:true});

  /* ---------- stats ---------- */
  const years = new Date().getFullYear() - 2021;
  const stats = [
    ['services', S.length],
    ['live now', S.filter(s => s.status === 'live').length],
    ['in development', S.filter(s => s.status === 'dev').length],
    ['years shipping', years + '+'],
  ];
  $('#stats').innerHTML = stats.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  $('#regCount').textContent = S.length;

  /* ---------- request log ---------- */
  const logEl = $('#logLines');
  const logSrc = S.filter(s => s.log);
  let logPaused = false, logI = 0;
  const order = logSrc.map((_, i) => i).sort(() => Math.random() - .5);
  function stamp() {
    const d = new Date();
    return [d.getHours(), d.getMinutes(), d.getSeconds()].map(n => String(n).padStart(2, '0')).join(':');
  }
  function pushLine() {
    const s = logSrc[order[logI++ % order.length]];
    const [m, p, ms, note] = s.log;
    const jitter = Math.max(1, Math.round(ms * (0.8 + Math.random() * 0.4)));
    const code = /429/.test(note) ? '429' : m === 'WS' ? '101' : m === 'SIG' ? '—' : /redirect|302/.test(note) ? '302' : (m === 'POST' && /created/.test(note)) ? '201' : '200';
    const li = document.createElement('li');
    li.dataset.id = s.id;
    li.title = 'Open ' + s.name + ' in the registry';
    li.innerHTML = `<span class="t">${stamp()}</span><span class="m">${m}</span><span class="s${code === '429' ? ' w' : ''}">${code}</span><span class="p">${esc(p)}</span><span class="ms">${jitter}ms</span><span class="n"><span class="svc">${esc(s.name)}</span> · ${esc(note)}</span>`;
    logEl.appendChild(li);
    while (logEl.children.length > 14) logEl.firstElementChild.remove();
  }
  for (let i = 0; i < 9; i++) pushLine();
  (function tick() {
    if (!logPaused && !document.hidden && !reduced) pushLine();
    setTimeout(tick, 900 + Math.random() * 1300);
  })();
  logEl.addEventListener('mouseenter', () => { logPaused = true; });
  logEl.addEventListener('mouseleave', () => { logPaused = $('#logPause').getAttribute('aria-pressed') === 'true'; });
  $('#logPause').addEventListener('click', e => {
    const on = e.currentTarget.getAttribute('aria-pressed') !== 'true';
    e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.textContent = on ? 'resume' : 'pause';
    logPaused = on;
  });
  logEl.addEventListener('click', e => { const li = e.target.closest('li'); if (li) openService(li.dataset.id); });

  /* ---------- screenshots ---------- */
  // Framed screenshot of a live project (images from assets/work, made by tools/capture-work.sh)
  function shotHTML(s, sizes) {
    if (!s.shot) return '';
    const host = s.url ? s.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') : '';
    const img = `<img src="assets/work/${s.shot}-800.webp" srcset="assets/work/${s.shot}-800.webp 800w, assets/work/${s.shot}.webp 1600w" sizes="${sizes}" width="1600" height="1000" loading="lazy" decoding="async" alt="${esc(s.name)} homepage">`;
    const bar = `<span class="shot__bar" aria-hidden="true"><span class="shot__dots"><i></i><i></i><i></i></span><span class="shot__url mono">${esc(host)}</span><span class="shot__go mono">visit ↗</span></span>`;
    return s.url
      ? `<a class="shot" href="${s.url}" target="_blank" rel="noopener" aria-label="Visit ${esc(s.name)} live site">${bar}<span class="shot__img">${img}</span></a>`
      : `<div class="shot">${bar}<span class="shot__img">${img}</span></div>`;
  }

  /* ---------- featured ---------- */
  $('#featured').innerHTML = S.filter(s => s.featured).map((s, i) => {
    const steps = s.flow.map((f, j) => `<div class="pipe__step"><b>0${j + 1}</b>${esc(f)}</div>`);
    const pipe = steps.map((st, j) => j < steps.length - 1 ? st + `<div class="pipe__wire" style="--d:${j * .45}s"></div>` : st).join('');
    return `<article class="fcard reveal${s.shot ? ' has-shot' : ''}" id="cs-${s.id}">
      ${shotHTML(s, '(max-width: 760px) 100vw, 840px')}
      <div>
        <div class="fcard__meta"><span class="dot ${dotClass(s.status)}"></span>${String(i + 1).padStart(2, '0')} · ${esc(s.domain)} · ${STATUS[s.status]}</div>
        <h3>${esc(s.name)}</h3>
        <p>${esc(s.line)}</p>
        <div class="tags">${s.stack.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>
        <div class="fcard__links"><a href="${s.cs}">Read case study →</a>${s.url ? `<a href="${s.url}" target="_blank" rel="noopener">Visit ↗</a>` : ''}</div>
      </div>
      <div class="pipe" aria-label="${esc(s.name)} request flow">${pipe}<span class="pipe__note">conceptual flow</span></div>
    </article>`;
  }).join('');

  /* ---------- registry ---------- */
  const domains = ['All', ...[...new Set(S.map(s => s.domain))]];
  let curDomain = 'All', curQuery = '';
  $('#chips').innerHTML = domains.map(d => {
    const n = d === 'All' ? S.length : S.filter(s => s.domain === d).length;
    return `<button class="chip" type="button" data-d="${esc(d)}" aria-pressed="${d === 'All'}">${esc(d)}<sup>${n}</sup></button>`;
  }).join('');
  $('#chips').addEventListener('click', e => {
    const b = e.target.closest('.chip'); if (!b) return;
    curDomain = b.dataset.d;
    $$('.chip').forEach(c => c.setAttribute('aria-pressed', c === b));
    renderRegistry();
  });
  $('#regSearch').addEventListener('input', e => { curQuery = e.target.value.trim().toLowerCase(); renderRegistry(); });
  $('#regReset').addEventListener('click', () => {
    curDomain = 'All'; curQuery = ''; $('#regSearch').value = '';
    $$('.chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.d === 'All'));
    renderRegistry();
  });

  function svcHTML(s) {
    const links = [
      s.cs && `<a href="${s.cs}">Case study →</a>`,
      s.url && `<a href="${s.url}" target="_blank" rel="noopener">Visit ↗</a>`,
      s.repo && `<a href="${s.repo}" target="_blank" rel="noopener">Source ↗</a>`,
    ].filter(Boolean).join('');
    return `<details class="svc" id="svc-${s.id}" data-id="${s.id}">
      <summary><span class="dot ${dotClass(s.status)}" title="${STATUS[s.status]}"></span><span class="svc__name">${esc(s.name)}${s.shot ? '<span class="svc__cam" title="Has a screenshot">◫</span>' : ''}</span><span class="svc__line">${esc(s.line)}</span><span class="svc__dom">${esc(s.domain)}</span></summary>
      <div class="svc__body${s.shot ? ' has-shot' : ''}">
        <div class="svc__info">
          ${s.points ? `<ul>${s.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
          <div class="tags">${s.stack.map(t => `<span class="tag">${esc(t)}</span>`).join('')}<span class="tag">${STATUS[s.status]}</span></div>
          ${links ? `<div class="svc__links">${links}</div>` : `<span class="svc__priv">private repository · details on request</span>`}
        </div>
        ${shotHTML(s, '(max-width: 760px) 100vw, 320px')}
      </div>
    </details>`;
  }
  function renderRegistry() {
    const list = S.filter(s =>
      (curDomain === 'All' || s.domain === curDomain) &&
      (!curQuery || [s.name, s.line, s.domain, ...(s.stack || [])].join(' ').toLowerCase().includes(curQuery)));
    const byYear = {};
    list.forEach(s => (byYear[s.year] ||= []).push(s));
    $('#registryList').innerHTML = Object.keys(byYear).sort((a, b) => b - a).map(y =>
      `<div class="year"><div class="year__label">${y}</div><div>${byYear[y].map(svcHTML).join('')}</div></div>`).join('');
    $('#regEmpty').hidden = list.length > 0;
  }
  renderRegistry();

  function openService(id) {
    let el = document.getElementById('svc-' + id);
    if (!el) { $('#regReset').click(); el = document.getElementById('svc-' + id); }
    if (!el) return;
    el.open = true;
    el.scrollIntoView({behavior: reduced ? 'auto' : 'smooth', block: 'center'});
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  }

  /* ---------- GitHub contributions ---------- */
  (async function heat() {
    const box = $('#heat'), cap = $('#contribCaption');
    const draw = days => {
      // pad so the first column starts on Sunday
      const pad = new Date(days[0].date).getDay();
      box.innerHTML = '<i style="visibility:hidden"></i>'.repeat(pad) +
        days.map(d => `<i data-l="${d.level}" title="${d.count} on ${d.date}"></i>`).join('');
    };
    try {
      const r = await fetch('https://github-contributions-api.jogruber.de/v4/coder-frank?y=last');
      if (!r.ok) throw 0;
      const j = await r.json();
      const total = Object.values(j.total || {})[0];
      draw(j.contributions);
      cap.textContent = `${(total ?? j.contributions.reduce((a, d) => a + d.count, 0)).toLocaleString()} public contributions in the last year`;
    } catch (e) {
      box.innerHTML = Array.from({length: 371}, () => '<i data-l="0"></i>').join('');
      cap.innerHTML = 'activity unavailable · <a href="https://github.com/coder-frank" target="_blank" rel="noopener">see GitHub ↗</a>';
    }
  })();

  /* ---------- reveal ---------- */
  $$('.sec-head, .stack, .runbook, .changelog, .curl, .heat').forEach(el => el.classList.add('reveal'));
  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {rootMargin: '0px 0px -8% 0px'});
    $$('.reveal').forEach(el => io.observe(el));
    // live pipeline animation for the card nearest the middle of the screen
    const io2 = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('is-live', e.isIntersecting)), {rootMargin: '-40% 0px -40% 0px'});
    $$('.fcard').forEach(el => io2.observe(el));
  } else $$('.reveal').forEach(el => el.classList.add('in'));

  /* active nav */
  const navLinks = $$('.nav a');
  const secIO = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) navLinks.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id));
  }), {rootMargin: '-45% 0px -50% 0px'});
  ['work', 'registry', 'stack', 'changelog', 'contact'].forEach(id => secIO.observe(document.getElementById(id)));

  /* ---------- résumé viewer (PDF.js, loaded on first open) ---------- */
  const CV_URL = 'assets/Ebuka_Mbanusi_Resume.pdf?v=2026121801';
  const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/';
  const cv = $('#cv'), cvPages = $('#cvPages'), cvMeta = $('#cvMeta');
  let cvRendered = null;
  async function renderCV() {
    cvPages.innerHTML = '<div class="cv__skel"></div>';
    const pdfjs = await import(PDFJS + 'pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.mjs';
    const doc = await pdfjs.getDocument(CV_URL).promise;
    cvMeta.textContent = `${doc.numPages} pages · PDF`;
    cvPages.innerHTML = '';
    const dpr = Math.min(devicePixelRatio || 1, 2);
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const base = page.getViewport({scale: 1});
      const vp = page.getViewport({scale: (820 / base.width) * dpr});
      const wrap = document.createElement('div');
      wrap.className = 'cv__page'; wrap.dataset.n = `${n} / ${doc.numPages}`;
      wrap.style.animationDelay = (n - 1) * 60 + 'ms';
      const canvas = document.createElement('canvas');
      canvas.width = vp.width; canvas.height = vp.height;
      wrap.appendChild(canvas); cvPages.appendChild(wrap);
      await page.render({canvasContext: canvas.getContext('2d'), viewport: vp}).promise;
      // keep links in the PDF clickable
      const annots = await page.getAnnotations();
      annots.filter(a => a.subtype === 'Link' && a.url).forEach(a => {
        const [x1, y1, x2, y2] = a.rect, W = base.width, H = base.height;
        const l = document.createElement('a');
        l.href = a.url; l.target = '_blank'; l.rel = 'noopener'; l.setAttribute('aria-label', a.url);
        l.style.cssText = `position:absolute;left:${x1 / W * 100}%;top:${(H - y2) / H * 100}%;width:${(x2 - x1) / W * 100}%;height:${(y2 - y1) / H * 100}%`;
        wrap.appendChild(l);
      });
    }
  }
  function openCV() {
    document.body.classList.add('cv-open');
    cv.showModal(); $('#cvClose').focus();
    if (!cvRendered) cvRendered = renderCV().catch(() => {
      cvRendered = null;
      cvMeta.textContent = '';
      cvPages.innerHTML = `<p class="cv__err">Couldn’t load the preview. <a href="${CV_URL}" target="_blank" rel="noopener">Open the PDF ↗</a></p>`;
    });
  }
  $('#cvClose').addEventListener('click', () => cv.close());
  cv.addEventListener('close', () => document.body.classList.remove('cv-open'));
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-resume]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault(); openCV();
  });

  /* ---------- command palette ---------- */
  const pal = $('#palette'), pin = $('#paletteInput'), plist = $('#paletteList');
  const go = id => () => document.getElementById(id).scrollIntoView({behavior: reduced ? 'auto' : 'smooth'});
  const cmds = [
    {t:'Case studies', k:'section', run:go('work')},
    {t:'Service registry', k:'section', run:go('registry')},
    {t:'Stack', k:'section', run:go('stack')},
    {t:'Runbook', k:'section', run:go('runbook')},
    {t:'Changelog', k:'section', run:go('changelog')},
    {t:'Contact', k:'section', run:go('contact')},
    {t:'Copy email address', k:'action', run:() => copy('frankemmanuel249@gmail.com')},
    {t:'View résumé', k:'action', run:openCV},
    {t:'Toggle light / dark', k:'action', run:toggleTheme},
    {t:'GitHub profile', k:'link', run:() => open('https://github.com/coder-frank', '_blank')},
    {t:'LinkedIn', k:'link', run:() => open('https://www.linkedin.com/in/kcoder', '_blank')},
    ...S.map(s => ({t:s.name, k:s.domain.toLowerCase(), run:() => openService(s.id)})),
  ];
  let filtered = cmds, sel = 0;
  function renderPal() {
    const q = pin.value.trim().toLowerCase();
    filtered = cmds.filter(c => !q || (c.t + ' ' + c.k).toLowerCase().includes(q)).slice(0, 40);
    sel = Math.min(sel, Math.max(0, filtered.length - 1));
    plist.innerHTML = filtered.length ? filtered.map((c, i) =>
      `<li role="option" data-i="${i}" aria-selected="${i === sel}"><span>${esc(c.t)}</span><span>${esc(c.k)}</span></li>`).join('')
      : '<li aria-disabled="true"><span class="muted">404 · nothing found</span><span></span></li>';
    const cur = plist.querySelector('[aria-selected="true"]'); if (cur) cur.scrollIntoView({block: 'nearest'});
  }
  function openPal() { if (pal.open) return; pin.value = ''; sel = 0; renderPal(); pal.showModal(); pin.focus(); }
  function run(i) { const c = filtered[i]; if (!c) return; pal.close(); setTimeout(c.run, 30); }
  $('#openPalette').addEventListener('click', openPal);
  pin.addEventListener('input', () => { sel = 0; renderPal(); });
  pin.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, filtered.length - 1); renderPal(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, 0); renderPal(); e.preventDefault(); }
    else if (e.key === 'Enter') { run(sel); e.preventDefault(); }
  });
  plist.addEventListener('click', e => { const li = e.target.closest('li[data-i]'); if (li) run(+li.dataset.i); });
  pal.addEventListener('click', e => { if (e.target === pal) pal.close(); });
  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.open ? pal.close() : openPal(); }
    else if (e.key === '/' && !/input|textarea/i.test(document.activeElement.tagName) && !pal.open) { e.preventDefault(); $('#regSearch').focus(); }
  });
})();
