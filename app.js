/* =========================================================
   Site interactions
   ========================================================= */
const CONFIG = {
  // Set your GitHub username to show the contribution graph + links.
  github: 'vgb95',
};

(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const headerH = () => ($('.site-header')?.offsetHeight || 78);

  $('#year').textContent = new Date().getFullYear();

  /* ---------- Smooth scroll (Lenis) ---------- */
  let lenis = null;
  if (window.Lenis && !reduced) {
    lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true, syncTouch: false });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (id === '#' || a.getAttribute('aria-disabled') === 'true') return;
    const target = id === '#top' ? document.body : $(id);
    if (!target) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(id === '#top' ? 0 : target, { offset: -headerH() - 24 });
    else {
      const y = id === '#top' ? 0 : target.getBoundingClientRect().top + window.scrollY - headerH() - 24;
      window.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
    }
  });

  /* ---------- Text scramble ---------- */
  const GLYPHS = '!<>-_\\/[]{}—=+*^?#01ABCDEFX';
  function scramble(el, finalText, duration = 700) {
    if (reduced) { el.textContent = finalText; return; }
    const from = el.textContent;
    const len = Math.max(from.length, finalText.length);
    const start = performance.now();
    cancelAnimationFrame(el._raf);
    const tick = (t) => {
      const p = Math.min(1, (t - start) / duration);
      let out = '';
      for (let i = 0; i < len; i++) {
        const reveal = i / len < p;
        const ch = finalText[i] || '';
        if (reveal || ch === ' ') out += ch;
        else out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
      if (p < 1) el._raf = requestAnimationFrame(tick);
    };
    el._raf = requestAnimationFrame(tick);
  }
  const scrambleIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target;
      scramble(el, el.dataset.final, 800);
      scrambleIO.unobserve(el);
    });
  }, { threshold: 0.6 });
  $$('[data-scramble]').forEach((el) => { el.dataset.final = el.textContent; scrambleIO.observe(el); });

  // portrait caption decrypt on hover
  const cap = $('[data-decrypt]');
  const frame = $('#portrait');
  if (cap && frame) {
    const original = cap.textContent;
    frame.addEventListener('pointerenter', () => scramble(cap, 'Identity encrypted // access denied', 500));
    frame.addEventListener('pointerleave', () => scramble(cap, original, 500));
  }

  /* ---------- Reveal on scroll ---------- */
  const revealIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('is-visible'); revealIO.unobserve(en.target); }
    });
  }, { threshold: 0.08 });
  $$('.reveal').forEach((el) => revealIO.observe(el));

  /* ---------- Work filters ---------- */
  const groups = $$('.work-group');
  const count = $('#work-count');
  const pad = (n) => String(n).padStart(2, '0');
  const realCards = () => $$('.project-card:not(.is-placeholder)');
  $('#work-total').textContent = pad(realCards().length);
  count.textContent = pad(realCards().length);
  $$('.filter-button').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('.filter-button').forEach((b) => b.classList.toggle('is-active', b === btn));
      const f = btn.dataset.filter;
      let n = 0;
      groups.forEach((g) => {
        const show = f === 'all' || g.dataset.group === f;
        g.classList.toggle('is-hidden', !show);
        if (show) n += $$('.project-card:not(.is-placeholder)', g).length;
      });
      count.textContent = pad(n);
      requestAnimationFrame(layoutThread);
    });
  });

  /* ---------- Skills ---------- */
  const W = { mowiz: 'MOWIZ', ntt: 'NTT DATA', asf: 'Autonomous Software Factory', edu: 'ADE · UNED' };
  const SKILLS = [
    // backend
    { n: 'Java 21', c: 'backend', w: [W.mowiz, W.ntt], note: 'Led the Java 17 → 21 migration of core microservices at MOWIZ.', p: ['Spring Boot', 'RabbitMQ', 'Flyway'] },
    { n: 'Spring Boot', c: 'backend', w: [W.mowiz, W.ntt], note: 'Replaced a high-error IBM WebSphere module with Spring Boot services, zero disruption.', p: ['Java 21', 'Docker', 'Keycloak'] },
    { n: 'Spring Security', c: 'backend', w: [W.mowiz], note: 'Provider-specific Security Chains remediating critical vulnerabilities.', p: ['Keycloak', 'Spring Boot'] },
    { n: 'Keycloak', c: 'backend', w: [W.mowiz], note: 'Identity integrations per provider behind the security chains.', p: ['Spring Security', 'Microservices'] },
    { n: 'RabbitMQ', c: 'backend', w: [W.mowiz], note: 'Backbone of the event-driven architecture at MOWIZ.', p: ['Event-Driven Architecture', 'Java 21'] },
    { n: 'Event-Driven Architecture', c: 'backend', w: [W.mowiz, W.ntt], note: 'Async flows for parking payments and international orchestration.', p: ['RabbitMQ', 'Microservices'] },
    { n: 'Microservices', c: 'backend', w: [W.mowiz, W.ntt], note: 'Designing, splitting and operating services in production.', p: ['Spring Boot', 'Kubernetes', 'Docker'] },
    { n: 'REST APIs', c: 'backend', w: [W.mowiz, W.ntt], note: 'Third-party provider integrations (Orbility, Parkings Admin, Signaturit).', p: ['Spring Boot', 'Payment gateways'] },
    { n: 'Payment gateways', c: 'backend', w: [W.ntt, W.mowiz], note: 'Redsys, Bizum, Apple Pay, Google Pay — strict decimal precision.', p: ['REST APIs', 'PostgreSQL'] },
    { n: 'Python', c: 'backend', w: [W.asf], note: 'ASF is pure Python 3.12 with zero external dependencies.', p: ['Multi-agent orchestration', 'Deterministic gates'] },
    { n: 'TypeScript', c: 'backend', w: [W.ntt], note: 'Typed frontends and tooling.', p: ['Angular'] },
    // ai
    { n: 'Multi-agent orchestration', c: 'ai', w: [W.asf], note: 'State-machine orchestrator from discovery to acceptance.', p: ['Python', 'Deterministic gates', 'Verification loops'] },
    { n: 'Deterministic gates', c: 'ai', w: [W.asf], note: 'Gate Runner: shell=False, path-traversal protection, timeouts, secret redaction.', p: ['Multi-agent orchestration', 'GitHub Actions'] },
    { n: 'Verification loops', c: 'ai', w: [W.asf], note: 'Automated remediation, capped before escalating to BLOCKED_HUMAN.', p: ['Deterministic gates', 'AI code review'] },
    { n: 'MCP tooling', c: 'ai', w: [W.asf], note: 'Model Context Protocol tools wired into agent workflows.', p: ['Multi-agent orchestration'] },
    { n: 'AI code review', c: 'ai', w: [W.asf, W.mowiz], note: 'AI-assisted architecture and code review in the daily loop.', p: ['Verification loops', 'SonarQube'] },
    // infra / data
    { n: 'PostgreSQL', c: 'infra', w: [W.mowiz], note: 'Critical query optimisation behind the −99.9% error drop.', p: ['Flyway', 'Spring Boot'] },
    { n: 'Oracle SQL', c: 'infra', w: [W.ntt], note: 'Enterprise data layer for contracting systems.', p: ['Liquibase', 'Spring Boot'] },
    { n: 'MySQL', c: 'infra', w: [W.mowiz, W.ntt], note: 'Relational stores across services.', p: ['Flyway'] },
    { n: 'Flyway', c: 'infra', w: [W.mowiz], note: 'Automated, versioned database migrations.', p: ['PostgreSQL', 'Java 21'] },
    { n: 'Liquibase', c: 'infra', w: [W.ntt], note: 'Schema change management in enterprise projects.', p: ['Oracle SQL'] },
    { n: 'Docker', c: 'infra', w: [W.ntt, W.mowiz], note: 'Containerised services for every environment.', p: ['Kubernetes', 'GitHub Actions'] },
    { n: 'Kubernetes', c: 'infra', w: [W.ntt], note: 'Azure Kubernetes Service (AKS) and OpenShift deployments.', p: ['Docker', 'GitHub Actions'] },
    { n: 'OpenShift', c: 'infra', w: [W.ntt], note: 'Enterprise container platform.', p: ['Kubernetes', 'Jenkins'] },
    { n: 'GitHub Actions', c: 'infra', w: [W.ntt, W.asf], note: 'CI/CD pipelines that cut deploy time by more than 80%.', p: ['Docker', 'Kubernetes'] },
    { n: 'Jenkins', c: 'infra', w: [W.ntt], note: 'Legacy pipelines, kept alive and then migrated.', p: ['OpenShift'] },
    { n: 'Grafana', c: 'infra', w: [W.mowiz], note: 'The dashboard you check the morning after a deploy.', p: ['Kibana'] },
    { n: 'Kibana', c: 'infra', w: [W.mowiz, W.ntt], note: 'Log forensics while fixing broken logging pipelines.', p: ['Grafana'] },
    { n: 'SonarQube', c: 'infra', w: [W.ntt], note: 'Static analysis as a quality gate.', p: ['GitHub Actions', 'AI code review'] },
    // frontend
    { n: 'Angular', c: 'frontend', w: [W.ntt], note: 'Enterprise frontends talking to the services I build.', p: ['TypeScript', 'HTML5 / CSS3'] },
    { n: 'HTML5 / CSS3', c: 'frontend', w: [W.ntt], note: 'Including this site — vanilla, no framework.', p: ['Angular'] },
    // product
    { n: 'End-to-end ownership', c: 'product', w: [W.mowiz, W.asf], note: 'Took a noisy platform from ~20k errors/day to <20 — diagnosis, fix, dashboards, follow-up.', p: ['Impact metrics', 'Grafana'] },
    { n: 'Spec-driven development', c: 'product', w: [W.asf], note: 'Specs are normalised and SHA-256 hashed; human approvals are bound to them.', p: ['Multi-agent orchestration', 'Deterministic gates'] },
    { n: 'Impact metrics', c: 'product', w: [W.mowiz, W.ntt], note: 'Errors/day, deploy minutes, payment consistency — the numbers I report, not the tickets I close.', p: ['End-to-end ownership', 'Grafana'] },
    { n: 'Business acumen', c: 'product', w: [W.edu], note: 'A business degree: P&L, unit economics, prioritisation. I can talk to founders in their language.', p: ['Impact metrics', 'End-to-end ownership'] },
    { n: 'Partner integrations', c: 'product', w: [W.mowiz, W.ntt], note: 'Orbility, Parkings Admin, Signaturit, payment providers — shipping with external teams.', p: ['REST APIs', 'Payment gateways'] },
  ];
  const CATS = {
    ai: { name: 'AI-Native', desc: 'Agents, deterministic gates, verification loops' },
    product: { name: 'Product', desc: 'Ownership, specs, metrics, business sense' },
    backend: { name: 'Backend', desc: 'Java & Spring services, events, security, payments' },
    infra: { name: 'Data & Infra', desc: 'Databases, migrations, containers, CI/CD, observability' },
    frontend: { name: 'Frontend', desc: 'TypeScript, Angular, the web platform' },
  };
  const chipsEl = $('#skills-chips');
  const detailEl = $('#skills-detail');
  const areasEl = $('#skills-areas');
  const shownEl = $('#skills-shown');
  let cat = 'all';
  let query = '';
  let selected = 'Multi-agent orchestration';

  $('#kpi-skills').textContent = SKILLS.length;

  function renderAreas() {
    areasEl.innerHTML = Object.entries(CATS).map(([k, v]) => {
      const n = SKILLS.filter((s) => s.c === k).length;
      return `<li><b>${v.name}</b><span>${v.desc}</span><em>${String(n).padStart(2, '0')}</em></li>`;
    }).join('');
  }

  function renderChips() {
    const q = query.trim().toLowerCase();
    const order = Object.keys(CATS);
    const list = SKILLS
      .filter((s) => (cat === 'all' || s.c === cat) && (!q || s.n.toLowerCase().includes(q) || s.note.toLowerCase().includes(q)))
      .sort((a, b) => order.indexOf(a.c) - order.indexOf(b.c));
    shownEl.textContent = `· ${list.length} / ${SKILLS.length}`;
    if (!list.length) { chipsEl.innerHTML = '<p class="skills-empty">Nothing matches — yet.</p>'; return; }
    chipsEl.innerHTML = list.map((s) =>
      `<button class="skill-chip${s.n === selected ? ' is-selected' : ''}" data-skill="${s.n}">${s.n}<small>${s.w.length}</small></button>`
    ).join('');
  }

  function renderDetail(name) {
    const s = SKILLS.find((x) => x.n === name);
    if (!s) return;
    detailEl.innerHTML = `
      <p class="d-label">In production</p>
      <h3>${s.n}</h3>
      <div class="d-cat">// ${CATS[s.c].name.toLowerCase()}</div>
      <p class="d-note">${s.note}</p>
      <ul>${s.w.map((w) => `<li>${w}<span>${w === W.asf ? 'side project' : w === W.edu ? 'education' : 'shipped'}</span></li>`).join('')}</ul>
      <div class="d-paired">
        <p class="d-label">Often paired with</p>
        <div>${s.p.map((p) => `<button data-skill="${p}">${p}</button>`).join('')}</div>
      </div>`;
  }

  function select(name) {
    selected = name;
    renderDetail(name);
    $$('.skill-chip', chipsEl).forEach((c) => c.classList.toggle('is-selected', c.dataset.skill === name));
  }

  chipsEl.addEventListener('click', (e) => { const b = e.target.closest('[data-skill]'); if (b) select(b.dataset.skill); });
  detailEl.addEventListener('click', (e) => { const b = e.target.closest('[data-skill]'); if (b) select(b.dataset.skill); });
  chipsEl.addEventListener('mouseover', (e) => {
    const b = e.target.closest('.skill-chip');
    if (!b) return;
    const s = SKILLS.find((x) => x.n === b.dataset.skill);
    const related = new Set(s.p);
    SKILLS.forEach((x) => { if (x.p.includes(s.n)) related.add(x.n); });
    $$('.skill-chip', chipsEl).forEach((c) => {
      const n = c.dataset.skill;
      c.classList.toggle('is-related', related.has(n));
      c.classList.toggle('is-dimmed', n !== s.n && !related.has(n));
    });
  });
  chipsEl.addEventListener('mouseleave', () => {
    $$('.skill-chip', chipsEl).forEach((c) => c.classList.remove('is-related', 'is-dimmed'));
  });
  $$('.skills-tab').forEach((t) => t.addEventListener('click', () => {
    $$('.skills-tab').forEach((x) => x.classList.toggle('is-active', x === t));
    cat = t.dataset.cat;
    renderChips();
  }));
  $('#skills-search').addEventListener('input', (e) => { query = e.target.value; renderChips(); });

  renderAreas();
  renderChips();
  renderDetail(selected);

  /* ---------- GitHub ---------- */
  const ghGrid = $('#github-grid');
  if (CONFIG.github) {
    const url = `https://github.com/${CONFIG.github}`;
    const gl = $('#github-link');
    gl.href = url; gl.removeAttribute('aria-disabled');
    gl.textContent = `github.com/${CONFIG.github} ↗`;
    const cg = $('#contact-github');
    cg.href = url; cg.textContent = 'GitHub'; cg.removeAttribute('aria-disabled');
    fetch(`https://github-contributions-api.jogruber.de/v4/${CONFIG.github}?y=last`)
      .then((r) => r.json())
      .then((data) => {
        const days = data.contributions || [];
        ghGrid.innerHTML = days.map((d) => `<i class="l${d.level}" title="${d.date}: ${d.count}"></i>`).join('');
        const total = Object.values(data.total || {}).reduce((a, b) => a + b, 0);
        $('#github-total').textContent = `${total} contributions in the last year`;
        layoutThread();
      })
      .catch(() => { $('#github-total').textContent = 'Contributions unavailable right now.'; });
  } else {
    // PLACEHOLDER skeleton graph until CONFIG.github is set
    $('#github-card').classList.add('is-skeleton');
    ghGrid.innerHTML = Array.from({ length: 53 * 7 }, (_, i) => {
      const w = Math.floor(i / 7);
      const lvl = Math.random() < 0.12 + w / 53 * 0.5 ? 1 + Math.floor(Math.random() * Math.min(4, 1 + w / 13)) : 0;
      return `<i class="l${lvl}"></i>`;
    }).join('');
  }
  // placeholder links: don't jump to top
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[aria-disabled="true"], a[href="#"]');
    if (a) e.preventDefault();
  }, true);

  /* ---------- Story thread ---------- */
  const story = $('#story');
  const rail = $('.story-rail');
  const base = $('.thread-base', rail);
  const prog = $('.thread-progress', rail);
  const head = $('.thread-head', rail);
  const nodesG = $('.thread-nodes', rail);
  const markers = $$('.journey-marker');
  let nodes = [];

  function layoutThread() {
    const sTop = story.getBoundingClientRect().top;
    const secs = $$('[data-node]', story).filter((s) => !s.hidden);
    nodes = secs.map((sec) => {
      const label = $('.section-label', sec) || sec;
      const r = label.getBoundingClientRect();
      return { y: r.top - sTop + r.height / 2, sec };
    });
    nodesG.innerHTML = nodes.map((n) => `<circle class="thread-node" cx="10" cy="${n.y}" r="5"></circle>`).join('');
    if (nodes.length) {
      base.setAttribute('y1', nodes[0].y);
      base.setAttribute('y2', nodes[nodes.length - 1].y);
      prog.setAttribute('y1', nodes[0].y);
    }
    updateThread();
  }

  function updateThread() {
    if (!nodes.length) return;
    const sTop = story.getBoundingClientRect().top;
    const endY = nodes[nodes.length - 1].y;
    const p = Math.max(nodes[0].y, Math.min(endY, window.innerHeight * 0.58 - sTop));
    prog.setAttribute('y2', p);
    head.setAttribute('cy', p);
    $$('.thread-node', nodesG).forEach((c, i) => c.classList.toggle('is-active', nodes[i].y <= p));
    markers.forEach((m) => m.classList.toggle('is-active', m.getBoundingClientRect().top < window.innerHeight * 0.65));
    const ghCard = $('.github-activity');
    if (ghCard) ghCard.classList.toggle('is-merged', ghCard.getBoundingClientRect().top < window.innerHeight * 0.58);
  }

  /* ---------- Active nav link ---------- */
  const navMap = $$('.nav-links a[href^="#"]').map((a) => ({ a, sec: $(a.getAttribute('href')) })).filter((x) => x.sec);
  function updateNav() {
    const y = window.innerHeight * 0.35;
    let current = null;
    navMap.forEach(({ a, sec }) => { if (sec.getBoundingClientRect().top < y) current = a; });
    navMap.forEach(({ a }) => a.classList.toggle('is-current', a === current));
  }

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { updateThread(); updateNav(); ticking = false; });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => requestAnimationFrame(layoutThread));
  if ('ResizeObserver' in window) new ResizeObserver(() => layoutThread()).observe(story);
  window.addEventListener('load', layoutThread);
  layoutThread();
  updateNav();
})();
