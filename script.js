(() => {
  const reduceMotion = false;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  /* ---------- 1. ASCII signal wave in the hero (click to send a ripple) ---------- */
  const hero = document.getElementById('hero');
  const canvas = document.getElementById('field');
  const ctx = canvas.getContext('2d');
  const RAMP = ' .:-=+*#%@';
  const CW = 11, CH = 18;
  const trace = css('--trace') || '#ff9d4d';
  const mouse = { x: -9999, y: -9999 };
  const ripples = [];
  const RIPPLE_LIFE = 2200;
  let w = 0, h = 0, cols = 0, rows = 0, heroVisible = true;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = rect.width; h = rect.height;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = `${CH - 4}px "IBM Plex Mono", monospace`;
    ctx.textBaseline = 'top';
    cols = Math.ceil(w / CW); rows = Math.ceil(h / CH);
    drawWave(performance.now());
  }

  function drawWave(t) {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = trace;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * CW, y = r * CH;
        const nx = c / cols, ny = r / rows;
        const horizon = 0.5 + 0.07 * Math.sin(nx * 6 + t * 0.0004) + 0.04 * Math.sin(nx * 14 - t * 0.0007);
        const d = ny - horizon;
        let v = Math.exp(-Math.abs(d) * 16);
        v += d < 0 ? 0.08 * (1 - ny / horizon) : 0.12 + 0.5 * d;
        v += 0.7 * Math.exp(-Math.hypot(x - mouse.x, y - mouse.y) / 90);
        for (let i = 0; i < ripples.length; i++) {
          const rp = ripples[i];
          const age = t - rp.t0;
          const dr = Math.hypot(x - rp.x, y - rp.y) - age * 0.45;
          v += 0.9 * Math.exp(-(dr * dr) / (2 * 40 * 40)) * (1 - age / RIPPLE_LIFE);
        }
        v = Math.min(v, 0.999);
        const ch = RAMP[Math.floor(v * RAMP.length)];
        if (ch !== ' ') {
          ctx.globalAlpha = 0.15 + 0.85 * v;
          ctx.fillText(ch, x, y);
        }
      }
    }
    ctx.globalAlpha = 1;
    while (ripples.length && t - ripples[0].t0 > RIPPLE_LIFE) ripples.shift();
  }

  let lastWave = 0;
  function waveLoop(t) {
    if (heroVisible && t - lastWave > 33) { drawWave(t); lastWave = t; }
    requestAnimationFrame(waveLoop);
  }

  const relPoint = (e) => {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };
  hero.addEventListener('pointermove', (e) => Object.assign(mouse, relPoint(e)));
  hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
  hero.addEventListener('pointerdown', (e) => {
    if (reduceMotion) return;
    ripples.push({ ...relPoint(e), t0: performance.now() });
  });
  window.addEventListener('resize', resize);
  new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; }).observe(hero);

  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    resize();
    if (!reduceMotion) requestAnimationFrame(waveLoop);
  });

  /* ---------- 2. Name decodes from noise (hover the name to replay) ---------- */
  const GLYPHS = '01<>/{}#%&=+*';
  function scramble(el, delay = 0) {
    if (el._busy) return;
    el._busy = true;
    const final = el.dataset.text || (el.dataset.text = el.textContent);
    const dur = 900, start = performance.now() + delay;
    const step = (now) => {
      const p = (now - start) / dur;
      if (p < 0) return requestAnimationFrame(step);
      if (p >= 1) { el.textContent = final; el._busy = false; return; }
      let out = '';
      for (let i = 0; i < final.length; i++) {
        out += p >= 0.25 + 0.75 * (i / final.length) ? final[i] : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- 3. Role line types itself ---------- */
  function typeRole() {
    const role = document.querySelector('.role');
    const full = role.textContent.trim();
    role.textContent = '';
    const ghost = document.createElement('span');
    ghost.className = 'ghost'; ghost.textContent = full;       // reserves space, read by screen readers
    const typed = document.createElement('span');
    typed.className = 'typed'; typed.setAttribute('aria-hidden', 'true');
    const text = document.createTextNode('');
    const caret = document.createElement('span');
    caret.className = 'caret';
    typed.append(text, caret);
    role.append(ghost, typed);
    let i = 0;
    const next = () => {
      text.data = full.slice(0, ++i);
      if (i < full.length) setTimeout(next, 16 + Math.random() * 22);
    };
    setTimeout(next, 1100);
  }

  if (!reduceMotion) {
    const lines = document.querySelectorAll('.line');
    lines.forEach((el, i) => {
      scramble(el, 150 + i * 200);
      el.closest('.mask').addEventListener('pointerenter', () => scramble(el));
    });
    typeRole();
  }

  /* ---------- 4. Tools ticker: duplicate the track so it loops seamlessly ---------- */
  const track = document.querySelector('.track');
  if (track) track.innerHTML += track.innerHTML;

  /* ---------- 5. Reveal on scroll ---------- */
  const reveal = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); }
    });
  }, { threshold: 0.2 });
  document.querySelectorAll('h2, .rows li, .skills > div').forEach((el) => reveal.observe(el));

  /* ---------- 6. Project visuals ---------- */
  const seeded = (a) => () => {                       // small deterministic random generator
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // Stock Market Prediction: price line draws, then the predicted tail follows in amber
  function stockVisual(el) {
    const W = 400, H = 225, N = 40, SPLIT = 27;
    const rnd = seeded(11);
    const pts = [];
    let y = 150;
    for (let i = 0; i < N; i++) {
      y = Math.min(190, Math.max(40, y + (rnd() - 0.5) * 26 - 2.2));
      pts.push([20 + i * (360 / (N - 1)), y]);
    }
    const smooth = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 3)][1], b = pts[Math.min(N - 1, i + 3)][1];
      return [p[0], (p[1] + a + b) / 3 - 4];
    });
    const toPath = (arr) => arr.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
    el.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">
        <defs><clipPath id="stock-clip"><rect x="0" y="0" width="0" height="${H}"/></clipPath></defs>
        ${[45, 90, 135, 180].map((gy) => `<line class="s-grid" x1="0" x2="${W}" y1="${gy}" y2="${gy}"/>`).join('')}
        <g clip-path="url(#stock-clip)">
          <path class="s-actual" d="${toPath(pts.slice(0, SPLIT + 1))}"/>
          <path class="s-pred" d="${toPath(smooth.slice(SPLIT))}"/>
        </g>
        <line x1="20" x2="40" y1="209" y2="209" stroke="${trace}" stroke-width="2.5"/>
        <text class="vtxt" x="46" y="212">actual</text>
        <line x1="110" x2="130" y1="209" y2="209" stroke="${css('--amber')}" stroke-width="2.5" stroke-dasharray="2 5"/>
        <text class="vtxt" x="136" y="212">predicted</text>
      </svg>`;
    const rect = el.querySelector('clipPath rect');
    const group = el.querySelector('g');
    return {
      update(t) {
        const c = t % 7000;
        const p = Math.min(1, c / 3200);
        rect.setAttribute('width', (1 - Math.pow(1 - p, 3)) * W);
        group.style.opacity = c > 6200 ? 1 - (c - 6200) / 800 : 1;
      },
      still() { rect.setAttribute('width', W); },
    };
  }

  // Smart Multi-Sensor Monitor: a mock OLED cycling through sensor readings and alerts
  function oledVisual(el) {
    el.innerHTML = `
      <div class="oled">
        <div class="oled-head"><span>STM32 Blue Pill</span><span class="buzz">buzzer off</span></div>
        <div class="oled-row"><span>FLAME</span><b></b></div>
        <div class="oled-row"><span>LDR</span><b></b></div>
        <div class="oled-row"><span>TOUCH</span><b></b></div>
        <div class="oled-row"><span>TILT</span><b></b></div>
      </div>`;
    const box = el.querySelector('.oled');
    const buzz = el.querySelector('.buzz');
    const vals = el.querySelectorAll('.oled-row b');
    // each frame: [flame, touch, tilt] where 1 means triggered
    const frames = [[0,0,0],[0,0,0],[0,0,0],[1,0,0],[1,0,0],[0,0,0],[0,0,0],[0,0,1],[0,1,0],[0,0,0]];
    let last = -1;
    const render = (step, t) => {
      const [flame, touch, tilt] = frames[step];
      const set = (i, text, hot) => { vals[i].textContent = text; vals[i].classList.toggle('hot', !!hot); };
      set(0, flame ? 'ALERT' : 'OK', flame);
      set(1, String(Math.round(560 + 180 * Math.sin(t / 900))), false);
      set(2, touch ? 'PRESSED' : '--', touch);
      set(3, tilt ? 'TILTED' : 'OK', tilt);
      const alert = flame || touch || tilt;
      box.classList.toggle('alert', !!alert);
      buzz.textContent = alert ? 'buzzer on' : 'buzzer off';
    };
    return {
      update(t) {
        const step = Math.floor(t / 750) % frames.length;
        if (step !== last) { last = step; render(step, t); }
      },
      still() { render(0, 0); },
    };
  }

  // BCD to 7-segment: DIP switches count in binary, the decoder lights the digit
  function bcdVisual(el) {
    const hz = (a, b, c) => `${a},${c} ${a + 6},${c - 6} ${b - 6},${c - 6} ${b},${c} ${b - 6},${c + 6} ${a + 6},${c + 6}`;
    const vt = (c, a, b) => `${c},${a} ${c + 6},${a + 6} ${c + 6},${b - 6} ${c},${b} ${c - 6},${b - 6} ${c - 6},${a + 6}`;
    const SEG = { a: hz(10, 70, 6), b: vt(74, 10, 71), c: vt(74, 79, 140), d: hz(10, 70, 144), e: vt(6, 79, 140), f: vt(6, 10, 71), g: hz(10, 70, 75) };
    const DIGITS = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg'];
    const weights = [8, 4, 2, 1];
    el.innerHTML = `
      <svg viewBox="0 0 400 225" preserveAspectRatio="xMidYMid meet">
        ${weights.map((wt, i) => `
          <rect class="sw-track" x="${24 + i * 30}" y="40" width="22" height="84" rx="3"/>
          <rect class="sw-knob" x="${26 + i * 30}" y="87" width="18" height="34" rx="2"/>
          <text class="vtxt" x="${35 + i * 30}" y="146" text-anchor="middle">${wt}</text>`).join('')}
        <path class="wire" d="M142 82 H160"/>
        <rect class="chip" x="160" y="50" width="64" height="64" rx="3"/>
        <text class="vtxt" x="192" y="86" text-anchor="middle">74LS47</text>
        <path class="wire" d="M224 82 H258"/>
        <g transform="translate(262,36)">
          ${Object.entries(SEG).map(([k, pts]) => `<polygon class="seg" data-s="${k}" points="${pts}"/>`).join('')}
        </g>
      </svg>`;
    const knobs = el.querySelectorAll('.sw-knob');
    const segs = el.querySelectorAll('.seg');
    let last = -1;
    const show = (n) => {
      weights.forEach((wt, i) => knobs[i].setAttribute('y', n & wt ? 43 : 87));
      segs.forEach((s) => s.classList.toggle('on', DIGITS[n].includes(s.dataset.s)));
    };
    return {
      update(t) {
        const n = Math.floor(t / 900) % 10;
        if (n !== last) { last = n; show(n); }
      },
      still() { show(8); },
    };
  }

  const VISUALS = { stock: stockVisual, oled: oledVisual, bcd: bcdVisual };
  const live = new Set();
  const visibility = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? live.add(e.target._v) : live.delete(e.target._v)));
  }, { threshold: 0.1 });

  document.querySelectorAll('[data-visual]').forEach((el) => {
    el._v = VISUALS[el.dataset.visual](el);
    reduceMotion ? el._v.still() : visibility.observe(el);
  });
  if (!reduceMotion) {
    const visualLoop = (t) => { live.forEach((v) => v.update(t)); requestAnimationFrame(visualLoop); };
    requestAnimationFrame(visualLoop);
  }

  /* ---------- 7. Scroll progress bar ---------- */
  const bar = document.querySelector('.progress');
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- 8. Cursor ring and magnetic contact links (mouse only) ---------- */
  if (finePointer && !reduceMotion) {
    const ring = document.createElement('div');
    ring.className = 'cursor';
    document.body.append(ring);
    let tx = 0, ty = 0, x = 0, y = 0, hot = false, shown = false;
    addEventListener('pointermove', (e) => {
      tx = e.clientX; ty = e.clientY;
      if (!shown) { shown = true; x = tx; y = ty; ring.style.opacity = 1; }
    });
    document.addEventListener('pointerover', (e) => { hot = !!e.target.closest('a'); });
    const follow = () => {
      x += (tx - x) * 0.18; y += (ty - y) * 0.18;
      ring.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${hot ? 1.9 : 1})`;
      requestAnimationFrame(follow);
    };
    follow();

    document.querySelectorAll('.contact a').forEach((a) => {
      a.addEventListener('pointermove', (e) => {
        const r = a.getBoundingClientRect();
        a.style.transform = `translate(${(e.clientX - (r.left + r.width / 2)) * 0.15}px, ${(e.clientY - (r.top + r.height / 2)) * 0.3}px)`;
      });
      a.addEventListener('pointerleave', () => { a.style.transform = ''; });
    });
  }

  /* ---------- 9. 3D tilt + light on project screens ---------- */
  if (finePointer) {
    document.querySelectorAll('.proj').forEach((p) => {
      const v = p.querySelector('.proj-visual');
      p.addEventListener('pointermove', (e) => {
        const r = v.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        v.style.setProperty('--ry', ((x - .5) * 10).toFixed(2) + 'deg');
        v.style.setProperty('--rx', ((.5 - y) * 8).toFixed(2) + 'deg');
        v.style.setProperty('--mx', (x * 100) + '%'); v.style.setProperty('--my', (y * 100) + '%');
      });
      p.addEventListener('pointerleave', () => { ['--rx', '--ry'].forEach((k) => v.style.removeProperty(k)); });
    });
  }

  /* ---------- 10. Live public GitHub repositories ---------- */
  const repoGrid = document.getElementById('githubRepos');
  const repoStatus = document.getElementById('repoStatus');

  const fallbackRepos = [
    {
      name: 'maharashtra-village-blender',
      html_url: 'https://github.com/RuteshKalne/maharashtra-village-blender',
      description: 'Realistic 3D Maharashtrian village environment created using Blender 5.3.',
      language: 'Blender',
      stargazers_count: 0,
      updated_at: '2026-12-10T16:42:21Z'
    },
    {
      name: 'my-first-blender-project',
      html_url: 'https://github.com/RuteshKalne/my-first-blender-project',
      description: 'My first Blender donut render with raspberry icing, colourful sprinkles, and soft studio lighting.',
      language: 'Blender',
      stargazers_count: 0,
      updated_at: '2026-11-27T19:18:10Z'
    },
    {
      name: 'bayora-shield.',
      html_url: 'https://github.com/RuteshKalne/bayora-shield.',
      description: 'Public GitHub repository. Open the repository to explore its source files and documentation.',
      language: 'Python',
      stargazers_count: 0,
      updated_at: '2026-10-28T20:00:13Z'
    },
    {
      name: 'cpp-chatbot',
      html_url: 'https://github.com/RuteshKalne/cpp-chatbot',
      description: 'Public C++ project repository. Open the repository to explore its source files and documentation.',
      language: 'Not specified',
      stargazers_count: 0,
      updated_at: '2026-07-18T10:57:55Z'
    },
    {
      name: 'pcb_det',
      html_url: 'https://github.com/RuteshKalne/pcb_det',
      description: 'Public PCB-related repository. Open the repository to explore its source files and documentation.',
      language: 'Not specified',
      stargazers_count: 0,
      updated_at: '2026-07-18T10:38:37Z'
    },
    {
      name: 'pcb_detection',
      html_url: 'https://github.com/RuteshKalne/pcb_detection',
      description: 'Public PCB-related repository. Open the repository to explore its source files and documentation.',
      language: 'Not specified',
      stargazers_count: 0,
      updated_at: '2026-07-18T10:38:09Z'
    }
  ];

  function renderRepositories(repositories, isFallback = false) {
    if (!repoGrid) return;
    const publicRepos = repositories
      .filter((repo) => !repo.private && !repo.fork)
      .sort((a, b) => new Date(b.updated_at || 0) - new Date(a.updated_at || 0));

    repoGrid.replaceChildren();

    publicRepos.forEach((repo, index) => {
      const card = document.createElement('a');
      card.className = 'repo-card';
      card.href = repo.html_url;
      card.target = '_blank';
      card.rel = 'noopener noreferrer';

      const indexLabel = document.createElement('span');
      indexLabel.className = 'repo-index';
      indexLabel.textContent = `${String(index + 1).padStart(2, '0')} / PUBLIC REPO`;

      const name = document.createElement('strong');
      name.className = 'repo-name';
      name.textContent = repo.name || 'Untitled repository';

      const description = document.createElement('span');
      description.className = 'repo-description';
      description.textContent = repo.description ||
        'No description added yet. Open the repository to explore the project files.';

      const meta = document.createElement('span');
      meta.className = 'repo-meta';

      const language = document.createElement('span');
      language.textContent = repo.language || 'Language not specified';

      const stars = document.createElement('span');
      stars.textContent = `★ ${repo.stargazers_count || 0}`;

      const open = document.createElement('span');
      open.className = 'repo-open';
      open.textContent = 'OPEN REPOSITORY ↗';

      meta.append(language, stars, open);
      card.append(indexLabel, name, description, meta);
      repoGrid.append(card);
    });

    if (repoStatus) {
      repoStatus.textContent = `${publicRepos.length} PUBLIC REPOSITORIES${isFallback ? ' · OFFLINE FALLBACK DATA' : ' · LIVE FROM GITHUB'}`;
    }
  }

  if (repoGrid) {
    fetch('https://api.github.com/users/RuteshKalne/repos?per_page=100&sort=updated&type=owner', {
      headers: { 'Accept': 'application/vnd.github+json' }
    })
      .then((response) => {
        if (!response.ok) throw new Error(`GitHub API returned ${response.status}`);
        return response.json();
      })
      .then((repositories) => {
        if (!Array.isArray(repositories)) throw new Error('Unexpected GitHub response');
        renderRepositories(repositories);
      })
      .catch(() => renderRepositories(fallbackRepos, true));
  }

})();