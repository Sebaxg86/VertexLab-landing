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

  // Scroll reveal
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

  // Interactive Showcase Tabs + Real GR86 Telemetry Playback
  function initShowcase() {
    const tabs = [...document.querySelectorAll('.stage-tab')];
    const panels = {
      live: document.getElementById('panel-live'),
      analysis: document.getElementById('panel-analysis'),
      mobile: document.getElementById('panel-mobile')
    };
    if (!tabs.length || !panels.live) return;

    let activeTab = 'live';
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        activeTab = tab.dataset.tab;
        tabs.forEach(t => t.setAttribute('aria-selected', String(t === tab)));
        Object.entries(panels).forEach(([k, el]) => { if (el) el.hidden = k !== activeTab; });
      });
    });

    // Build 16 shift LEDs
    const ledsWrap = document.getElementById('demo-leds');
    const ledEls = [];
    if (ledsWrap) {
      for (let i = 0; i < 16; i++) {
        const el = document.createElement('i');
        const pair = Math.min(i, 15 - i);
        el.dataset.color = pair < 4 ? '#59e2ba' : pair < 6 ? '#ffc66e' : '#f77d94';
        ledsWrap.append(el);
        ledEls.push(el);
      }
    }

    // DOM handles
    const $ = id => document.getElementById(id);
    const speedCanvas = $('demo-chart-speed');
    const pedalCanvas = $('demo-chart-pedals');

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

      // Grid baseline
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

      // Live playhead cursor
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

          // Update LIVE panel
          if (activeTab === 'live') {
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
            $('demo-speed').textContent = String(Math.round(s.speed || 0));
            $('demo-rpm-fill').style.transform = `scaleX(${ratio.toFixed(3)})`;

            $('demo-g-total').textContent = totG.toFixed(2) + ' G';
            $('demo-g-lat').textContent = (latG >= 0 ? '+' : '') + latG.toFixed(2) + ' G';
            $('demo-g-lon').textContent = (lonG >= 0 ? '+' : '') + lonG.toFixed(2) + ' G';
            const gDot = $('demo-g-dot');
            if (gDot) gDot.setAttribute('transform', `translate(${(Math.max(-2, Math.min(2, latG)) / 2 * 36).toFixed(1)},${(-Math.max(-2, Math.min(2, lonG)) / 2 * 36).toFixed(1)})`);

            const wheel = $('demo-steer-wheel');
            if (wheel) wheel.setAttribute('transform', `rotate(${(steerNorm * 135).toFixed(1)} 60 60)`);
            $('demo-steer-val').textContent = Math.round(steerNorm * 100) + '%';
            $('demo-throttle-bar').style.transform = `scaleX(${((s.throttle || 0) / 100).toFixed(3)})`;
            $('demo-throttle-val').textContent = Math.round(s.throttle || 0) + '%';
            $('demo-brake-bar').style.transform = `scaleX(${((s.brake || 0) / 100).toFixed(3)})`;
            $('demo-brake-val').textContent = Math.round(s.brake || 0) + '%';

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
          }

          // Update Analysis panel
          if (activeTab === 'analysis') {
            $('demo-clock').textContent = formatClock(elapsed);
            $('demo-duration').textContent = formatClock(duration);
            $('demo-scrub-fill').style.width = ((elapsed / duration) * 100).toFixed(2) + '%';
            $('demo-chart-speed-val').textContent = Math.round(s.speed || 0) + ' km/h';
            $('demo-chart-pedal-val').textContent = `A ${Math.round(s.throttle || 0)}% · F ${Math.round(s.brake || 0)}%`;
            drawChart(speedCanvas, samples, elapsed, duration, [{ key: 'speed', max: maxSpeed * 1.05, color: '#ff4b62' }]);
            drawChart(pedalCanvas, samples, elapsed, duration, [
              { key: 'throttle', max: 100, color: '#59e2ba' },
              { key: 'brake', max: 100, color: '#f77d94' }
            ]);
          }

          // Update Mobile PWA panel
          if (activeTab === 'mobile') {
            $('iphone-gear').textContent = gearLabel;
            $('iphone-speed').textContent = Math.round(s.speed || 0) + ' km/h';
            $('iphone-rpm').textContent = Math.round(s.rpm || 0).toLocaleString('en-US') + ' RPM';
            $('iphone-g').textContent = totG.toFixed(2) + ' G';
            $('iphone-steer').textContent = Math.round(steerNorm * 100) + '%';
            $('iphone-clock').textContent = formatClock(elapsed);
          }
        }

        requestAnimationFrame(render);
      })
      .catch(() => {});
  }

  bindConfig();
  initMobileNav();
  initReveal();
  initShowcase();
})();
