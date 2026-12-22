/* =========================================================
   GRUPO FESEMEX · script.js
   Todo el contenido es visible por defecto; los estados ocultos
   solo existen cuando este archivo carga (clase js-ok).
   ========================================================= */
(function () {
  'use strict';

  /* ---------- Constante única de WhatsApp ---------- */
  const WHATSAPP = '524492584106';

  const root = document.documentElement;
  root.classList.add('js-ok');

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const safe = fn => { try { fn(); } catch (e) { if (window.console) console.warn('[fesemex]', e); } };
  const vh = () => window.innerHeight;
  const vw = () => window.innerWidth;

  /* ---------- WhatsApp ---------- */
  const waURL = msg => 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(msg);
  const hasWA = !!WHATSAPP;
  if (!hasWA) root.classList.add('no-wa');
  function openWA(msg) {
    if (!hasWA) return false;
    const w = window.open(waURL(msg), '_blank', 'noopener');
    if (!w) window.location.href = waURL(msg);
    return true;
  }
  safe(() => {
    $$('.js-wa').forEach(a => {
      if (!hasWA) { a.setAttribute('href', '#contacto'); return; }
      a.setAttribute('href', waURL(a.dataset.msg || 'Hola FESEMEX, quiero cotizar una obra o servicio.'));
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener');
    });
  });

  /* ---------- Ciclo central (rAF) ---------- */
  const tasks = [];
  let lastT = performance.now();
  let lastY = window.scrollY, velS = 0;
  function loop(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    const dy = window.scrollY - lastY;
    lastY = window.scrollY;
    velS = lerp(velS, dy, 0.12);
    for (let i = 0; i < tasks.length; i++) { try { tasks[i](dt, now); } catch (e) { /* una tarea rota no detiene al resto */ } }
    requestAnimationFrame(loop);
  }

  /* =========================================================
     CARGADOR
     ========================================================= */
  let introDone = false;
  function runIntro() {
    if (introDone) return; introDone = true;
    if (window.anime && !reduce) {
      anime({ targets: '.h1 .wi', translateY: ['115%', '0%'], duration: 1100, delay: anime.stagger(70), easing: 'easeOutExpo' });
    }
    root.classList.remove('anime-ok');
    // si anime ya dejó estilos en línea, quedan en 0%; si no, la transición CSS los baja
  }
  safe(() => {
    const loader = $('#loader');
    if (!loader) { runIntro(); return; }
    // el estado «oculto» de las palabras del H1 solo si anime está disponible
    if (window.anime && !reduce) root.classList.add('anime-ok');
    document.body.classList.add('is-locked');
    const arc = $('#loaderArc'), num = $('#loaderNum'), stage = $('#loaderStage');
    const stages = ['Trazando el plano', 'Colando la losa', 'Instalando', 'Entregando'];
    const t0 = performance.now();
    let loaded = document.readyState === 'complete';
    window.addEventListener('load', () => { loaded = true; });
    const DUR = reduce ? 300 : 1800, MAX = reduce ? 400 : 2300;
    let closed = false;
    function close() {
      if (closed) return; closed = true;
      arc.style.strokeDashoffset = 0; num.textContent = '100';
      loader.classList.add('is-out');
      document.body.classList.remove('is-locked');
      setTimeout(runIntro, 350);
      setTimeout(() => { loader.style.display = 'none'; }, 1200);
    }
    function frame(now) {
      if (closed) return;
      const t = now - t0;
      let p = clamp(t / DUR, 0, 1);
      if (!loaded && p > 0.94) p = 0.94;
      const e = easeOut(p);
      arc.style.strokeDashoffset = String(100 - e * 100);
      num.textContent = String(Math.round(e * 100)).padStart(2, '0');
      stage.textContent = stages[Math.min(3, Math.floor(e * 4))];
      if ((p >= 1 && loaded) || t >= MAX) { close(); return; }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    setTimeout(close, MAX + 100);
    setTimeout(() => document.body.classList.remove('is-locked'), 3200);
    // por si el H1 quedó oculto (anime falló a medias)
    setTimeout(() => { root.classList.remove('anime-ok'); $$('.h1 .wi').forEach(w => { w.style.transform = ''; }); }, 5200);
  });

  /* =========================================================
     HEADER, PROGRESO Y MENÚ
     ========================================================= */
  safe(() => {
    const hdr = $('#hdr'), bar = $('#progress');
    const links = $$('.hdr__nav a');
    const targets = links.map(a => $(a.getAttribute('href')));
    tasks.push(() => {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - vh();
      bar.style.transform = 'scaleX(' + (max > 0 ? clamp(y / max, 0, 1) : 0) + ')';
      hdr.classList.toggle('is-small', y > 60);
      let active = -1;
      targets.forEach((t, i) => { if (t && t.getBoundingClientRect().top <= vh() * 0.4) active = i; });
      links.forEach((a, i) => a.classList.toggle('is-active', i === active));
    });

    const burger = $('#burger'), menu = $('#menu');
    function setMenu(open) {
      menu.classList.toggle('is-open', open);
      menu.setAttribute('aria-hidden', String(!open));
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      document.body.classList.toggle('is-locked', open);
    }
    burger.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
    $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
    window.addEventListener('resize', () => { if (vw() >= 1024) setMenu(false); });
  });

  /* =========================================================
     RODILLOS DE DÍGITOS
     ========================================================= */
  safe(() => {
    $$('.roller').forEach(el => {
      const v = Number(el.dataset.v);
      if (!isFinite(v)) return;
      const txt = v.toLocaleString('en-US') + (el.dataset.suf || '');
      const label = el.getAttribute('aria-label');
      el.textContent = '';
      let k = 0;
      txt.split('').forEach(ch => {
        if (/\d/.test(ch)) {
          const dg = document.createElement('span');
          dg.className = 'dg';
          dg.style.setProperty('--d', ch);
          dg.style.setProperty('--k', String(k++));
          dg.setAttribute('aria-hidden', 'true');
          const col = document.createElement('span');
          for (let i = 0; i < 10; i++) { const n = document.createElement('i'); n.textContent = String(i); col.appendChild(n); }
          dg.appendChild(col);
          el.appendChild(dg);
        } else {
          const s = document.createElement('span');
          s.className = 'sp'; s.textContent = ch; s.setAttribute('aria-hidden', 'true');
          el.appendChild(s);
        }
      });
      if (label) el.setAttribute('aria-label', label);
      el.setAttribute('role', 'img');
    });
  });

  /* =========================================================
     REVELADOS (IntersectionObserver + respaldo por geometría)
     ========================================================= */
  const revealSel = '.reveal, .io, .step';
  function revealGeometry() {
    const h = vh();
    $$(revealSel).forEach(el => {
      if (el.classList.contains('in')) return;
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return;
      if (r.top < h * 0.96 && r.bottom > 0 && r.left < vw() && r.right > 0) el.classList.add('in');
    });
  }
  safe(() => {
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
      }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
      $$(revealSel).forEach(el => io.observe(el));
    }
    let ticking = false;
    const onMove = () => {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => { ticking = false; revealGeometry(); });
    };
    window.addEventListener('scroll', onMove, { passive: true });
    window.addEventListener('resize', onMove);
    window.addEventListener('load', onMove);
    setTimeout(revealGeometry, 2000);
    setTimeout(revealGeometry, 3500);
    revealGeometry();
  });

  /* =========================================================
     CHISPAS (canvas)
     ========================================================= */
  function createSparks(canvas, count, host) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const cols = ['255,194,26', '255,233,160', '255,150,40', '255,255,255'];
    let w = 0, h = 0, dpr = 1, parts = [], running = true;
    const mouse = { x: -999, y: -999 };
    function size() {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, r.width); h = Math.max(1, r.height);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function mk(initial) {
      return {
        x: Math.random() * w, y: initial ? Math.random() * h : h + Math.random() * 40,
        r: 0.6 + Math.random() * 1.9, vy: 18 + Math.random() * 55, vx: 0,
        ph: Math.random() * 6.28, f: 0.6 + Math.random() * 1.6, sw: 8 + Math.random() * 22,
        c: cols[(Math.random() * cols.length) | 0], t: Math.random() * 10
      };
    }
    function init() { size(); parts = []; for (let i = 0; i < count; i++) parts.push(mk(true)); if (reduce) drawStatic(); }
    function drawStatic() {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = 'rgba(255,194,26,.7)';
        ctx.beginPath(); ctx.arc(w * (0.25 + i * 0.25), h * (0.4 + i * 0.1), 2, 0, 6.28); ctx.fill();
      }
    }
    host.addEventListener('pointermove', e => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    }, { passive: true });
    host.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
    window.addEventListener('resize', () => { size(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => { running = es[0].isIntersecting; }).observe(host);
    }
    init();
    return function tick(dt, now) {
      if (reduce || !running) return;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        p.t += dt;
        p.y -= p.vy * dt;
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy);
        if (d < 120 && d > 0.1) { const f = (1 - d / 120) * 260; p.vx += (dx / d) * f * dt; p.y += (dy / d) * f * dt * 0.4; }
        p.vx *= 0.96;
        p.x += p.vx * dt + Math.sin(p.t * 1.2 + p.ph) * p.sw * dt;
        if (p.y < -10 || p.x < -20 || p.x > w + 20) { parts[i] = mk(false); continue; }
        const a = 0.35 + 0.65 * Math.abs(Math.sin(p.t * p.f + p.ph));
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
        g.addColorStop(0, 'rgba(' + p.c + ',' + a + ')');
        g.addColorStop(1, 'rgba(' + p.c + ',0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 5, 0, 6.28); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    };
  }
  safe(() => {
    const c1 = $('#sparks');
    if (c1) { const t = createSparks(c1, vw() < 768 ? 45 : 90, $('#inicio')); if (t) tasks.push(t); }
    const c2 = $('#sparks2');
    if (c2) { const t = createSparks(c2, 40, $('#contacto')); if (t) tasks.push(t); }
  });

  /* =========================================================
     HERO: inclinación 3D, palabra rotatoria, marquesina
     ========================================================= */
  safe(() => {
    const tilt = $('#insigniaTilt'), hero = $('#inicio');
    if (!tilt || !hero) return;
    let tx = 0, ty = 0, cx = 0, cy = 0, lastPtr = -1e9, visible = true;
    hero.addEventListener('pointermove', e => {
      if (coarse) return;
      const r = tilt.getBoundingClientRect();
      const nx = (e.clientX - (r.left + r.width / 2)) / Math.max(1, vw() / 2);
      const ny = (e.clientY - (r.top + r.height / 2)) / Math.max(1, vh() / 2);
      ty = clamp(nx, -1, 1) * 10; tx = clamp(-ny, -1, 1) * 10;
      lastPtr = performance.now();
    }, { passive: true });
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(hero);
    tasks.push((dt, now) => {
      if (!visible || reduce) return;
      if (now - lastPtr > 2500) { ty = Math.sin(now / 1800) * 8; tx = Math.cos(now / 2400) * 5; }
      cx = lerp(cx, tx, 0.08); cy = lerp(cy, ty, 0.08);
      tilt.style.transform = 'rotateX(' + cx.toFixed(2) + 'deg) rotateY(' + cy.toFixed(2) + 'deg)';
    });
  });

  safe(() => {
    const rot = $('#rot');
    if (!rot || reduce) return;
    const words = ['Fontanería', 'Electricidad', 'Impermeabilización', 'Tablaroca', 'Pintura', 'Minisplit', 'Acero inoxidable', 'Herrería'];
    let i = 0;
    const em = rot.firstElementChild;
    setInterval(() => {
      if (document.hidden) return;
      i = (i + 1) % words.length;
      if (window.anime) {
        anime({
          targets: em, translateY: '-110%', opacity: 0, duration: 380, easing: 'easeInCubic',
          complete: () => {
            em.textContent = words[i];
            anime({ targets: em, translateY: ['110%', '0%'], opacity: [0, 1], duration: 520, easing: 'easeOutCubic' });
          }
        });
      } else {
        em.textContent = words[i];
      }
    }, 2200);
  });

  safe(() => {
    const rows = $$('.mq__row').map(row => {
      const track = $('.mq__track', row);
      return { track, dir: Number(row.dataset.dir) || -1, x: 0, W: 0 };
    });
    function measure() {
      rows.forEach(r => {
        r.W = r.track.scrollWidth / 2;
        r.x = r.dir > 0 ? -r.W : 0;
      });
    }
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    const hero = $('#inicio');
    let visible = true;
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(hero);
    let skew = 0;
    tasks.push(dt => {
      if (reduce || !visible) return;
      const v = Math.abs(velS);
      const targetSkew = clamp(velS * 0.5, -8, 8);
      skew = lerp(skew, targetSkew, 0.1);
      rows.forEach(r => {
        if (!r.W) return;
        const base = r.W / 40;
        r.x += r.dir * (base + v * 40) * dt;
        if (r.dir < 0 && r.x <= -r.W) r.x += r.W;
        if (r.dir > 0 && r.x >= 0) r.x -= r.W;
        r.track.style.transform = 'translate3d(' + r.x.toFixed(1) + 'px,0,0) skewX(' + (-skew * r.dir).toFixed(2) + 'deg)';
      });
    });
  });

  /* =========================================================
     MANIFIESTO (palabra por palabra) + tablero
     ========================================================= */
  safe(() => {
    const sec = $('#nosotros');
    const words = $$('.manifest__text .w');
    const extra = $('.manifest__extra');
    const rollers = $$('.board .roller');
    const grid = $('.manifest__grid');
    let cur = 0;
    function apply(p) {
      const n = words.length;
      words.forEach((w, i) => {
        const t = clamp((p / 0.7) * n - i, 0, 1);
        w.style.opacity = (0.34 + 0.66 * t).toFixed(3);
      });
      if (p > 0.55) {
        extra.classList.add('on');
        rollers.forEach(r => r.classList.add('in'));
      }
      grid.style.setProperty('--gy', (-p * 80).toFixed(1) + 'px');
    }
    function target() {
      const r = sec.getBoundingClientRect();
      const total = r.height - vh();
      return total <= 0 ? 1 : clamp(-r.top / total, 0, 1);
    }
    cur = target(); apply(cur);
    tasks.push(() => {
      const t = target();
      if (Math.abs(t - cur) < 0.0005) { if (cur !== t) { cur = t; apply(cur); } return; }
      cur = lerp(cur, t, 0.08); apply(cur);
    });
  });

  /* =========================================================
     SECTORES: la imagen que se abre + paneles
     ========================================================= */
  safe(() => {
    const wrap = $('#open'), frame = $('#openFrame');
    const ows = $$('.ow');
    ows.forEach((w, i) => { w.style.transitionDelay = (i * 0.12) + 's'; });
    let cur = -1;
    function target() {
      const r = wrap.getBoundingClientRect();
      const total = r.height - vh();
      return clamp(-r.top / Math.max(1, total), 0, 1);
    }
    function apply(p) {
      const e = easeOut(clamp(p / 0.8, 0, 1));
      const iy = 22 * (1 - e), ix = 30 * (1 - e), rr = 28 * (1 - e);
      frame.style.clipPath = 'inset(' + iy.toFixed(2) + '% ' + ix.toFixed(2) + '% round ' + rr.toFixed(1) + 'px)';
      frame.style.setProperty('--s', (1.3 - 0.3 * e).toFixed(3));
      ows.forEach(w => w.classList.toggle('on', p > 0.55));
    }
    cur = target(); apply(cur);
    tasks.push(() => {
      const t = target();
      if (Math.abs(t - cur) < 0.0005) return;
      cur = lerp(cur, t, 0.1);
      apply(cur);
    });
  });

  safe(() => {
    const panels = $$('.panel');
    function activate(p) { panels.forEach(x => x.classList.toggle('is-active', x === p)); }
    panels.forEach(p => {
      p.addEventListener('mouseenter', () => { if (vw() >= 1024) activate(p); });
      p.addEventListener('focus', () => activate(p));
      p.addEventListener('click', () => activate(p));
    });
    const imgs = panels.map(p => $('.panel__img img', p));
    tasks.push(() => {
      panels.forEach((p, i) => {
        const r = p.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh() + 100) return;
        const off = (r.top + r.height / 2 - vh() / 2) * -0.07;
        imgs[i].style.setProperty('--py', off.toFixed(1) + 'px');
      });
    });
  });

  /* =========================================================
     SERVICIOS: scroll horizontal fijado (≥1024) + tarjetas 3D
     ========================================================= */
  safe(() => {
    const svc = $('#servicios'), track = $('#svcTrack'), bar = $('#svcBar');
    let pinned = false, maxX = 0, cur = 0;
    function layout() {
      const want = vw() >= 1024;
      if (want) {
        svc.classList.add('is-pinned');
        pinned = true;
        track.style.transform = '';
        const pad = vw() * 0.08;
        maxX = Math.max(0, track.offsetWidth + pad - vw());
        svc.style.height = (maxX + vh()) + 'px';
      } else {
        svc.classList.remove('is-pinned');
        pinned = false; maxX = 0;
        svc.style.height = '';
        track.style.transform = '';
      }
    }
    layout();
    window.addEventListener('resize', layout);
    window.addEventListener('load', layout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    function target() {
      const r = svc.getBoundingClientRect();
      return maxX <= 0 ? 0 : clamp(-r.top / maxX, 0, 1);
    }
    tasks.push(() => {
      if (!pinned) return;
      const t = target();
      cur = lerp(cur, t, 0.07);
      if (Math.abs(t - cur) < 0.0003) cur = t;
      track.style.transform = 'translate3d(' + (-cur * maxX).toFixed(1) + 'px,0,0)';
      if (bar) bar.style.transform = 'scaleX(' + cur.toFixed(4) + ')';
    });

    if (!coarse) {
      $$('.scard').forEach(c => {
        c.addEventListener('pointermove', e => {
          const r = c.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
          c.style.setProperty('--ry', ((px - 0.5) * 12).toFixed(2) + 'deg');
          c.style.setProperty('--rx', ((0.5 - py) * 12).toFixed(2) + 'deg');
          c.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
          c.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
        });
        c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
      });
    }
  });

  /* =========================================================
     ANILLO 3D
     ========================================================= */
  safe(() => {
    const stage = $('#stage'), ring = $('#ring');
    if (!stage || !ring || reduce) return;
    let angle = 0, visible = false, hover = 0, hoverT = 0;
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(stage);
    else visible = true;
    stage.addEventListener('pointerenter', () => { hoverT = 1; });
    stage.addEventListener('pointerleave', () => { hoverT = 0; });
    const r = () => parseFloat(getComputedStyle(stage).getPropertyValue('--r')) || 190;
    function setR() { ring.style.setProperty('--r', r() + 'px'); }
    setR(); window.addEventListener('resize', setR);
    tasks.push(dt => {
      if (!visible) return;
      hover = lerp(hover, hoverT, 0.08);
      const speed = (9 + Math.abs(velS) * 5) * (1 - hover * 0.95);
      angle = (angle + speed * dt) % 360;
      ring.style.transform = 'rotateY(' + angle.toFixed(2) + 'deg)';
    });
  });

  /* =========================================================
     FERRETERÍA: pedido
     ========================================================= */
  safe(() => {
    const form = $('#orderForm');
    if (!form) return;
    $$('.ochip', form).forEach(c => c.addEventListener('click', () => {
      c.setAttribute('aria-pressed', String(c.getAttribute('aria-pressed') !== 'true'));
    }));
    const msg = $('#oMsg');
    form.addEventListener('submit', e => {
      e.preventDefault();
      const cats = $$('.ochip[aria-pressed="true"]', form).map(c => c.textContent.trim());
      const list = $('#oList').value.trim();
      const name = $('#oName').value.trim();
      if (!cats.length && !list) { msg.textContent = 'Elige una categoría o escribe tu lista para continuar.'; $('#oList').focus(); return; }
      if (!hasWA) { msg.textContent = 'El pedido por WhatsApp estará disponible muy pronto.'; return; }
      let t = 'Hola FESEMEX, quiero hacer un pedido de ferretería.';
      if (name) t += '\nNombre: ' + name;
      if (cats.length) t += '\nCategorías: ' + cats.join(', ');
      if (list) t += '\nMi lista: ' + list;
      msg.textContent = 'Abriendo WhatsApp…';
      openWA(t);
    });
  });

  /* =========================================================
     PROCESO: línea que se dibuja + casco
     ========================================================= */
  safe(() => {
    const body = $('#procBody'), path = $('#procPath'), helmet = $('#helmet');
    const steps = $$('.step');
    const photoImg = $('.proc__photo img');
    const photo = $('.proc__photo');
    if (!body || !path) return;
    let cur = 0, L = 1;
    try { L = path.getTotalLength() || 1; } catch (e) { L = 1; }
    function target() {
      const r = body.getBoundingClientRect();
      return clamp((vh() * 0.6 - r.top) / r.height, 0, 1);
    }
    function apply(p) {
      path.style.strokeDashoffset = String(1 - p);
      let pt = { x: 50, y: p * 1000 };
      try { pt = path.getPointAtLength(p * L); } catch (e) { /* sin SVG geometry */ }
      helmet.style.left = (pt.x).toFixed(2) + '%';
      helmet.style.top = (pt.y / 10).toFixed(2) + '%';
      const br = body.getBoundingClientRect();
      steps.forEach(s => {
        const r = s.getBoundingClientRect();
        const frac = ((r.top + r.height / 2) - br.top) / br.height;
        s.classList.toggle('is-on', pt.y / 1000 >= frac - 0.03);
      });
    }
    cur = target(); apply(cur);
    tasks.push(() => {
      const t = target();
      if (Math.abs(t - cur) > 0.0004) { cur = lerp(cur, t, 0.08); apply(cur); }
      if (photo && photoImg) {
        const r = photo.getBoundingClientRect();
        if (r.bottom > 0 && r.top < vh()) photoImg.style.setProperty('--py', ((r.top + r.height / 2 - vh() / 2) * -0.08).toFixed(1) + 'px');
      }
    });
  });

  /* =========================================================
     COMPARADOR PLANO ↔ OBRA
     ========================================================= */
  safe(() => {
    const cmp = $('#cmp'), range = $('#cmpRange');
    if (!cmp) return;
    let x = 50, auto = !reduce, drag = false, lastI = 0, phase = 0, visible = false;
    function set(v) {
      x = clamp(v, 0, 100);
      cmp.style.setProperty('--x', x.toFixed(2) + '%');
      range.value = String(Math.round(x));
    }
    function fromEvent(e) {
      const r = cmp.getBoundingClientRect();
      set(((e.clientX - r.left) / r.width) * 100);
    }
    function interacted() { auto = false; lastI = performance.now(); }
    cmp.addEventListener('pointerdown', e => {
      if (e.target === range) return;
      drag = true; interacted(); fromEvent(e);
      try { cmp.setPointerCapture(e.pointerId); } catch (er) { /* noop */ }
    });
    cmp.addEventListener('pointermove', e => { if (drag) { interacted(); fromEvent(e); } });
    const end = () => { drag = false; lastI = performance.now(); };
    cmp.addEventListener('pointerup', end);
    cmp.addEventListener('pointercancel', end);
    range.addEventListener('input', () => { interacted(); set(Number(range.value)); });
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(cmp);
    else visible = true;
    tasks.push((dt, now) => {
      if (!visible || reduce) return;
      if (!auto && !drag && now - lastI > 4000) {
        auto = true;
        phase = Math.asin(clamp((x - 50) / 35, -1, 1));
      }
      if (auto) {
        phase += dt * (Math.PI * 2 / 8);
        set(50 + 35 * Math.sin(phase));
      }
    });
    set(50);
  });

  /* =========================================================
     BENTO: foco que sigue al cursor + inclinación
     ========================================================= */
  safe(() => {
    if (coarse) return;
    $$('.tile').forEach(t => {
      t.addEventListener('pointermove', e => {
        const r = t.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        t.style.setProperty('--mx', (px * r.width).toFixed(0) + 'px');
        t.style.setProperty('--my', (py * r.height).toFixed(0) + 'px');
        t.style.setProperty('--ry', ((px - 0.5) * 5).toFixed(2) + 'deg');
        t.style.setProperty('--rx', ((0.5 - py) * 5).toFixed(2) + 'deg');
      });
      t.addEventListener('pointerleave', () => { t.style.setProperty('--rx', '0deg'); t.style.setProperty('--ry', '0deg'); });
    });
  });

  /* =========================================================
     MISIÓN / VISIÓN: tarjetas apiladas
     ========================================================= */
  safe(() => {
    const a = $('#mvA .mv__in'), b = $('#mvB');
    if (!a || !b) return;
    tasks.push(() => {
      const r = b.getBoundingClientRect();
      const cover = clamp(1 - (r.top - vh() * 0.14) / (vh() * 0.8), 0, 1);
      a.style.setProperty('--sc', (1 - 0.06 * cover).toFixed(4));
      a.style.setProperty('--br', (1 - 0.5 * cover).toFixed(3));
    });
  });

  /* =========================================================
     CONTACTO: título que se llena, formulario, pie
     ========================================================= */
  safe(() => {
    const fill = $('#contactFill');
    const foot = $('#footWord'), footer = $('.foot');
    let cur = 0;
    tasks.push(() => {
      if (fill) {
        const r = fill.getBoundingClientRect();
        const t = clamp((vh() * 0.92 - r.top) / (vh() * 0.55), 0, 1);
        cur = lerp(cur, t, 0.08);
        fill.style.setProperty('--fill', (cur * 100).toFixed(1) + '%');
      }
      if (foot && footer) {
        const r = footer.getBoundingClientRect();
        const f = clamp((vh() - r.top) / Math.max(1, r.height), 0, 1);
        foot.style.setProperty('--wy', ((1 - f) * 70).toFixed(1) + 'px');
      }
    });
  });

  safe(() => {
    const form = $('#contactForm');
    if (!form) return;
    const status = $('#cStatus');
    const name = $('#cName');
    name.addEventListener('input', () => name.classList.remove('is-bad'));
    form.addEventListener('submit', e => {
      e.preventDefault();
      const n = name.value.trim();
      if (!n) { name.classList.add('is-bad'); status.textContent = 'Escribe tu nombre para poder responderte.'; name.focus(); return; }
      if (!hasWA) { status.textContent = 'El envío por WhatsApp estará disponible muy pronto.'; return; }
      const tel = $('#cTel').value.trim();
      const who = $('#cFor').value;
      const svc = $('#cSvc').value;
      const note = $('#cMsg').value.trim();
      let t = 'Hola FESEMEX, soy ' + n + '. Quiero cotizar: ' + svc + ' (para ' + who.toLowerCase() + ').';
      if (note) t += '\nMi proyecto: ' + note;
      if (tel) t += '\nMi teléfono: ' + tel;
      status.textContent = 'Abriendo WhatsApp…';
      openWA(t);
    });
  });

  /* =========================================================
     BOTÓN FLOTANTE DE WHATSAPP
     ========================================================= */
  safe(() => {
    const fl = $('#waFloat'), tip = $('#waTip'), contact = $('#contacto');
    if (!fl) return;
    setTimeout(() => { tip.classList.add('on'); setTimeout(() => tip.classList.remove('on'), 5500); }, 4000);
    tasks.push(() => {
      const r = contact.getBoundingClientRect();
      fl.classList.toggle('is-hidden', r.top < vh() * 0.55 && r.bottom > 0);
    });
  });

  requestAnimationFrame(t => { lastT = t; loop(t); });
})();
