(() => {
  const cfg = window.VERTEX_SITE || {};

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

    // Optional native looping MP4/WebM video in the Analysis showcase
    const videoStage = document.getElementById('demo-video-stage');
    if (videoStage && cfg.showcaseVideoUrl) {
      const vid = document.createElement('video');
      vid.src = cfg.showcaseVideoUrl;
      if (cfg.showcasePosterUrl) vid.poster = cfg.showcasePosterUrl;
      vid.autoplay = true;
      vid.muted = true;
      vid.loop = true;
      vid.playsInline = true;
      vid.setAttribute('aria-label', 'Vista previa de video sincronizado con VertexLab');
      videoStage.prepend(vid);
      const overlay = videoStage.querySelector('.demo-video-overlay');
      if (overlay) overlay.hidden = true;
    } else if (videoStage && cfg.showcasePosterUrl) {
      videoStage.style.backgroundImage = `linear-gradient(180deg, #08070a22, #08070a99), url('${cfg.showcasePosterUrl}')`;
    }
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

    let stage = 'hero'; // 'hero' (p=0) | 'panels' (p=1)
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
      // Keep scroll input locked through the animation + short inertia guard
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

    // Intercept desktop mouse wheel / trackpad scrolls
    window.addEventListener('wheel', e => {
      if (reduced.matches || !desktopMq.matches) return;

      // Ignore ALL scroll events until the triggered animation finishes
      if (isLocked()) {
        e.preventDefault();
        return;
      }

      const dy = e.deltaY;
      if (Math.abs(dy) < 2) return;

      if (stage === 'hero' && window.scrollY <= 12) {
        if (dy > 0) {
          e.preventDefault();
          animateTo('panels');
        } else {
          e.preventDefault();
        }
        return;
      }

      // Allow returning to full-screen Hero when scrolling UP cleanly from top
      if (stage === 'panels' && window.scrollY <= 2 && dy < 0) {
        if (performance.now() - lastNonZeroScrollAt > 360) {
          e.preventDefault();
          animateTo('hero');
        }
      }
    }, { passive: false });

    // Intercept touch swipes on touch-enabled desktop/hybrid laptops
    window.addEventListener('touchstart', e => {
      if (e.touches.length === 1) touchStartY = e.touches[0].clientY;
    }, { passive: true });

    window.addEventListener('touchmove', e => {
      if (reduced.matches || !desktopMq.matches || e.touches.length !== 1) return;
      if (isLocked()) {
        e.preventDefault();
        return;
      }
      const dy = touchStartY - e.touches[0].clientY;
      if (stage === 'hero' && window.scrollY <= 12 && dy > 14) {
        e.preventDefault();
        animateTo('panels');
      } else if (stage === 'panels' && window.scrollY <= 2 && dy < -18 && performance.now() - lastNonZeroScrollAt > 360) {
        e.preventDefault();
        animateTo('hero');
      }
    }, { passive: false });

    // Intercept keyboard scroll keys while on Hero or during animation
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

    // If user clicks an in-page anchor (#descargar, #experiencia, etc.), immediately unlock Hero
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

    // Initialize state based on starting scroll position (e.g., direct visit to #descargar)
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

  // Continuous Real GR86 Telemetry Playback powering BOTH LIVE (left) + Analysis (right) simultaneously
  function initDualTelemetry() {
    const ledsWrap = document.getElementById('demo-leds');
    if (!ledsWrap) return;

    const ledEls = [];
    for (let i = 0; i < 16; i++) {
      const el = document.createElement('i');
      const pair = Math.min(i, 15 - i);
      el.dataset.color = pair < 4 ? '#59e2ba' : pair < 6 ? '#ffc66e' : '#f77d94';
      ledsWrap.append(el);
      ledEls.push(el);
    }

    const $ = id => document.getElementById(id);
    const speedCanvas = $('demo-chart-speed');
    const pedalCanvas = $('demo-chart-pedals');
    const trackCanvas = $('demo-track-map');

    // Integrate lateral G & speed from real GR86 telemetry to reconstruct the actual circuit trace
    function buildTrackPoints(samples) {
      let x = 0, y = 0, heading = -Math.PI * 0.35;
      const pts = [];
      for (let i = 0; i < samples.length; i++) {
        const s = samples[i];
        const dt = i > 0 ? Math.max(0.01, Math.min(0.25, (s.t || 0) - (samples[i - 1].t || 0))) : 0.05;
        const v = Math.max(0, (s.speed || 0) / 3.6);
        const yawRate = v > 2 ? ((s.accelX || 0) / Math.max(v, 8)) * 0.85 : 0;
        heading += yawRate * dt;
        x += Math.cos(heading) * v * dt;
        y += Math.sin(heading) * v * dt;
        pts.push({ x, y, brake: s.brake || 0, throttle: s.throttle || 0 });
      }
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const p of pts) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
      const spanX = Math.max(1, maxX - minX);
      const spanY = Math.max(1, maxY - minY);
      return { pts, minX, minY, spanX, spanY };
    }

    function drawTrack(canvas, track, activeIdx) {
      if (!canvas || !track?.pts?.length) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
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

      const pad = 9;
      const scale = Math.min((rect.width - pad * 2) / track.spanX, (rect.height - pad * 2) / track.spanY);
      const ox = (rect.width - track.spanX * scale) * 0.5;
      const oy = (rect.height - track.spanY * scale) * 0.5;
      const px = p => ox + (p.x - track.minX) * scale;
      const py = p => oy + (p.y - track.minY) * scale;

      // Base muted track ribbon
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#332734';
      ctx.beginPath();
      for (let i = 0; i < track.pts.length; i++) {
        const p = track.pts[i];
        if (i === 0) ctx.moveTo(px(p), py(p));
        else ctx.lineTo(px(p), py(p));
      }
      ctx.stroke();

      // Driven segment colored by brake / throttle
      ctx.lineWidth = 2.1;
      for (let i = 1; i <= activeIdx && i < track.pts.length; i++) {
        const prev = track.pts[i - 1];
        const cur = track.pts[i];
        ctx.strokeStyle = cur.brake > 12 ? '#ff4b62' : cur.throttle > 70 ? '#59e2ba' : '#ffc66e';
        ctx.beginPath();
        ctx.moveTo(px(prev), py(prev));
        ctx.lineTo(px(cur), py(cur));
        ctx.stroke();
      }

      // Glowing live car marker
      const head = track.pts[Math.min(activeIdx, track.pts.length - 1)];
      const hx = px(head), hy = py(head);
      ctx.fillStyle = '#ff4b6255';
      ctx.beginPath();
      ctx.arc(hx, hy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#ff4b62';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hx, hy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    function drawChart(canvas, samples, elapsed, duration, series) {
      if (!canvas || !samples.length) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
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

      const pad = { l: 4, r: 4, t: 6, b: 6 };
      const cw = rect.width - pad.l - pad.r;
      const ch = rect.height - pad.t - pad.b;

      ctx.strokeStyle = '#25202b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.l, pad.t + ch * .5);
      ctx.lineTo(pad.l + cw, pad.t + ch * .5);
      ctx.moveTo(pad.l, pad.t + ch);
      ctx.lineTo(pad.l + cw, pad.t + ch);
      ctx.stroke();

      for (const s of series) {
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i < samples.length; i++) {
          const row = samples[i];
          const x = pad.l + (row.t / duration) * cw;
          const v = Math.max(0, Math.min(1, (row[s.key] || 0) / s.max));
          const y = pad.t + (1 - v) * ch;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      const cx = pad.l + (elapsed / duration) * cw;
      ctx.strokeStyle = '#e5fff2cc';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, rect.height);
      ctx.stroke();
    }

    function formatClock(sec) {
      const m = Math.floor(sec / 60);
      const s = (sec % 60).toFixed(2).padStart(5, '0');
      return m > 0 ? `${m}:${s}` : `${s} s`;
    }

    fetch('assets/live-demo-gr86.json')
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (!data?.samples?.length) return;
        const samples = data.samples;
        const duration = Math.max(1, Number(data.duration) || 35.99);
        const maxSpeed = samples.reduce((m, s) => Math.max(m, s.speed || 0), 200);
        const track = buildTrackPoints(samples);
        const start = performance.now();
        let lastFrame = 0;

        function render(now) {
          requestAnimationFrame(render);
          if (now - lastFrame < 42) return;
          lastFrame = now;

          const elapsed = ((now - start) / 1000) % duration;
          let lo = 0, hi = samples.length - 1;
          while (lo < hi) {
            const mid = (lo + hi + 1) >> 1;
            if (samples[mid].t <= elapsed) lo = mid; else hi = mid - 1;
          }
          const s = samples[lo];
          const maxRpm = s.engineMaxRpm || 9000;
          const ratio = Math.max(0, Math.min(1, (s.rpm || 0) / maxRpm));
          const gearLabel = s.gear === 0 ? 'R' : s.gear === 11 ? 'N' : String(s.gear ?? '—');
          const latG = (s.accelX || 0) / 9.80665;
          const lonG = (s.accelZ || 0) / 9.80665;
          const totG = Math.hypot(latG, lonG);
          const steerNorm = Math.max(-1, Math.min(1, (s.steer || 0) / 127));
          const speedInt = Math.round(s.speed || 0);
          const throttleInt = Math.round(s.throttle || 0);
          const brakeInt = Math.round(s.brake || 0);

          // 1) Update LEFT panel: LIVE Dashboard (always running!)
          const shift = ratio >= 0.88 && s.gear > 0 && s.speed > 15;
          for (let i = 0; i < ledEls.length; i++) {
            const pair = Math.min(i, 15 - i);
            const lit = shift ? true : (ratio / 0.85) * 8 > pair;
            const col = shift ? '#5ec8ff' : ledEls[i].dataset.color;
            ledEls[i].style.background = lit ? col : '#232d39';
            ledEls[i].style.boxShadow = lit ? `0 0 8px ${col}99` : 'none';
          }
          $('demo-gear').textContent = gearLabel;
          $('demo-rpm').textContent = Math.round(s.rpm || 0).toLocaleString('en-US');
          $('demo-speed').textContent = String(speedInt);
          $('demo-rpm-fill').style.transform = `scaleX(${ratio.toFixed(3)})`;

          $('demo-g-total').textContent = totG.toFixed(2) + ' G';
          $('demo-g-lat').textContent = (latG >= 0 ? '+' : '') + latG.toFixed(2) + ' G';
          $('demo-g-lon').textContent = (lonG >= 0 ? '+' : '') + lonG.toFixed(2) + ' G';
          const gDot = $('demo-g-dot');
          if (gDot) gDot.setAttribute('transform', `translate(${(Math.max(-2, Math.min(2, latG)) / 2 * 36).toFixed(1)},${(-Math.max(-2, Math.min(2, lonG)) / 2 * 36).toFixed(1)})`);

          const wheel = $('demo-steer-wheel');
          if (wheel) wheel.setAttribute('transform', `rotate(${(steerNorm * 135).toFixed(1)} 60 60)`);
          $('demo-steer-val').textContent = Math.round(steerNorm * 100) + '%';
          $('demo-throttle-bar').style.transform = `scaleX(${(throttleInt / 100).toFixed(3)})`;
          $('demo-throttle-val').textContent = throttleInt + '%';
          $('demo-brake-bar').style.transform = `scaleX(${(brakeInt / 100).toFixed(3)})`;
          $('demo-brake-val').textContent = brakeInt + '%';

          for (let i = 0; i < 4; i++) {
            const tile = $('demo-tire-' + i);
            if (!tile) continue;
            const temp = s.tireTempsC?.[i];
            const slip = Math.abs(s.tireSlipCombined?.[i] || 0);
            const hue = temp == null ? 210 : Math.max(0, Math.min(210, 210 - (temp - 40) / 100 * 210));
            tile.style.setProperty('--tc', `hsl(${hue.toFixed(0)} 76% 64%)`);
            tile.dataset.slip = slip > 1 ? 'true' : 'false';
            tile.querySelector('.t-temp').textContent = temp == null ? '—' : Math.round(temp) + '°C';
            tile.querySelector('.t-bar i').style.transform = `scaleX(${Math.min(1, slip / 2).toFixed(3)})`;
          }

          // 2) Update RIGHT panel: Analysis Session (always running!)
          $('demo-clock').textContent = formatClock(elapsed);
          $('demo-duration').textContent = formatClock(duration);
          $('demo-scrub-fill').style.width = ((elapsed / duration) * 100).toFixed(2) + '%';
          $('analysis-speed-pill').textContent = speedInt + ' km/h';
          $('analysis-gear-pill').textContent = 'M' + gearLabel;
          $('demo-chart-speed-val').textContent = speedInt + ' km/h';
          $('demo-chart-pedal-val').textContent = `${throttleInt}% · ${brakeInt}%`;

          drawTrack(trackCanvas, track, lo);
          drawChart(speedCanvas, samples, elapsed, duration, [{ key: 'speed', max: maxSpeed * 1.05, color: '#ff4b62' }]);
          drawChart(pedalCanvas, samples, elapsed, duration, [
            { key: 'throttle', max: 100, color: '#59e2ba' },
            { key: 'brake', max: 100, color: '#f77d94' }
          ]);
        }

        requestAnimationFrame(render);
      })
      .catch(() => {});
  }

  initTopOnReload();
  bindConfig();
  initMobileNav();
  initHeroScroll();
  initReveal();
  initDualTelemetry();
})();
