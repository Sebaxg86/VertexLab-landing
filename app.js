(() => {
  const cfg = window.VERTEX_SITE || {};
  const PLAY_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 4 12 8-12 8Z"/></svg>';
  const PAUSE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6ZM14 4h4v16h-4Z"/></svg>';
  const TIRE_SVG = '<svg viewBox="0 0 36 64" aria-hidden="true"><rect x="3" y="2" width="30" height="60" rx="9" class="tire-body"/><path d="M8 7v50M28 7v50" class="tire-shoulder"/><path d="M14 4v56M22 4v56" class="tire-groove"/><path d="m4 12 9-5m-9 17 9-5m-9 17 9-5m-9 17 9-5m10-36 9 5m-9 7 9 5m-9 7 9 5m-9 7 9 5" class="tire-tread"/><path d="M16 12h4M16 22h4M16 32h4M16 42h4M16 52h4" class="tire-sipes"/></svg>';

  // Hydrate all links & dynamic values from config.js
  function bindConfig() {
    const map = {
      app: cfg.appUrl || 'https://app.vertexlab.racing',
      download: cfg.downloadUrl || 'https://github.com/Sebaxg86/VertexLab/releases/latest',
      releases: cfg.releasesUrl || 'https://github.com/Sebaxg86/VertexLab/releases',
      github: cfg.githubUrl || 'https://github.com/Sebaxg86/VertexLab',
      support: 'mailto:' + (cfg.supportEmail || 'support@vertexlab.racing')
    };

    document.querySelectorAll('[data-link]').forEach(el => {
      const key = el.dataset.link;
      if (key === 'coffee') {
        if (cfg.buyMeACoffeeUrl) {
          el.href = cfg.buyMeACoffeeUrl;
          el.target = '_blank';
          el.rel = 'noopener noreferrer';
        } else {
          el.href = '#apoyar';
          el.addEventListener('click', e => {
            e.preventDefault();
            const note = document.getElementById('coffee-pending-note');
            if (note) {
              note.hidden = false;
              note.textContent = 'Pronto habilitaremos el enlace oficial de Buy Me a Coffee. ¡Gracias por el interés en apoyar VertexLab!';
            }
          });
        }
        return;
      }
      if (map[key]) el.href = map[key];
    });

    document.querySelectorAll('[data-text="support-email"]').forEach(el => {
      el.textContent = cfg.supportEmail || 'support@vertexlab.racing';
    });
    document.querySelectorAll('[data-text="desktop-version"]').forEach(el => {
      el.textContent = 'v' + (cfg.desktopVersion || '0.2.13');
    });
    document.querySelectorAll('[data-text="year"]').forEach(el => {
      el.textContent = String(new Date().getFullYear());
    });
  }

  // Mobile nav toggle
  function initMobileNav() {
    const btn = document.getElementById('nav-menu-btn');
    const menu = document.getElementById('mobile-nav');
    if (!btn || !menu) return;
    btn.addEventListener('click', () => {
      const open = !menu.classList.contains('is-open');
      menu.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
    menu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        menu.classList.remove('is-open');
        btn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Always start on the full-screen Hero when opening without a #hash or reloading
  function initTopOnReload() {
    const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    const isReload = nav ? nav.type === 'reload' : (performance.navigation && performance.navigation.type === 1);
    if (!isReload && location.hash) return;

    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    if (isReload && location.hash) {
      history.replaceState(null, '', location.pathname + location.search);
    }

    const snapTop = () => {
      try {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      } catch {
        window.scrollTo(0, 0);
      }
    };

    snapTop();
    window.addEventListener('pageshow', snapTop, { once: true });
    requestAnimationFrame(snapTop);
  }

  // One-scroll triggered cinematic reveal with full input lock during transition
  function initHeroScroll() {
    const hero = document.getElementById('inicio');
    const cue = document.getElementById('hero-scroll-cue');
    const dual = document.querySelector('.dual-stage');
    if (!hero) return;

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const desktopMq = matchMedia('(min-width: 1081px)');

    let stage = 'hero';
    let currentP = 0;
    let isAnimating = false;
    let unlockAt = 0;
    let animRaf = 0;
    let mobileRaf = 0;
    let lastNonZeroScrollAt = 0;
    let touchStartY = 0;

    function easeOutQuart(t) {
      return 1 - Math.pow(1 - t, 4);
    }

    function applyP(p) {
      currentP = p;
      hero.style.setProperty('--p', p.toFixed(4));
      hero.classList.toggle('is-revealed', p > 0.72);
    }

    function snapState(nextStage) {
      if (animRaf) {
        cancelAnimationFrame(animRaf);
        animRaf = 0;
      }
      stage = nextStage;
      isAnimating = false;
      unlockAt = 0;
      applyP(nextStage === 'panels' ? 1 : 0);
    }

    function animateTo(nextStage) {
      if (isAnimating || stage === nextStage) return;
      stage = nextStage;
      isAnimating = true;

      const from = currentP;
      const to = nextStage === 'panels' ? 1 : 0;
      const duration = nextStage === 'panels' ? 860 : 760;
      const startTime = performance.now();
      unlockAt = startTime + duration + 160;

      if (window.scrollY > 0) {
        try {
          window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        } catch {
          window.scrollTo(0, 0);
        }
      }

      function tick(now) {
        const elapsed = now - startTime;
        const t = Math.max(0, Math.min(1, elapsed / duration));
        const val = from + (to - from) * easeOutQuart(t);
        applyP(val);

        if (t < 1) {
          animRaf = requestAnimationFrame(tick);
        } else {
          animRaf = 0;
          applyP(to);
          const remaining = Math.max(0, unlockAt - performance.now());
          if (remaining > 0) {
            setTimeout(() => { isAnimating = false; }, remaining);
          } else {
            isAnimating = false;
          }
        }
      }

      animRaf = requestAnimationFrame(tick);
    }

    function isLocked() {
      return isAnimating || performance.now() < unlockAt;
    }

    function updateMobile() {
      mobileRaf = 0;
      if (reduced.matches) {
        snapState('panels');
        return;
      }
      if (desktopMq.matches) {
        if (window.scrollY > 8) {
          lastNonZeroScrollAt = performance.now();
          if (stage === 'hero' && !isAnimating) snapState('panels');
        }
        return;
      }
      if (dual) {
        const dRect = dual.getBoundingClientRect();
        const vh = window.innerHeight || 800;
        const raw = Math.max(0, Math.min(1, (vh - dRect.top) / (vh * 0.42)));
        hero.style.setProperty('--mp', (1 - Math.pow(1 - raw, 3)).toFixed(4));
        hero.classList.add('is-revealed');
      }
    }

    window.addEventListener('wheel', e => {
      if (reduced.matches || !desktopMq.matches) return;

      if (isLocked()) {
        e.preventDefault();
        return;
      }

      const dy = e.deltaY;
      if (Math.abs(dy) < 2) return;

      if (stage === 'hero' && window.scrollY <= 12) {
        e.preventDefault();
        if (dy > 0) animateTo('panels');
        return;
      }

      if (stage === 'panels' && window.scrollY <= 2 && dy < 0) {
        if (performance.now() - lastNonZeroScrollAt > 360) {
          e.preventDefault();
          animateTo('hero');
        }
      }
    }, { passive: false });

    window.addEventListener('touchstart', e => {
      if (e.touches.length === 1) touchStartY = e.touches[0].clientY;
    }, { passive: true });

    window.addEventListener('touchmove', e => {
      if (reduced.matches || !desktopMq.matches || e.touches.length !== 1) return;
      if (isLocked()) {
        e.preventDefault();
        return;
      }
      if (e.target && e.target.closest && e.target.closest('.cmp-map-panel, .cmp-metric-card, .mini-transport')) return;
      const dy = touchStartY - e.touches[0].clientY;
      if (stage === 'hero' && window.scrollY <= 12 && dy > 14) {
        e.preventDefault();
        animateTo('panels');
      } else if (stage === 'panels' && window.scrollY <= 2 && dy < -18 && performance.now() - lastNonZeroScrollAt > 360) {
        e.preventDefault();
        animateTo('hero');
      }
    }, { passive: false });

    window.addEventListener('keydown', e => {
      if (reduced.matches || !desktopMq.matches) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const downKeys = ['ArrowDown', 'PageDown', ' '];
      const upKeys = ['ArrowUp', 'PageUp'];
      const isDown = downKeys.includes(e.key) && !(e.key === ' ' && e.shiftKey);
      const isUp = upKeys.includes(e.key) || (e.key === ' ' && e.shiftKey);
      if (!isDown && !isUp) return;

      if (isLocked()) {
        e.preventDefault();
        return;
      }

      if (stage === 'hero' && window.scrollY <= 12 && isDown) {
        e.preventDefault();
        animateTo('panels');
      } else if (stage === 'panels' && window.scrollY <= 2 && isUp && performance.now() - lastNonZeroScrollAt > 360) {
        e.preventDefault();
        animateTo('hero');
      }
    });

    document.querySelectorAll('a[href^="#"]').forEach(link => {
      link.addEventListener('click', () => {
        const href = link.getAttribute('href');
        if (!href || href === '#') return;
        if (desktopMq.matches && !reduced.matches && href !== '#inicio') {
          snapState('panels');
        }
      });
    });

    function scheduleMobile() {
      if (!mobileRaf) mobileRaf = requestAnimationFrame(updateMobile);
    }

    window.addEventListener('scroll', scheduleMobile, { passive: true });
    window.addEventListener('resize', scheduleMobile, { passive: true });
    desktopMq.addEventListener('change', () => {
      if (!desktopMq.matches) {
        isAnimating = false;
        unlockAt = 0;
        scheduleMobile();
      } else if (window.scrollY > 8) {
        snapState('panels');
      } else {
        snapState('hero');
      }
    });
    reduced.addEventListener('change', () => {
      if (reduced.matches) snapState('panels');
    });

    if (reduced.matches || (desktopMq.matches && window.scrollY > 8)) {
      snapState('panels');
    } else if (desktopMq.matches) {
      snapState('hero');
    } else {
      updateMobile();
    }

    if (cue) {
      cue.addEventListener('click', () => {
        if (desktopMq.matches && !reduced.matches) {
          animateTo('panels');
        } else if (dual) {
          dual.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' });
        }
      });
    }
  }

  // Scroll reveal for below-the-fold sections
  function initReveal() {
    const nodes = document.querySelectorAll('.reveal');
    if (!nodes.length) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      nodes.forEach(n => n.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      }
    }, { threshold: 0.12 });
    nodes.forEach(n => io.observe(n));
  }

  // Exact VertexLab RaceInstruments helpers (faithful to public/instruments.js)
  const LiveMath = {
    revLights(ratio, gear, speed, wasShifting) {
      const shift = ratio >= (wasShifting ? 0.86 : 0.88) && gear > 0 && speed > 15;
      const levels = Array.from({ length: 16 }, (_, i) => {
        if (shift) return 1;
        const pair = Math.min(i, 15 - i);
        const progress = pair >= 6 ? 6 + (ratio - 0.79) / 0.045 : (ratio / 0.8) * 8;
        return Math.max(0, Math.min(1, progress - pair));
      });
      return { shift, levels };
    },
    revSweep(prev, gear, ratio, now, animate) {
      let started = prev ? prev.started : null;
      if (!animate) started = null;
      else if (prev && prev.gear !== null && prev.gear !== gear) started = now;
      const elapsed = started === null ? 220 : Math.max(0, now - started);
      const active = animate && elapsed < 220;
      const progress = active ? 1 - Math.pow(1 - elapsed / 220, 3) : 1;
      return { gear, started: active ? started : null, active, ratio: ratio * progress };
    },
    gearDisplay(prev, gear, now) {
      if (!prev || gear !== 11 || prev.gear === null || prev.gear === 11) {
        return { gear, pendingSince: null };
      }
      const pendingSince = prev.pendingSince ?? now;
      return now - pendingSince < 120
        ? { gear: prev.gear, pendingSince }
        : { gear, pendingSince: null };
    }
  };

  function formatLapClock(seconds) {
    const ms = Math.max(0, Math.round(seconds * 1000));
    const m = Math.floor(ms / 60000);
    const s = String(Math.floor(ms / 1000) % 60).padStart(2, '0');
    const frac = String(ms % 1000).padStart(3, '0');
    return `${m}:${s}.${frac}`;
  }

  // =========================================================================
  // LEFT PANEL: AUTHENTIC VERTEXLAB LIVE SHOWCASE (from 2022 Toyota GR86.vrtx)
  // =========================================================================
  function initLiveShowcase(data) {
    const ledsWrap = document.getElementById('demo-leds');
    const tiresWrap = document.getElementById('demo-tires');
    const rows = data?.live;
    if (!ledsWrap || !tiresWrap || !rows?.length) return;

    const $ = id => document.getElementById(id);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');

    // Build 16 shift LEDs (edges -> center: mint, amber, crimson)
    ledsWrap.replaceChildren();
    const ledEls = [];
    for (let i = 0; i < 16; i++) {
      const el = document.createElement('i');
      const pair = Math.min(i, 15 - i);
      el.style.setProperty('--led-color', pair < 4 ? '#59e2ba' : pair < 6 ? '#ffc66e' : '#f77d94');
      ledsWrap.append(el);
      ledEls.push(el);
    }

    // Build 4 authentic racing tire tiles
    const shorts = ['DI', 'DD', 'TI', 'TD'];
    const titles = ['Del. izq.', 'Del. der.', 'Tras. izq.', 'Tras. der.'];
    tiresWrap.replaceChildren();
    const tireEls = shorts.map((short, idx) => {
      const tile = document.createElement('div');
      tile.className = 'demo-tire';
      tile.title = titles[idx];
      tile.innerHTML = `${TIRE_SVG}<span class="t-pos">${short}</span><output class="t-temp">—</output><small class="t-slip">Slip 0.00</small><div class="t-bar"><i></i><em></em></div>`;
      tiresWrap.append(tile);
      return {
        tile,
        temp: tile.querySelector('.t-temp'),
        slip: tile.querySelector('.t-slip'),
        bar: tile.querySelector('.t-bar i')
      };
    });

    const duration = Math.max(1, data.meta?.liveDuration || rows[rows.length - 1][0]);
    const start = performance.now();
    let lastFrame = 0;
    let shiftMemory = { gear: null, active: false };
    let revSweepState = null;
    let gearDisplayState = null;

    function renderLive(now) {
      requestAnimationFrame(renderLive);
      if (document.hidden || now - lastFrame < 32) return;
      lastFrame = now;

      const elapsed = ((now - start) / 1000) % duration;
      let lo = 0, hi = rows.length - 1;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (rows[mid][0] <= elapsed) lo = mid; else hi = mid - 1;
      }
      // Row tuple: [t, speed, rpm, maxRpm, gear, throttle, brake, steer, ax, az, t0..t3, s0..s3]
      const r = rows[lo];
      const speed = r[1], rpm = r[2], maxRpm = r[3] || 9000, rawGear = r[4];
      const throttle = r[5], brake = r[6], steerRaw = r[7];
      const latG = r[8] / 9.80665, lonG = r[9] / 9.80665;
      const totG = Math.hypot(latG, lonG);

      // Authentic gear hold + rev sweep + shift alert strobe
      gearDisplayState = LiveMath.gearDisplay(gearDisplayState, rawGear, now);
      const gear = gearDisplayState.gear;
      const ratio = Math.max(0, Math.min(1, rpm / maxRpm));
      const keepShift = shiftMemory.gear === gear && shiftMemory.active;
      revSweepState = LiveMath.revSweep(revSweepState, gear, ratio, now, !reduced.matches);
      ledsWrap.classList.toggle('is-sweeping', revSweepState.active);
      const lights = LiveMath.revLights(revSweepState.ratio, gear, speed, keepShift && !revSweepState.active);
      shiftMemory = { gear, active: lights.shift };
      ledsWrap.classList.toggle('shift-alert', lights.shift);
      for (let i = 0; i < 16; i++) {
        const lvl = lights.levels[i];
        ledEls[i].classList.toggle('lit', lvl > 0);
        ledEls[i].style.setProperty('--led-strength', lvl.toFixed(2));
      }

      const gearEl = $('demo-gear');
      gearEl.textContent = gear === 0 ? 'R' : gear === 11 ? 'N' : String(gear);
      gearEl.dataset.highRpm = ratio > 0.95 ? 'true' : 'false';
      $('demo-rpm').textContent = Math.round(rpm).toLocaleString('es-MX');
      $('demo-speed').textContent = String(Math.round(speed));
      $('demo-rpm-fill').style.transform = `scaleX(${ratio.toFixed(3)})`;

      // G-Force (exact app scaling: Math.max(2, total) * 55px radius)
      $('demo-g-total').textContent = totG.toFixed(2) + ' G';
      $('demo-g-lat').textContent = latG.toFixed(2) + ' G';
      $('demo-g-lon').textContent = lonG.toFixed(2) + ' G';
      const gScale = Math.max(2, totG);
      $('demo-g-dot').style.transform = `translate(${(latG / gScale * 55).toFixed(1)}px, ${(-lonG / gScale * 55).toFixed(1)}px)`;

      // Steering + Pedals (exact app format)
      const steer = Math.max(-1, Math.min(1, steerRaw / 127));
      $('demo-steer-wheel').style.transform = `rotate(${(steer * 135).toFixed(1)}deg)`;
      $('demo-steer-val').textContent = Math.abs(steer) < 0.01
        ? 'Centrado · 0%'
        : `${steer < 0 ? 'Izq.' : 'Der.'} · ${Math.round(Math.abs(steer) * 100)}%`;
      $('demo-throttle-bar').style.transform = `scaleX(${Math.max(0, Math.min(1, throttle / 100)).toFixed(3)})`;
      $('demo-throttle-val').textContent = Math.round(throttle) + '%';
      $('demo-brake-bar').style.transform = `scaleX(${Math.max(0, Math.min(1, brake / 100)).toFixed(3)})`;
      $('demo-brake-val').textContent = Math.round(brake) + '%';

      // Tires (exact app temperature hue + slip threshold alert > 1)
      for (let i = 0; i < 4; i++) {
        const temp = r[10 + i];
        const slip = r[14 + i];
        const hue = Math.max(0, Math.min(210, 210 - (temp - 40) / 100 * 210));
        const tObj = tireEls[i];
        tObj.tile.style.setProperty('--tire-color', `hsl(${hue.toFixed(0)} 75% 65%)`);
        tObj.tile.dataset.slipping = slip > 1 ? 'true' : 'false';
        tObj.temp.textContent = Math.round(temp) + '°C';
        tObj.slip.textContent = `Slip ${slip.toFixed(2)}${slip > 1 ? ' · exceso' : ''}`;
        tObj.bar.style.transform = `scaleX(${Math.min(1, slip / 2).toFixed(3)})`;
      }
    }

    requestAnimationFrame(renderLive);
  }

  // =========================================================================
  // RIGHT PANEL: INTERACTIVE ANALYSIS LITE (Vuelta 5 vs Vuelta 6 · 1:02–1:09)
  // =========================================================================
  function initAnalysisLite(data) {
    const laps = data?.compare?.laps;
    const mapCanvas = document.getElementById('cmp-map');
    const throttleCanvas = document.getElementById('cmp-chart-throttle');
    const brakeCanvas = document.getElementById('cmp-chart-brake');
    if (!laps?.length || !mapCanvas || !throttleCanvas || !brakeCanvas) return;

    const $ = id => document.getElementById(id);
    const winStart = data.meta?.windowStart ?? 62.0;
    const winEnd = data.meta?.windowEnd ?? 69.0;
    const winDur = Math.max(0.5, winEnd - winStart);

    const playBtn = $('cmp-play');
    const timeSlider = $('cmp-time');
    const clockEl = $('cmp-clock');
    const rateSelect = $('cmp-rate');
    const videoSplit = $('cmp-video-split');
    const hoverEl = $('cmp-hover');
    const mapSpeedEl = $('cmp-map-speed');
    const mapZoomEl = $('cmp-map-zoom');

    const vidMap = new Map([
      [4, $('cmp-vid-4')],
      [5, $('cmp-vid-5')]
    ]);
    const paneMap = new Map([
      [4, $('cmp-vpane-4')],
      [5, $('cmp-vpane-5')]
    ]);

    const selected = new Set([4, 5]);
    let playing = true;
    let rate = 1;
    let elapsed = winStart;
    let scrubbing = false;
    let lastTick = performance.now();
    let lastSeekSync = 0;

    // Interactive map camera & hover state
    let mapZoom = 1;
    let mapPan = [0, 0];
    let mapDrag = null;
    let hoverState = null; // { kind: 'chart'|'map', key?, elapsed, lapId? }
    let prioLap = null;

    // Precompute track bounding box across both laps + context lead-in/out
    let xmin = Infinity, xmax = -Infinity, zmin = Infinity, zmax = -Infinity;
    for (const lap of laps) {
      for (const p of lap.context || []) {
        if (p[0] < xmin) xmin = p[0];
        if (p[0] > xmax) xmax = p[0];
        if (p[1] < zmin) zmin = p[1];
        if (p[1] > zmax) zmax = p[1];
      }
      for (const s of lap.samples) {
        if (s[1] < xmin) xmin = s[1];
        if (s[1] > xmax) xmax = s[1];
        if (s[2] < zmin) zmin = s[2];
        if (s[2] > zmax) zmax = s[2];
      }
    }
    const mapCenter = [(xmin + xmax) / 2, (zmin + zmax) / 2];

    function activeLaps() {
      return laps.filter(l => selected.has(l.id));
    }

    // Binary search nearest sample [e, x, z, th, br, sp, d]
    function sampleAt(samples, e) {
      if (!samples.length) return null;
      let lo = 0, hi = samples.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (samples[mid][0] < e) lo = mid + 1; else hi = mid;
      }
      if (lo > 0 && Math.abs(samples[lo - 1][0] - e) < Math.abs(samples[lo][0] - e)) return samples[lo - 1];
      return samples[lo];
    }

    function setPlaying(next) {
      playing = next;
      playBtn.innerHTML = playing ? PAUSE_SVG : PLAY_SVG;
      playBtn.setAttribute('aria-label', playing ? 'Pausar comparación' : 'Reproducir comparación');
      syncVideos(true);
    }

    function syncVideos(forceSeek = false) {
      const target = Math.max(0, Math.min(winDur - 0.03, elapsed - winStart));
      for (const lap of laps) {
        const v = vidMap.get(lap.id);
        if (!v) continue;
        if (!selected.has(lap.id)) {
          if (!v.paused) v.pause();
          continue;
        }
        if (Math.abs(v.playbackRate - rate) > 0.01) v.playbackRate = rate;
        if (v.readyState >= 1) {
          const drift = Math.abs(v.currentTime - target);
          if (forceSeek || (!v.seeking && drift > 0.18)) {
            try { v.currentTime = target; } catch {}
          }
        }
        if (playing && !scrubbing) {
          if (v.paused) {
            const pr = v.play();
            if (pr && pr.catch) pr.catch(() => {});
          }
        } else if (!v.paused) {
          v.pause();
        }
      }
    }

    function seekTo(nextElapsed, throttleVid = false) {
      elapsed = Math.max(winStart, Math.min(winEnd, nextElapsed));
      timeSlider.value = elapsed.toFixed(2);
      const now = performance.now();
      if (!throttleVid || now - lastSeekSync > 35) {
        lastSeekSync = now;
        syncVideos(true);
      }
      paintAll();
    }

    function updateLapVisibility() {
      const active = activeLaps();
      videoSplit.classList.toggle('two-videos', active.length > 1);
      for (const lap of laps) {
        const on = selected.has(lap.id);
        const pane = paneMap.get(lap.id);
        if (pane) pane.hidden = !on;
        const thWrap = $('cmp-val-th-' + lap.id)?.parentElement;
        const brWrap = $('cmp-val-br-' + lap.id)?.parentElement;
        if (thWrap) thWrap.hidden = !on;
        if (brWrap) brWrap.hidden = !on;
      }
      document.querySelectorAll('#cmp-lap-tabs .mini-lap-tab').forEach(btn => {
        btn.setAttribute('aria-pressed', String(selected.has(Number(btn.dataset.lap))));
      });
      document.querySelectorAll('#cmp-map-legend button').forEach(btn => {
        btn.hidden = !selected.has(Number(btn.dataset.lap));
      });
      syncVideos(true);
      paintAll();
    }

    // Tooltip positioning
    function showHover(html, clientX, clientY) {
      hoverEl.innerHTML = html;
      hoverEl.hidden = false;
      const pad = 12;
      const w = hoverEl.offsetWidth || 180;
      const h = hoverEl.offsetHeight || 40;
      const left = Math.max(pad, Math.min(window.innerWidth - w - pad, clientX + 14));
      const top = Math.max(pad, clientY - h - 14 < pad ? clientY + 18 : clientY - h - 14);
      hoverEl.style.left = left + 'px';
      hoverEl.style.top = top + 'px';
    }
    function hideHover() {
      hoverState = null;
      hoverEl.hidden = true;
    }

    // Canvas helper
    function setupCanvas(canvas) {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return null;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(rect.width * dpr);
      const h = Math.round(rect.height * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);
      return { ctx, w: rect.width, h: rect.height };
    }

    // Render authentic VertexLab Throttle / Brake chart
    function drawMetricChart(canvas, colIdx, key) {
      const c = setupCanvas(canvas);
      if (!c) return;
      const { ctx, w, h } = c;
      const left = 24, right = w - 6, top = 5, bottom = h - 15;
      const cw = Math.max(1, right - left);
      const ch = Math.max(1, bottom - top);

      // Axes & horizontal grid
      ctx.font = '9px "RaceNumbers", "Segoe UI", sans-serif';
      ctx.fillStyle = '#7489a2';
      ctx.fillText('100', 0, top + 7);
      ctx.fillText('0', 8, bottom);

      ctx.strokeStyle = '#232836';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, top + ch * 0.5);
      ctx.lineTo(right, top + ch * 0.5);
      ctx.moveTo(left, bottom);
      ctx.lineTo(right, bottom);
      ctx.stroke();

      // Plot each active lap trace
      ctx.save();
      ctx.beginPath();
      ctx.rect(left, top, cw, ch);
      ctx.clip();

      for (const lap of activeLaps()) {
        const isPrio = prioLap === lap.id;
        ctx.globalAlpha = prioLap !== null && !isPrio ? 0.28 : 1;
        ctx.strokeStyle = lap.color;
        ctx.lineWidth = isPrio ? 2.4 : 1.65;
        ctx.shadowColor = lap.color;
        ctx.shadowBlur = isPrio ? 7 : 0;
        ctx.beginPath();
        const rows = lap.samples;
        for (let i = 0; i < rows.length; i++) {
          const r = rows[i];
          const x = left + ((r[0] - winStart) / winDur) * cw;
          const y = bottom - (Math.max(0, Math.min(100, r[colIdx])) / 100) * ch;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;

      // Hover dashed guide
      if (hoverState && hoverState.elapsed >= winStart && hoverState.elapsed <= winEnd) {
        const hx = left + ((hoverState.elapsed - winStart) / winDur) * cw;
        ctx.strokeStyle = '#ffc2cb';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(hx, top);
        ctx.lineTo(hx, bottom);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Live vertical playhead
      const px = left + ((elapsed - winStart) / winDur) * cw;
      ctx.strokeStyle = '#e3fff0cc';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px, top);
      ctx.lineTo(px, bottom);
      ctx.stroke();
      ctx.restore();

      // Time axis labels
      ctx.fillStyle = '#7489a2';
      ctx.textAlign = 'left';
      ctx.fillText('1:02.0', left, h - 3);
      ctx.textAlign = 'right';
      ctx.fillText('1:09.0', right, h - 3);
      ctx.textAlign = 'left';
    }

    // Track map projection helpers
    let lastMapProj = null;
    function drawTrackMap() {
      const c = setupCanvas(mapCanvas);
      if (!c) return;
      const { ctx, w, h } = c;
      const scale = Math.min((w - 26) / (xmax - xmin || 1), (h - 26) / (zmax - zmin || 1)) * mapZoom;
      const pt = (x, z) => [w / 2 + (x - mapCenter[0]) * scale + mapPan[0], h / 2 - (z - mapCenter[1]) * scale + mapPan[1]];
      lastMapProj = { pt, w, h, scale };

      mapZoomEl.textContent = mapZoom.toFixed(1).replace('.0', '') + '×';

      // Subtle track context lead-in/out curve
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const lap of activeLaps()) {
        if (!lap.context?.length) continue;
        ctx.strokeStyle = '#2d2633';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        lap.context.forEach((p, idx) => {
          const [x, y] = pt(p[0], p[1]);
          if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();
      }

      // Active 1:02 - 1:09 comparison lines
      for (const lap of activeLaps()) {
        const hovered = (hoverState?.kind === 'map' && hoverState.lapId === lap.id) || prioLap === lap.id;
        ctx.strokeStyle = lap.color;
        ctx.lineWidth = hovered ? 3.2 : 2.0;
        ctx.globalAlpha = ((hoverState?.kind === 'map' && hoverState.lapId) || prioLap !== null) && !hovered ? 0.26 : 1;
        ctx.shadowColor = lap.color;
        ctx.shadowBlur = hovered ? 8 : 0;
        ctx.beginPath();
        lap.samples.forEach((s, idx) => {
          const [x, y] = pt(s[1], s[2]);
          if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;

      // Live synchronized car dots & hover ring
      for (const lap of activeLaps()) {
        const cur = sampleAt(lap.samples, elapsed);
        if (cur) {
          const [cx, cy] = pt(cur[1], cur[2]);
          ctx.fillStyle = lap.color + '44';
          ctx.beginPath();
          ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = lap.color;
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        if (hoverState && hoverState.elapsed >= winStart) {
          const hs = sampleAt(lap.samples, hoverState.elapsed);
          if (hs && (!hoverState.lapId || hoverState.lapId === lap.id)) {
            const [hx, hy] = pt(hs[1], hs[2]);
            ctx.strokeStyle = '#fff3f5';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(hx, hy, 6.2, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }
    }

    function paintAll() {
      clockEl.textContent = formatLapClock(elapsed);
      if (!scrubbing) timeSlider.value = elapsed.toFixed(2);

      // Update live readouts for V5 & V6
      const s4 = sampleAt(laps[0].samples, elapsed);
      const s5 = sampleAt(laps[1].samples, elapsed);
      if (s4) {
        $('cmp-val-th-4').textContent = Math.round(s4[3]) + '%';
        $('cmp-val-br-4').textContent = Math.round(s4[4]) + '%';
      }
      if (s5) {
        $('cmp-val-th-5').textContent = Math.round(s5[3]) + '%';
        $('cmp-val-br-5').textContent = Math.round(s5[4]) + '%';
      }
      const refSample = selected.has(4) ? s4 : s5;
      mapSpeedEl.textContent = refSample ? `${Math.round(refSample[5])} km/h` : '— km/h';

      drawMetricChart(throttleCanvas, 3, 'th');
      drawMetricChart(brakeCanvas, 4, 'br');
      drawTrackMap();
    }

    // ---- Interactive Controls ----
    playBtn.addEventListener('click', () => setPlaying(!playing));
    for (const v of vidMap.values()) {
      if (!v) continue;
      v.muted = true;
      v.defaultMuted = true;
      v.addEventListener('click', () => setPlaying(!playing));
      v.addEventListener('loadedmetadata', () => syncVideos(true));
      v.addEventListener('canplay', () => syncVideos(false));
    }

    rateSelect.addEventListener('change', () => {
      rate = Number(rateSelect.value) || 1;
      syncVideos(false);
    });

    timeSlider.addEventListener('pointerdown', () => { scrubbing = true; });
    timeSlider.addEventListener('input', () => {
      scrubbing = true;
      seekTo(Number(timeSlider.value), true);
    });
    const endSliderScrub = () => {
      if (!scrubbing) return;
      scrubbing = false;
      syncVideos(true);
    };
    timeSlider.addEventListener('pointerup', endSliderScrub);
    timeSlider.addEventListener('change', endSliderScrub);

    // Interactive Lap Tabs (toggle V5 / V6, keep at least 1 active)
    document.querySelectorAll('#cmp-lap-tabs .mini-lap-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.lap);
        if (selected.has(id)) {
          if (selected.size === 1) return;
          selected.delete(id);
        } else {
          selected.add(id);
        }
        updateLapVisibility();
      });
    });

    // Interactive Legend Hover/Priority
    document.querySelectorAll('#cmp-map-legend button').forEach(btn => {
      const id = Number(btn.dataset.lap);
      btn.addEventListener('pointerenter', () => { prioLap = id; paintAll(); });
      btn.addEventListener('pointerleave', () => { prioLap = null; paintAll(); });
      btn.addEventListener('click', () => {
        prioLap = prioLap === id ? null : id;
        document.querySelectorAll('#cmp-map-legend button').forEach(b => b.classList.toggle('is-prio', Number(b.dataset.lap) === prioLap));
        paintAll();
      });
    });

    // Interactive Throttle & Brake Charts: hover tooltip + click/drag seek
    function bindChartInteraction(canvas, colIdx, label) {
      let dragging = false;
      function elapsedFromEvent(e) {
        const rect = canvas.getBoundingClientRect();
        const left = 24, right = rect.width - 6;
        const frac = Math.max(0, Math.min(1, (e.clientX - rect.left - left) / Math.max(1, right - left)));
        return winStart + frac * winDur;
      }
      function updateTooltip(e, targetE) {
        const parts = [`<b>${label} · ${formatLapClock(targetE)}</b>`];
        for (const lap of activeLaps()) {
          const s = sampleAt(lap.samples, targetE);
          if (s) parts.push(`<span style="color:${lap.color}">● ${lap.label}:</span> ${Math.round(s[colIdx])}% (${Math.round(s[5])} km/h)`);
        }
        showHover(parts.join('<br>'), e.clientX, e.clientY);
      }

      canvas.addEventListener('pointerdown', e => {
        dragging = true;
        scrubbing = true;
        canvas.setPointerCapture(e.pointerId);
        const te = elapsedFromEvent(e);
        hoverState = { kind: 'chart', elapsed: te };
        seekTo(te, true);
        updateTooltip(e, te);
      });
      canvas.addEventListener('pointermove', e => {
        const te = elapsedFromEvent(e);
        hoverState = { kind: 'chart', elapsed: te };
        if (dragging) seekTo(te, true);
        else paintAll();
        updateTooltip(e, te);
      });
      const finish = () => {
        if (!dragging) return;
        dragging = false;
        scrubbing = false;
        syncVideos(true);
      };
      canvas.addEventListener('pointerup', finish);
      canvas.addEventListener('pointercancel', finish);
      canvas.addEventListener('pointerleave', () => {
        if (!dragging) {
          hideHover();
          paintAll();
        }
      });
    }
    bindChartInteraction(throttleCanvas, 3, 'Acelerador');
    bindChartInteraction(brakeCanvas, 4, 'Freno');

    // Interactive Track Map: click-to-seek, drag-to-pan, hover inspection, zoom buttons
    function findNearestTrackPoint(clientX, clientY) {
      if (!lastMapProj) return null;
      const rect = mapCanvas.getBoundingClientRect();
      const mx = clientX - rect.left, my = clientY - rect.top;
      let best = null;
      for (const lap of activeLaps()) {
        for (const s of lap.samples) {
          const [px, py] = lastMapProj.pt(s[1], s[2]);
          const dist = Math.hypot(px - mx, py - my);
          if (dist < 18 && (!best || dist < best.dist)) {
            best = { dist, lap, sample: s };
          }
        }
      }
      return best;
    }

    mapCanvas.addEventListener('pointerdown', e => {
      mapCanvas.setPointerCapture(e.pointerId);
      mapDrag = { x: e.clientX, y: e.clientY, startPan: [...mapPan], moved: false };
    });
    mapCanvas.addEventListener('pointermove', e => {
      if (mapDrag) {
        const dx = e.clientX - mapDrag.x, dy = e.clientY - mapDrag.y;
        if (Math.hypot(dx, dy) > 4) mapDrag.moved = true;
        if (mapDrag.moved) {
          mapPan = [mapDrag.startPan[0] + dx, mapDrag.startPan[1] + dy];
          hideHover();
          paintAll();
          return;
        }
      }
      const hit = findNearestTrackPoint(e.clientX, e.clientY);
      if (hit) {
        hoverState = { kind: 'map', lapId: hit.lap.id, elapsed: hit.sample[0] };
        const s = hit.sample;
        showHover(
          `<span style="color:${hit.lap.color}">● ${hit.lap.label}</span> · ${formatLapClock(s[0])}<br>${Math.round(s[5])} km/h · Acel ${Math.round(s[3])}% · Freno ${Math.round(s[4])}%`,
          e.clientX,
          e.clientY
        );
      } else {
        hideHover();
      }
      paintAll();
    });
    mapCanvas.addEventListener('pointerup', e => {
      if (mapDrag && !mapDrag.moved) {
        const hit = findNearestTrackPoint(e.clientX, e.clientY);
        if (hit) seekTo(hit.sample[0], false);
      }
      mapDrag = null;
    });
    mapCanvas.addEventListener('pointercancel', () => { mapDrag = null; });
    mapCanvas.addEventListener('pointerleave', () => {
      if (!mapDrag) {
        hideHover();
        paintAll();
      }
    });

    $('cmp-map-in').addEventListener('click', () => { mapZoom = Math.min(4, +(mapZoom * 1.4).toFixed(2)); paintAll(); });
    $('cmp-map-out').addEventListener('click', () => {
      mapZoom = Math.max(1, +(mapZoom / 1.4).toFixed(2));
      if (mapZoom <= 1.01) { mapZoom = 1; mapPan = [0, 0]; }
      paintAll();
    });
    $('cmp-map-fit').addEventListener('click', () => { mapZoom = 1; mapPan = [0, 0]; paintAll(); });

    window.addEventListener('resize', () => paintAll(), { passive: true });
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(() => paintAll());
      ro.observe(mapCanvas);
      ro.observe(throttleCanvas);
    }

    // Master animation loop keeping Dual Videos + Throttle/Brake + Track Map locked in sync
    function tick(now) {
      requestAnimationFrame(tick);
      const dt = Math.min(0.1, Math.max(0, (now - lastTick) / 1000));
      lastTick = now;
      if (document.hidden) return;

      if (playing && !scrubbing) {
        const prev = elapsed;
        elapsed += dt * rate;
        let wrapped = false;
        if (elapsed >= winEnd) {
          elapsed = winStart + (elapsed - winEnd);
          wrapped = true;
        }
        syncVideos(wrapped || elapsed < prev);
        paintAll();
      }
    }

    updateLapVisibility();
    setPlaying(true);
    requestAnimationFrame(tick);
  }

  // Load real GR86 showcase dataset once and boot BOTH authentic panels
  function bootShowcases() {
    fetch('assets/showcase-gr86.json')
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (!data) return;
        initLiveShowcase(data);
        initAnalysisLite(data);
      })
      .catch(() => {});
  }

  initTopOnReload();
  bindConfig();
  initMobileNav();
  initHeroScroll();
  initReveal();
  bootShowcases();
})();
