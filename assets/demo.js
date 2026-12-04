(() => {
  const THEMES = {
    aurora: ['#59ffa6', '#33d9ff', '#9973ff'],
    sunset: ['#ffcc4d', '#ff7359', '#f24da6'],
    neon:   ['#ff33d9', '#4d66ff', '#33ffe6'],
    mono:   ['#ffffff', '#d9d9d9', '#a6a6a6'],
  };
  const PCT = 72;
  const NS = 'http://www.w3.org/2000/svg';
  let style = 'halo', theme = 'aurora', timers = [];

  /* ---------- Halo SVG builder: two half-borders from top-centre ---------- */
  function halfPath(w, h, r, inset) {
    const x0 = inset, y0 = inset, x1 = w - inset, y1 = h - inset, mx = w / 2;
    return `M${mx},${y0} H${x1 - r} A${r},${r} 0 0 1 ${x1},${y0 + r} V${y1 - r} A${r},${r} 0 0 1 ${x1 - r},${y1} H${mx}`;
  }

  function buildHalo(svg, w, h, opts) {
    const { r, widths } = opts;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.innerHTML = '';
    const defs = document.createElementNS(NS, 'defs');
    const id = svg.id + '-g';
    defs.innerHTML = `
      <linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${h}">
        <stop offset="0" style="stop-color:var(--c1)"/><stop offset=".55" style="stop-color:var(--c2)"/><stop offset="1" style="stop-color:var(--c3)"/>
      </linearGradient>
      ${widths.map((l, i) => l.blur ? `<filter id="${svg.id}-b${i}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${l.blur}"/></filter>` : '').join('')}`;
    svg.appendChild(defs);
    const d = halfPath(w, h, r, 0);
    const paths = [];
    for (const flip of [false, true]) {
      const g = document.createElementNS(NS, 'g');
      if (flip) g.setAttribute('transform', `translate(${w},0) scale(-1,1)`);
      widths.forEach((l, i) => {
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', d);
        p.setAttribute('fill', 'none');
        p.setAttribute('stroke', l.white ? 'rgba(255,255,255,.85)' : `url(#${id})`);
        p.setAttribute('stroke-width', l.w);
        p.setAttribute('stroke-linecap', 'round');
        p.setAttribute('pathLength', '100');
        p.setAttribute('stroke-dasharray', '100 100');
        p.setAttribute('stroke-dashoffset', '100');
        if (l.blur) p.setAttribute('filter', `url(#${svg.id}-b${i})`);
        if (l.o) p.setAttribute('opacity', l.o);
        g.appendChild(p);
        paths.push(p);
      });
      svg.appendChild(g);
    }
    return paths;
  }

  function fillHalo(paths, frac, ms, ease = 'cubic-bezier(.2,.8,.2,1)') {
    paths.forEach(p => { p.style.transition = 'none'; p.style.strokeDashoffset = '100'; });
    paths[0] && paths[0].getBoundingClientRect(); // flush styles so the transition starts from 100
    paths.forEach(p => {
      p.style.transition = `stroke-dashoffset ${ms}ms ${ease}`;
      p.style.strokeDashoffset = String(100 - frac * 100);
    });
  }
  function clearHalo(paths) { paths.forEach(p => { p.style.transition = 'stroke-dashoffset .4s'; p.style.strokeDashoffset = 100; }); }

  /* ---------- Demo screen ---------- */
  const screen = document.getElementById('screen');
  const demoSvg = document.getElementById('demoHalo');
  let demoPaths = [];
  function sizeDemo() {
    const { width: w, height: h } = screen.getBoundingClientRect();
    const k = Math.max(w / 900, .4);
    demoPaths = buildHalo(demoSvg, w, h, { r: 12, widths: [
      { w: 34 * k, blur: 18 * k, o: .75 }, { w: 12 * k, blur: 5 * k }, { w: 3.5 * k }, { w: 1, white: true }
    ]});
  }

  const pill = document.getElementById('pill');
  const liquid = document.getElementById('liquid');
  const water = document.getElementById('water');
  const liquidPct = document.getElementById('liquidPct');
  const flash = document.getElementById('flash');
  const boltIcon = document.getElementById('boltIcon');
  const boltNum = document.getElementById('boltNum');

  function reset() {
    timers.forEach(clearTimeout); timers = [];
    pill.classList.remove('on'); liquid.classList.remove('on');
    water.style.transition = 'none'; water.style.height = '0%';
    liquidPct.textContent = '0%';
    [flash, boltIcon, boltNum].forEach(el => el.classList.remove('on'));
    demoPaths.forEach(p => { p.style.transition = 'none'; p.style.strokeDashoffset = 100; });
  }
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  function play() {
    reset();
    void screen.offsetWidth;
    chime();
    if (style === 'halo') {
      fillHalo(demoPaths, PCT / 100, 1400);
      later(() => pill.classList.add('on'), 250);
    } else if (style === 'liquid') {
      liquid.classList.add('on');
      later(() => { water.style.transition = ''; water.style.height = PCT + '%'; }, 200);
      const start = performance.now() + 200;
      const tick = (t) => {
        const k = Math.min(Math.max((t - start) / 1500, 0), 1);
        liquidPct.textContent = Math.round(PCT * (1 - Math.pow(1 - k, 3))) + '%';
        if (k < 1 && liquid.classList.contains('on')) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    } else {
      flash.classList.add('on'); boltIcon.classList.add('on'); boltNum.classList.add('on');
      fillHalo(demoPaths, PCT / 100, 600, 'ease-out');
    }
    later(() => { liquid.classList.remove('on'); pill.classList.remove('on'); clearHalo(demoPaths);
                  [flash, boltIcon, boltNum].forEach(el => el.classList.remove('on')); }, 3600);
  }

  /* ---------- Tiny synthesized chime (only after a click) ---------- */
  let audio, userActed = false;
  function chime() {
    if (!userActed) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const now = audio.currentTime;
      const notes = style === 'bolt' ? [392, 784] : style === 'liquid' ? [660, 990] : [880, 1320];
      notes.forEach((f, i) => {
        const o = audio.createOscillator(), g = audio.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, now + i * .09);
        g.gain.linearRampToValueAtTime(.12, now + i * .09 + .015);
        g.gain.exponentialRampToValueAtTime(.0001, now + i * .09 + .7);
        o.connect(g).connect(audio.destination);
        o.start(now + i * .09); o.stop(now + i * .09 + .75);
      });
    } catch (e) {}
  }

  /* ---------- Controls ---------- */
  const seg = document.getElementById('seg');
  function setStyle(s, scroll) {
    style = s;
    seg.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.style === s));
    if (scroll) document.getElementById('demo').scrollIntoView({ behavior: 'smooth', block: 'center' });
    play();
  }
  seg.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { userActed = true; setStyle(b.dataset.style); } });
  document.querySelectorAll('.style-card').forEach(c => c.addEventListener('click', () => { userActed = true; setStyle(c.dataset.style, true); }));
  document.getElementById('replay').addEventListener('click', () => { userActed = true; play(); });

  const sw = document.getElementById('swatches');
  Object.entries(THEMES).forEach(([name, c]) => {
    const b = document.createElement('button');
    b.className = 'swatch' + (name === theme ? ' active' : '');
    b.title = name[0].toUpperCase() + name.slice(1);
    b.setAttribute('aria-label', b.title + ' theme');
    b.style.background = `linear-gradient(135deg, ${c[0]}, ${c[1]}, ${c[2]})`;
    b.onclick = () => {
      userActed = true; theme = name;
      const root = document.documentElement.style;
      root.setProperty('--c1', c[0]); root.setProperty('--c2', c[1]); root.setProperty('--c3', c[2]);
      sw.querySelectorAll('.swatch').forEach(x => x.classList.toggle('active', x === b));
      play();
    };
    sw.appendChild(b);
  });

  /* ---------- Page-wide halo ---------- */
  const pageSvg = document.getElementById('page-halo');
  let pagePaths = [], pageTimer;
  function sizePage() {
    pagePaths = buildHalo(pageSvg, innerWidth, innerHeight, { r: 0, widths: [
      { w: 50, blur: 26, o: .7 }, { w: 16, blur: 7 }, { w: 4 }, { w: 1.2, white: true }
    ]});
  }
  function pageGlow() {
    clearTimeout(pageTimer);
    pageSvg.classList.add('on');
    fillHalo(pagePaths, PCT / 100, 1500);
    pageTimer = setTimeout(() => pageSvg.classList.remove('on'), 3000);
  }
  document.getElementById('plugBtn').addEventListener('click', () => { userActed = true; chime(); pageGlow(); });

  /* ---------- Init ---------- */
  sizeDemo(); sizePage();
  let lastW = screen.getBoundingClientRect().width;
  new ResizeObserver(() => {
    const w = screen.getBoundingClientRect().width;
    if (Math.abs(w - lastW) < 1) return;
    lastW = w; sizeDemo();
  }).observe(screen);
  addEventListener('resize', sizePage);

  setTimeout(pageGlow, 400);

  // Shareable links: ?style=liquid&theme=sunset opens the demo on that style.
  const q = new URLSearchParams(location.search);
  if (THEMES[q.get('theme')]) sw.children[Object.keys(THEMES).indexOf(q.get('theme'))].onclick();
  if (['halo', 'liquid', 'bolt'].includes(q.get('style'))) { userActed = true; setStyle(q.get('style')); }

  // Auto-play the demo when it scrolls into view, then loop through the styles.
  let seen = false, loop;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !seen) {
      seen = true;
      setTimeout(play, 600);
      const order = ['halo', 'liquid', 'bolt'];
      loop = setInterval(() => { if (!userActed) setStyle(order[(order.indexOf(style) + 1) % 3]); else clearInterval(loop); }, 4500);
    }
  }, { threshold: .5 }).observe(screen);
})();
