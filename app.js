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
      if (map[key]) {
        el.href = map[key];
        if (key === 'app' || key === 'releases' || key === 'github') {
          el.target = '_blank';
          el.rel = 'noopener noreferrer';
        }
      }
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

  // Discreet, smooth initial Hero fade-in on page load & reload
  function initHeroEntrance() {
    const root = document.documentElement;
    if (!root.classList.contains('hero-boot')) return;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setTimeout(() => {
          if (!root.classList.contains('hero-boot')) return;
          root.classList.add('hero-entered');
          root.classList.remove('hero-boot');
          setTimeout(() => root.classList.remove('hero-entered'), 1450);
        }, 45);
      });
    });
  }

  function clearHeroBootClasses() {
    document.documentElement.classList.remove('hero-boot', 'hero-entered');
  }

  // Shared runtime performance signals between slide deck, modal & dual showcase
  const perfState = {
    panelsVisible: true,
    slideTransitioning: false,
    glidingHero: false,
    modalOpen: false,
    onVisibilityChange: null,
    onTransitionEnd: null,
    onCanvasRefresh: null
  };

  // Full-Page Locked Slide Deck Navigation across ALL sections:
  // 0: Hero -> 1: Dual Panels -> 2: Experiencia -> 3: Cómo funciona -> 4: Descargar -> 5: Apoyar + Footer
  function initHeroScroll() {
    const hero = document.getElementById('inicio');
    const cue = document.getElementById('hero-scroll-cue');
    const dual = document.querySelector('.dual-stage');
    if (!hero) return;

    const slideIds = ['inicio', 'inicio', 'experiencia', 'como-funciona', 'descargar', 'cierre'];
    const slideEls = slideIds.map(id => document.getElementById(id));
    const choreoSlides = [
      { el: slideEls[2], idx: 2, posKey: 'expPos', stateKey: 'expState', glideMs: 1550, glideTimer: 0, enterTimer: 0 },
      { el: slideEls[3], idx: 3, posKey: 'howPos', stateKey: 'howState', glideMs: 1650, glideTimer: 0, enterTimer: 0 },
      { el: slideEls[4], idx: 4, posKey: 'dlPos', stateKey: 'dlState', glideMs: 1400, glideTimer: 0, enterTimer: 0 },
      { el: slideEls[5], idx: 5, posKey: 'supPos', stateKey: 'supState', glideMs: 1450, glideTimer: 0, enterTimer: 0 }
    ];
    const navIndicator = document.getElementById('nav-indicator');
    const navLinks = Array.from(document.querySelectorAll('.nav-links a[data-nav-slide]'));
    const mobileNavLinks = Array.from(document.querySelectorAll('#mobile-nav a[data-nav-slide]'));
    const headerWordmark = document.querySelector('.site-header .wordmark');
    const anchorToSlide = {
      '#inicio': 0,
      '#experiencia': 2,
      '#como-funciona': 3,
      '#descargar': 4,
      '#apoyar': 5,
      '#cierre': 5
    };

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const mobileMq = matchMedia('(max-width: 1080px)');
    const mobileMenu = document.getElementById('mobile-nav');
    const mobileStageSwitch = document.getElementById('mobile-stage-switch');

    function isDeckEnabled() {
      return !reduced.matches;
    }

    function syncDeckScrollbar() {
      document.documentElement.classList.toggle('is-deck', isDeckEnabled());
    }
    syncDeckScrollbar();

    let slideIndex = 0; // 0..5
    let isAnimating = false;
    let unlockAt = 0;
    let animRaf = 0;
    let lockTimer = 0;
    let heroReentryTimer = 0;
    let heroGlideTimer = 0;
    let scrollRaf = 0;
    let touchStartX = 0;
    let touchStartY = 0;
    let touchAxis = null; // null | 'x' | 'y'
    let touchInCarousel = false;
    let touchInDualStage = false;
    let touchBlocked = false;
    let touchHandled = false;

    // Mobile Segmented LIVE <-> ANÁLISIS Switcher on Slide 1
    function setMobileStageTab(tab) {
      if (!dual || !mobileStageSwitch) return;
      const nextTab = tab === 'analysis' ? 'analysis' : 'live';
      if (dual.dataset.mobileTab === nextTab) return;
      dual.dataset.mobileTab = nextTab;
      mobileStageSwitch.querySelectorAll('button[data-mobile-panel]').forEach(btn => {
        const active = btn.dataset.mobilePanel === nextTab;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });
      if (nextTab === 'analysis' && perfState.onCanvasRefresh) {
        requestAnimationFrame(() => perfState.onCanvasRefresh());
      }
    }
    if (mobileStageSwitch) {
      mobileStageSwitch.querySelectorAll('button[data-mobile-panel]').forEach(btn => {
        btn.addEventListener('click', () => setMobileStageTab(btn.dataset.mobilePanel));
      });
    }

    // Mobile Horizontal Snap Carousels + Interactive Pager Tabs + Animated Side Arrows (#experiencia & #como-funciona)
    const mobileCarousels = [
      { rail: document.querySelector('#experiencia .exp-bento'), pager: document.getElementById('exp-mobile-pager') },
      { rail: document.querySelector('#como-funciona .how-grid'), pager: document.getElementById('how-mobile-pager') }
    ];
    mobileCarousels.forEach(({ rail, pager }) => {
      if (!rail || !pager) return;
      const btns = Array.from(pager.querySelectorAll('button[data-slide-idx]'));
      const prevArrow = pager.querySelector('.carousel-arrow--prev');
      const nextArrow = pager.querySelector('.carousel-arrow--next');
      let currentIdx = 0;

      const setActiveDot = idx => {
        currentIdx = Math.max(0, Math.min(btns.length - 1, idx));
        btns.forEach((b, i) => {
          const on = i === currentIdx;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-selected', String(on));
        });
        if (prevArrow) prevArrow.classList.toggle('is-edge', currentIdx === 0);
        if (nextArrow) nextArrow.classList.toggle('is-edge', currentIdx === btns.length - 1);
      };

      const jumpCard = idx => {
        const clamped = Math.max(0, Math.min(btns.length - 1, idx));
        const card = rail.children[clamped];
        if (card) rail.scrollTo({ left: card.offsetLeft, behavior: 'smooth' });
        setActiveDot(clamped);
      };

      btns.forEach(btn => {
        btn.addEventListener('click', () => jumpCard(Number(btn.dataset.slideIdx) || 0));
      });
      if (prevArrow) prevArrow.addEventListener('click', () => jumpCard(currentIdx - 1));
      if (nextArrow) nextArrow.addEventListener('click', () => jumpCard(currentIdx + 1));

      let railRaf = 0;
      rail.addEventListener('scroll', () => {
        if (!mobileMq.matches || railRaf) return;
        railRaf = requestAnimationFrame(() => {
          railRaf = 0;
          const w = rail.clientWidth || 1;
          const idx = Math.max(0, Math.min(btns.length - 1, Math.round(rail.scrollLeft / w)));
          setActiveDot(idx);
        });
      }, { passive: true });
    });

    function easeInOutCubic(t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function navHeight() {
      const hdr = document.querySelector('.site-header');
      return hdr ? hdr.offsetHeight : 74;
    }

    function slideTop(idx) {
      if (idx <= 1) return 0;
      const el = slideEls[idx];
      if (!el) return 0;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      return Math.min(maxScroll, Math.max(0, Math.round(el.offsetTop - navHeight())));
    }

    function instantScrollY(y) {
      try {
        window.scrollTo({ top: y, left: 0, behavior: 'instant' });
      } catch {
        window.scrollTo(0, y);
      }
    }

    function revealSlide(idx) {
      const el = slideEls[idx];
      if (!el) return;
      el.querySelectorAll('.reveal').forEach(n => n.classList.add('is-visible'));
    }

    function updatePanelsActivity() {
      const visible = !isDeckEnabled() || slideIndex <= 1;
      if (perfState.panelsVisible !== visible) {
        perfState.panelsVisible = visible;
        if (perfState.onVisibilityChange) perfState.onVisibilityChange(visible);
      }
    }

    // Live active navbar pill + sliding crimson/gold laser underline indicator
    function updateActiveNav(idx) {
      if (headerWordmark) headerWordmark.classList.toggle('is-home', idx <= 1);
      let activeDesktop = null;
      for (const a of navLinks) {
        const match = Number(a.dataset.navSlide) === idx;
        a.classList.toggle('is-active', match);
        if (match) {
          a.setAttribute('aria-current', 'location');
          activeDesktop = a;
        } else {
          a.removeAttribute('aria-current');
        }
      }
      for (const a of mobileNavLinks) {
        const match = Number(a.dataset.navSlide) === idx;
        a.classList.toggle('is-active', match);
      }
      if (navIndicator) {
        if (activeDesktop && activeDesktop.offsetWidth > 0) {
          navIndicator.style.transform = `translate3d(${activeDesktop.offsetLeft}px, 0, 0)`;
          navIndicator.style.width = `${activeDesktop.offsetWidth}px`;
          navIndicator.classList.add('is-visible');
          navIndicator.classList.toggle('is-gold', idx === 5);
        } else {
          navIndicator.classList.remove('is-visible', 'is-gold');
        }
      }
    }

    function applyPanelsClass(on) {
      hero.classList.toggle('is-panels', on);
      hero.classList.toggle('is-revealed', on);
    }

    // Silently park #inicio in its blurred Hero state once scrolled completely off-screen
    // so re-entering from below ALWAYS arrives blurred first and replays the reveal animation!
    function parkHeroBlurred() {
      clearTimeout(heroReentryTimer);
      clearTimeout(heroGlideTimer);
      hero.classList.add('is-resetting');
      hero.classList.remove('is-panels', 'is-revealed', 'is-gliding');
      void hero.offsetWidth;
      hero.classList.remove('is-resetting');
    }

    // Bidirectional GPU choreography engine for #experiencia (stamp-in) & #como-funciona (F1 lights + sector rail):
    // - Entering from above or below: arrives empty -> replays signature motorsport entrance
    // - Leaving up or down: blurs cleanly via focus veil, then silently resets to empty waiting pose off-screen
    function resetChoreoToWaiting(item, currentIdx) {
      if (!item.el) return;
      clearTimeout(item.enterTimer);
      clearTimeout(item.glideTimer);
      item.el.classList.remove('is-active', 'is-gliding');
      item.el.dataset[item.posKey] = currentIdx < item.idx ? 'below' : 'above';
      item.el.dataset[item.stateKey] = 'waiting';
      // Reset mobile horizontal carousel & pager tabs back to Card 01 quietly off-screen
      if (mobileMq.matches) {
        const rail = item.el.querySelector('.exp-bento, .how-grid');
        if (rail && rail.scrollLeft > 0) rail.scrollLeft = 0;
        const pager = item.el.querySelector('.mobile-pager');
        if (pager) {
          pager.querySelectorAll('button[data-slide-idx]').forEach((b, i) => {
            b.classList.toggle('is-active', i === 0);
            b.setAttribute('aria-selected', String(i === 0));
          });
          const pArr = pager.querySelector('.carousel-arrow--prev');
          const nArr = pager.querySelector('.carousel-arrow--next');
          if (pArr) pArr.classList.add('is-edge');
          if (nArr) nArr.classList.remove('is-edge');
        }
      }
    }

    function syncChoreoSlides(idx, prevIdx = idx, animate = false, durationMs = 620) {
      for (const item of choreoSlides) {
        if (!item.el) continue;
        clearTimeout(item.glideTimer);
        clearTimeout(item.enterTimer);

        if (!isDeckEnabled()) {
          item.el.classList.add('is-active');
          item.el.classList.remove('is-gliding');
          item.el.dataset[item.posKey] = 'active';
          item.el.dataset[item.stateKey] = 'active';
          continue;
        }

        if (idx === item.idx) {
          if (!animate) {
            item.el.classList.add('is-active');
            item.el.classList.remove('is-gliding');
            item.el.dataset[item.posKey] = 'active';
            item.el.dataset[item.stateKey] = 'active';
            continue;
          }
          const fromPos = prevIdx > item.idx ? 'above' : 'below';
          item.el.dataset[item.posKey] = fromPos;
          if (item.el.dataset[item.stateKey] !== 'waiting') {
            item.el.dataset[item.stateKey] = 'waiting';
            void item.el.offsetWidth;
          }
          item.el.classList.add('is-gliding');
          const enterDelay = Math.abs(idx - prevIdx) > 1 ? Math.max(0, Math.round(durationMs - 620)) : 0;
          const triggerEnter = () => {
            item.el.dataset[item.stateKey] = 'active';
            item.el.classList.add('is-active');
            item.glideTimer = setTimeout(() => item.el.classList.remove('is-gliding'), item.glideMs);
          };
          if (enterDelay > 0) item.enterTimer = setTimeout(triggerEnter, enterDelay);
          else requestAnimationFrame(triggerEnter);
          continue;
        }

        if (animate && prevIdx === item.idx) {
          item.el.dataset[item.posKey] = idx < item.idx ? 'below' : 'above';
          item.el.classList.remove('is-active');
          item.el.classList.add('is-gliding');
          item.el.dataset[item.stateKey] = 'leaving';
          continue;
        }

        resetChoreoToWaiting(item, idx);
      }
    }

    function snapToSlide(idx, moveScroll = false) {
      if (animRaf) { cancelAnimationFrame(animRaf); animRaf = 0; }
      clearTimeout(lockTimer);
      clearTimeout(heroReentryTimer);
      clearTimeout(heroGlideTimer);
      if (idx > 0) clearHeroBootClasses();
      slideIndex = Math.max(0, Math.min(slideEls.length - 1, idx));
      isAnimating = false;
      perfState.slideTransitioning = false;
      perfState.glidingHero = false;
      hero.classList.remove('is-gliding');
      unlockAt = 0;
      if (slideIndex >= 2) parkHeroBlurred();
      else applyPanelsClass(slideIndex === 1);
      syncChoreoSlides(slideIndex, slideIndex, false);
      updateActiveNav(slideIndex);
      if (moveScroll) instantScrollY(slideTop(slideIndex));
      revealSlide(slideIndex);
      updatePanelsActivity();
    }

    function finishLock() {
      perfState.slideTransitioning = false;
      perfState.glidingHero = false;
      if (slideIndex >= 2) {
        parkHeroBlurred();
      } else if (slideIndex === 0) {
        hero.classList.remove('is-gliding');
      }
      for (const item of choreoSlides) {
        if (item.el && slideIndex !== item.idx && item.el.dataset[item.stateKey] === 'leaving') {
          resetChoreoToWaiting(item, slideIndex);
        }
      }
      updatePanelsActivity();
      if (perfState.panelsVisible && perfState.onTransitionEnd) perfState.onTransitionEnd();
      const remaining = Math.max(0, unlockAt - performance.now());
      clearTimeout(lockTimer);
      if (remaining > 0) {
        lockTimer = setTimeout(() => { isAnimating = false; }, remaining);
      } else {
        isAnimating = false;
      }
    }

    function goToSlide(targetIdx) {
      const next = Math.max(0, Math.min(slideEls.length - 1, targetIdx));
      if (isAnimating || next === slideIndex) return;

      clearHeroBootClasses();
      clearTimeout(heroReentryTimer);
      clearTimeout(heroGlideTimer);
      const prev = slideIndex;
      slideIndex = next;
      isAnimating = true;
      updateActiveNav(next);

      // Case 1: Hero (0) <-> Dual Panels (1) — 100% GPU CSS transition (ZERO JS style mutations per frame!)
      if ((prev === 0 && next === 1) || (prev === 1 && next === 0)) {
        const duration = 740;
        unlockAt = performance.now() + duration + 140;
        if (window.scrollY > 0) instantScrollY(0);
        perfState.glidingHero = true;
        hero.classList.add('is-gliding');
        applyPanelsClass(next === 1);
        clearTimeout(lockTimer);
        lockTimer = setTimeout(() => {
          hero.classList.remove('is-gliding');
          finishLock();
        }, duration);
        return;
      }

      // Case 2: Smooth locked section scroll (pauses off-screen canvas/videos during glide for 120fps!)
      const fromY = window.scrollY;
      const toY = slideTop(next);
      const dist = Math.abs(toY - fromY);
      const duration = Math.min(760, Math.max(560, 540 + dist * 0.1));
      const startTime = performance.now();
      unlockAt = startTime + duration + 150;
      perfState.slideTransitioning = true;
      if (next >= 2 && perfState.panelsVisible) {
        perfState.panelsVisible = false;
        if (perfState.onVisibilityChange) perfState.onVisibilityChange(false);
      }

      if (next === 0) {
        // Ensure Hero enters cleanly in its full blurred initial state
        if (hero.classList.contains('is-panels')) parkHeroBlurred();
      } else if (next === 1) {
        applyPanelsClass(true);
      }

      syncChoreoSlides(next, prev, true, duration);
      revealSlide(next);

      function tickY(now) {
        const t = Math.max(0, Math.min(1, (now - startTime) / duration));
        instantScrollY(fromY + (toY - fromY) * easeInOutCubic(t));
        if (t < 1) {
          animRaf = requestAnimationFrame(tickY);
        } else {
          animRaf = 0;
          instantScrollY(toY);
          finishLock();
        }
      }
      animRaf = requestAnimationFrame(tickY);
    }

    function isLocked() {
      return isAnimating || performance.now() < unlockAt;
    }

    function canAdvanceFromSlide(dir) {
      if (slideIndex <= 1) return true;
      const el = slideEls[slideIndex];
      if (!el) return true;
      const vh = window.innerHeight - navHeight();
      if (el.offsetHeight <= vh + 12) return true;
      const top = slideTop(slideIndex);
      const bottom = Math.max(top, Math.round(el.offsetTop + el.offsetHeight - window.innerHeight));
      if (dir > 0) return window.scrollY >= bottom - 8;
      return window.scrollY <= top + 8;
    }

    function detectCurrentSlide() {
      const y = window.scrollY;
      if (y <= 10) return hero.classList.contains('is-panels') ? 1 : 0;
      let best = 2;
      let bestDist = Infinity;
      for (let i = 2; i < slideEls.length; i++) {
        const d = Math.abs(y - slideTop(i));
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      }
      return best;
    }

    function nextSlideIndex(dir) {
      // Scrolling UP from Experiencia always returns directly to the blurred Hero (Slide 0)
      if (slideIndex === 2 && dir < 0) return 0;
      return slideIndex + dir;
    }

    function updateScrollSync() {
      scrollRaf = 0;
      if (!isDeckEnabled()) {
        applyPanelsClass(true);
        return;
      }
      if (isAnimating) return;
      const detected = detectCurrentSlide();
      const targetY = slideTop(detected);
      if (detected !== slideIndex) {
        const prevSlide = slideIndex;
        slideIndex = detected;
        if (slideIndex >= 2) parkHeroBlurred();
        else applyPanelsClass(slideIndex === 1);
        syncChoreoSlides(slideIndex, prevSlide, true, 620);
        updateActiveNav(slideIndex);
        revealSlide(slideIndex);
        updatePanelsActivity();
      }
      // Prevent any stray programmatic/focus/find scroll from stopping halfway between two slides
      if (Math.abs(window.scrollY - targetY) > 2) {
        instantScrollY(targetY);
      }
    }

    // Block middle-mouse auto-scroll drag on slide deck
    window.addEventListener('mousedown', e => {
      if (e.button === 1 && isDeckEnabled()) {
        e.preventDefault();
      }
    });

    window.addEventListener('wheel', e => {
      if (perfState.modalOpen || !isDeckEnabled()) return;
      if (isLocked()) {
        e.preventDefault();
        return;
      }
      const dy = e.deltaY;
      if (Math.abs(dy) < 2) return;
      const dir = dy > 0 ? 1 : -1;
      if (!canAdvanceFromSlide(dir)) return;

      e.preventDefault();
      const target = nextSlideIndex(dir);
      if (target >= 0 && target < slideEls.length) goToSlide(target);
    }, { passive: false });

    // Axis-locked native-feel touch swipe controller (works seamlessly on iOS Safari & Android Chrome!)
    window.addEventListener('touchstart', e => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      touchStartX = t.clientX;
      touchStartY = t.clientY;
      touchAxis = null;
      touchHandled = false;
      const target = e.target;
      const inDrawer = Boolean(mobileMenu && mobileMenu.classList.contains('is-open'));
      touchBlocked = perfState.modalOpen || inDrawer || Boolean(
        target && target.closest && target.closest('.cmp-map-panel, .cmp-metric-card, .mini-transport, #cmp-time, select')
      );
      touchInCarousel = Boolean(mobileMq.matches && target && target.closest && target.closest('.exp-bento, .how-grid'));
      touchInDualStage = Boolean(mobileMq.matches && slideIndex === 1 && target && target.closest && target.closest('.dual-stage'));
    }, { passive: true });

    window.addEventListener('touchmove', e => {
      if (!isDeckEnabled() || touchBlocked || e.touches.length !== 1) return;
      const t = e.touches[0];
      const dx = touchStartX - t.clientX;
      const dy = touchStartY - t.clientY;
      const adx = Math.abs(dx);
      const ady = Math.abs(dy);

      if (!touchAxis) {
        if (adx < 8 && ady < 8) return;
        if ((touchInCarousel || touchInDualStage) && adx > ady * 1.08) {
          touchAxis = 'x';
        } else {
          touchAxis = 'y';
        }
      }

      if (touchAxis === 'x') {
        // Horizontal swipe on mobile Slide 1 flips smoothly between TABLERO LIVE <-> ANÁLISIS!
        if (touchInDualStage && !touchHandled && adx >= 44) {
          touchHandled = true;
          setMobileStageTab(dx > 0 ? 'analysis' : 'live');
        }
        return; // Let native horizontal scroll-snap handle carousels cleanly!
      }

      // Vertical slide navigation: block native page rubber-band bounce completely
      e.preventDefault();
      if (touchHandled || isLocked() || ady < 30) return;
      const dir = dy > 0 ? 1 : -1;
      if (!canAdvanceFromSlide(dir)) return;
      touchHandled = true;
      const target = nextSlideIndex(dir);
      if (target >= 0 && target < slideEls.length) goToSlide(target);
    }, { passive: false });

    window.addEventListener('touchend', () => {
      touchAxis = null;
      touchHandled = false;
    }, { passive: true });

    window.addEventListener('keydown', e => {
      if (perfState.modalOpen || !isDeckEnabled()) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const isDown = e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey);
      const isUp = e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey);
      const isHome = e.key === 'Home';
      const isEnd = e.key === 'End';
      if (!isDown && !isUp && !isHome && !isEnd) return;

      if (isLocked()) {
        e.preventDefault();
        return;
      }
      if (isHome) { e.preventDefault(); goToSlide(0); return; }
      if (isEnd) { e.preventDefault(); goToSlide(slideEls.length - 1); return; }
      const dir = isDown ? 1 : -1;
      if (!canAdvanceFromSlide(dir)) return;
      e.preventDefault();
      const target = nextSlideIndex(dir);
      if (target >= 0 && target < slideEls.length) goToSlide(target);
    });

    if (headerWordmark) {
      headerWordmark.addEventListener('click', e => {
        if (isDeckEnabled()) {
          e.preventDefault();
          if (slideIndex === 0) return;
          if (isAnimating) snapToSlide(0, true);
          else goToSlide(0);
        }
      });
    }

    document.querySelectorAll('a[href^="#"]').forEach(link => {
      link.addEventListener('click', e => {
        const href = link.getAttribute('href');
        if (!href || !(href in anchorToSlide)) return;
        if (isDeckEnabled()) {
          e.preventDefault();
          const targetIdx = anchorToSlide[href];
          if (isAnimating) snapToSlide(targetIdx, true);
          else goToSlide(targetIdx);
        }
      });
    });

    document.querySelectorAll('.section-next-cue').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetIdx = Number(btn.dataset.nextSlide);
        if (isDeckEnabled()) {
          goToSlide(Number.isFinite(targetIdx) ? targetIdx : slideIndex + 1);
        } else {
          const el = slideEls[targetIdx];
          if (el) el.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' });
        }
      });
    });

    function scheduleSync() {
      if (!scrollRaf) scrollRaf = requestAnimationFrame(updateScrollSync);
    }

    let resizeTimer = 0;
    window.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('resize', () => {
      scheduleSync();
      updateActiveNav(slideIndex);
      if (isDeckEnabled() && !isAnimating) {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          if (isDeckEnabled() && !isAnimating) instantScrollY(slideTop(slideIndex));
          updateActiveNav(slideIndex);
          if (perfState.onCanvasRefresh) perfState.onCanvasRefresh();
        }, 120);
      }
    }, { passive: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => updateActiveNav(slideIndex));
    }

    mobileMq.addEventListener('change', () => {
      if (isDeckEnabled() && !isAnimating) {
        instantScrollY(slideTop(slideIndex));
        updateActiveNav(slideIndex);
        if (perfState.onCanvasRefresh) perfState.onCanvasRefresh();
      }
    });
    reduced.addEventListener('change', () => {
      syncDeckScrollbar();
      if (reduced.matches) {
        applyPanelsClass(true);
        syncChoreoSlides(slideIndex, slideIndex, false);
      }
    });

    if (reduced.matches) {
      applyPanelsClass(true);
      syncChoreoSlides(slideIndex, slideIndex, false);
    } else {
      const hashIdx = location.hash in anchorToSlide ? anchorToSlide[location.hash] : null;
      if (hashIdx !== null && hashIdx > 0) {
        snapToSlide(hashIdx, true);
      } else if (window.scrollY > 10) {
        snapToSlide(detectCurrentSlide(), false);
      } else {
        snapToSlide(0, false);
      }
    }

    if (cue) {
      cue.addEventListener('click', () => {
        if (isDeckEnabled()) {
          goToSlide(1);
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
    gearDisplay(prev, gear, now, activePlay) {
      if (!activePlay || !prev || gear !== 11 || prev.gear === null || prev.gear === 11) {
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
  // UNIFIED SYNCHRONIZED SHOWCASE: LEFT LIVE + RIGHT ANALYSIS LITE (1:02–1:09)
  // =========================================================================
  function initUnifiedShowcase(data) {
    const laps = data?.compare?.laps;
    const ledsWrap = document.getElementById('demo-leds');
    const tiresWrap = document.getElementById('demo-tires');
    const mapCanvas = document.getElementById('cmp-map');
    const throttleCanvas = document.getElementById('cmp-chart-throttle');
    const brakeCanvas = document.getElementById('cmp-chart-brake');
    if (!laps?.length || !ledsWrap || !tiresWrap || !mapCanvas || !throttleCanvas || !brakeCanvas) return;

    const $ = id => document.getElementById(id);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const liveShell = document.querySelector('.stage-shell--live');
    const winStart = data.meta?.windowStart ?? 62.0;
    const winEnd = data.meta?.windowEnd ?? 69.0;
    const winDur = Math.max(0.5, winEnd - winStart);

    // ---- Setup LEFT LIVE DOM elements ----
    ledsWrap.replaceChildren();
    const ledEls = [];
    for (let i = 0; i < 16; i++) {
      const el = document.createElement('i');
      const pair = Math.min(i, 15 - i);
      el.style.setProperty('--led-color', pair < 4 ? '#59e2ba' : pair < 6 ? '#ffc66e' : '#f77d94');
      ledsWrap.append(el);
      ledEls.push(el);
    }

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

    const dom = {
      gear: $('demo-gear'),
      rpm: $('demo-rpm'),
      speed: $('demo-speed'),
      rpmFill: $('demo-rpm-fill'),
      gTotal: $('demo-g-total'),
      gLat: $('demo-g-lat'),
      gLon: $('demo-g-lon'),
      gDot: $('demo-g-dot'),
      steerWheel: $('demo-steer-wheel'),
      steerVal: $('demo-steer-val'),
      throttleBar: $('demo-throttle-bar'),
      throttleVal: $('demo-throttle-val'),
      brakeBar: $('demo-brake-bar'),
      brakeVal: $('demo-brake-val'),
      th4: $('cmp-val-th-4'),
      br4: $('cmp-val-br-4'),
      th5: $('cmp-val-th-5'),
      br5: $('cmp-val-br-5')
    };
    const setText = (el, txt) => { if (el && el.textContent !== txt) el.textContent = txt; };
    const lastLedStr = new Array(16).fill('');
    const lastTireHue = new Array(4).fill('');

    let shiftMemory = { gear: null, active: false };
    let revSweepState = null;
    let gearDisplayState = null;

    // ---- Setup RIGHT Analysis DOM elements ----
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
    const videoReady = new Set();

    const selected = new Set([4, 5]);
    let playing = true;
    let rate = 1;
    let elapsed = winStart;
    let scrubbing = false;
    let lastTick = performance.now();
    let lastSeekSync = 0;

    let mapZoom = 1;
    let mapPan = [0, 0];
    let mapDrag = null;
    let hoverState = null;
    let prioLap = null;
    let lastMapProj = null;

    // Precompute track bounds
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

    // Preload both tiny MP4s as in-memory Blob URLs slightly after Hero first paint
    // so LCP (fonts, FH6 logo, hero headline) gets 100% initial bandwidth on slower networks!
    function loadShowcaseVideos() {
      for (const lap of laps) {
        const v = vidMap.get(lap.id);
        if (!v) continue;
        v.muted = true;
        v.defaultMuted = true;
        fetch(lap.video)
          .then(r => r.ok ? r.blob() : null)
          .then(blob => {
            v.src = blob ? URL.createObjectURL(blob) : lap.video;
            v.load();
          })
          .catch(() => {
            v.src = lap.video;
            v.load();
          });
      }
    }
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(loadShowcaseVideos, { timeout: 350 });
    } else {
      setTimeout(loadShowcaseVideos, 250);
    }

    function activeLaps() {
      return laps.filter(l => selected.has(l.id));
    }

    // Reference lap driving the synchronized LEFT LIVE panel:
    // follows prioritized lap if selected, otherwise Vuelta 5 (BEST) if selected, otherwise Vuelta 6
    function referenceLap() {
      if (prioLap !== null && selected.has(prioLap)) {
        return laps.find(l => l.id === prioLap) || laps[0];
      }
      return activeLaps()[0] || laps[0];
    }

    // Sample tuple: [0:e, 1:x, 2:z, 3:th, 4:br, 5:sp, 6:d, 7:rpm, 8:maxRpm, 9:gear, 10:steer, 11:ax, 12:az, 13..16:tTemps, 17..20:tSlip]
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

    function paintLiveInstruments(sample, now) {
      if (!sample) return;
      const throttle = sample[3], brake = sample[4], speed = sample[5];
      const rpm = sample[7], maxRpm = sample[8] || 9000, rawGear = sample[9], steerRaw = sample[10];
      const latG = sample[11] / 9.80665, lonG = sample[12] / 9.80665;
      const totG = Math.hypot(latG, lonG);

      const liveAnimate = playing && !scrubbing && !reduced.matches;
      gearDisplayState = LiveMath.gearDisplay(gearDisplayState, rawGear, now, liveAnimate);
      const gear = gearDisplayState.gear;
      const ratio = Math.max(0, Math.min(1, rpm / maxRpm));
      const keepShift = liveAnimate && shiftMemory.gear === gear && shiftMemory.active;
      revSweepState = LiveMath.revSweep(revSweepState, gear, ratio, now, liveAnimate);
      ledsWrap.classList.toggle('is-sweeping', revSweepState.active);
      const lights = LiveMath.revLights(revSweepState.ratio, gear, speed, keepShift && !revSweepState.active);
      shiftMemory = { gear, active: lights.shift };
      ledsWrap.classList.toggle('shift-alert', lights.shift);
      for (let i = 0; i < 16; i++) {
        const lvl = lights.levels[i];
        const str = lvl.toFixed(2);
        if (lastLedStr[i] !== str) {
          lastLedStr[i] = str;
          ledEls[i].classList.toggle('lit', lvl > 0);
          ledEls[i].style.setProperty('--led-strength', str);
        }
      }

      setText(dom.gear, gear === 0 ? 'R' : gear === 11 ? 'N' : String(gear));
      const hiRpm = ratio > 0.95 ? 'true' : 'false';
      if (dom.gear.dataset.highRpm !== hiRpm) dom.gear.dataset.highRpm = hiRpm;
      setText(dom.rpm, Math.round(rpm).toLocaleString('es-MX'));
      setText(dom.speed, String(Math.round(speed)));
      dom.rpmFill.style.transform = `scaleX(${ratio.toFixed(3)})`;

      // G-Force (locked tabular widths)
      setText(dom.gTotal, totG.toFixed(2) + ' G');
      setText(dom.gLat, (latG >= 0 ? '+' : '') + latG.toFixed(2) + ' G');
      setText(dom.gLon, (lonG >= 0 ? '+' : '') + lonG.toFixed(2) + ' G');
      const gScale = Math.max(2, totG);
      dom.gDot.style.transform = `translate(${(latG / gScale * 55).toFixed(1)}px, ${(-lonG / gScale * 55).toFixed(1)}px)`;

      // Steering + Pedals
      const steer = Math.max(-1, Math.min(1, steerRaw / 127));
      dom.steerWheel.style.transform = `rotate(${(steer * 135).toFixed(1)}deg)`;
      setText(dom.steerVal, Math.abs(steer) < 0.01
        ? 'Centrado · 0%'
        : `${steer < 0 ? 'Izq.' : 'Der.'} · ${Math.round(Math.abs(steer) * 100)}%`);
      dom.throttleBar.style.transform = `scaleX(${Math.max(0, Math.min(1, throttle / 100)).toFixed(3)})`;
      setText(dom.throttleVal, Math.round(throttle) + '%');
      dom.brakeBar.style.transform = `scaleX(${Math.max(0, Math.min(1, brake / 100)).toFixed(3)})`;
      setText(dom.brakeVal, Math.round(brake) + '%');

      // Tires
      for (let i = 0; i < 4; i++) {
        const temp = sample[13 + i];
        const slip = sample[17 + i];
        const hueStr = Math.max(0, Math.min(210, 210 - (temp - 40) / 100 * 210)).toFixed(0);
        const tObj = tireEls[i];
        if (lastTireHue[i] !== hueStr) {
          lastTireHue[i] = hueStr;
          tObj.tile.style.setProperty('--tire-color', `hsl(${hueStr} 75% 65%)`);
        }
        const slipFlag = slip > 1 ? 'true' : 'false';
        if (tObj.tile.dataset.slipping !== slipFlag) tObj.tile.dataset.slipping = slipFlag;
        setText(tObj.temp, Math.round(temp) + '°C');
        setText(tObj.slip, `Slip ${slip.toFixed(2)}`);
        tObj.bar.style.transform = `scaleX(${Math.min(1, slip / 2).toFixed(3)})`;
      }
    }

    function canSeekVideo(v) {
      return v && v.readyState >= 1 && v.seekable && v.seekable.length > 0 && v.seekable.end(0) > 0.5;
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

        if (canSeekVideo(v)) {
          const drift = Math.abs(v.currentTime - target);
          if ((forceSeek && drift > 0.02) || (!v.seeking && drift > 0.16)) {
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

    function setPlaying(next) {
      if (!next && playing) {
        // Freeze cleanly on the exact currently displayed video frame before pausing
        const refVid = vidMap.get(referenceLap().id);
        if (refVid && canSeekVideo(refVid) && !refVid.seeking) {
          const vt = refVid.currentTime;
          if (Number.isFinite(vt) && vt >= 0 && vt <= winDur) {
            elapsed = winStart + vt;
          }
        }
      }
      playing = next;
      playBtn.innerHTML = playing ? PAUSE_SVG : PLAY_SVG;
      playBtn.setAttribute('aria-label', playing ? 'Pausar comparación' : 'Reproducir comparación');
      syncVideos(next);
      paintAll();
    }

    function seekTo(nextElapsed, throttleVid = false) {
      elapsed = Math.max(winStart, Math.min(winEnd - 0.01, nextElapsed));
      timeSlider.value = elapsed.toFixed(2);
      const now = performance.now();
      if (!throttleVid || now - lastSeekSync > 28) {
        lastSeekSync = now;
        syncVideos(true);
      }
      paintAll();
    }

    function setScrubbing(active) {
      scrubbing = active;
      if (liveShell) liveShell.classList.toggle('is-scrubbing', active);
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

    // Cache canvas layout sizes via ResizeObserver (ZERO getBoundingClientRect calls inside animation loop!)
    const canvasSizeCache = new WeakMap();
    function measureCanvas(canvas) {
      const r = canvas.getBoundingClientRect();
      if (r.width >= 10 && r.height >= 10) {
        canvasSizeCache.set(canvas, { w: r.width, h: r.height });
      }
    }
    function setupCanvas(canvas) {
      let sz = canvasSizeCache.get(canvas);
      if (!sz) {
        measureCanvas(canvas);
        sz = canvasSizeCache.get(canvas);
      }
      if (!sz || sz.w < 10 || sz.h < 10) return null;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(sz.w * dpr);
      const h = Math.round(sz.h * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, sz.w, sz.h);
      return { ctx, w: sz.w, h: sz.h };
    }

    function drawMetricChart(canvas, colIdx) {
      const c = setupCanvas(canvas);
      if (!c) return;
      const { ctx, w, h } = c;
      const left = 24, right = w - 6, top = 5, bottom = h - 15;
      const cw = Math.max(1, right - left);
      const ch = Math.max(1, bottom - top);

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

      const px = left + ((elapsed - winStart) / winDur) * cw;
      ctx.strokeStyle = '#e3fff0cc';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px, top);
      ctx.lineTo(px, bottom);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#7489a2';
      ctx.textAlign = 'left';
      ctx.fillText('1:02.0', left, h - 3);
      ctx.textAlign = 'right';
      ctx.fillText('1:09.0', right, h - 3);
      ctx.textAlign = 'left';
    }

    function drawTrackMap() {
      const c = setupCanvas(mapCanvas);
      if (!c) return;
      const { ctx, w, h } = c;
      const scale = Math.min((w - 26) / (xmax - xmin || 1), (h - 26) / (zmax - zmin || 1)) * mapZoom;
      const pt = (x, z) => [w / 2 + (x - mapCenter[0]) * scale + mapPan[0], h / 2 - (z - mapCenter[1]) * scale + mapPan[1]];
      lastMapProj = { pt, w, h, scale };

      mapZoomEl.textContent = mapZoom.toFixed(1).replace('.0', '') + '×';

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

    function paintAll(now = performance.now()) {
      setText(clockEl, formatLapClock(elapsed));
      if (!scrubbing) timeSlider.value = elapsed.toFixed(2);

      const s4 = sampleAt(laps[0].samples, elapsed);
      const s5 = sampleAt(laps[1].samples, elapsed);
      if (s4) {
        setText(dom.th4, Math.round(s4[3]) + '%');
        setText(dom.br4, Math.round(s4[4]) + '%');
      }
      if (s5) {
        setText(dom.th5, Math.round(s5[3]) + '%');
        setText(dom.br5, Math.round(s5[4]) + '%');
      }

      const ref = referenceLap();
      const refSample = ref.id === 4 ? s4 : s5;
      setText(mapSpeedEl, refSample ? `${Math.round(refSample[5])} km/h` : '— km/h');

      // Synchronize LEFT LIVE Dashboard to the exact same frame & reference lap!
      paintLiveInstruments(refSample, now);

      drawMetricChart(throttleCanvas, 3);
      drawMetricChart(brakeCanvas, 4);
      drawTrackMap();
    }

    // ---- Interactive Controls ----
    playBtn.addEventListener('click', () => setPlaying(!playing));
    for (const [id, v] of vidMap.entries()) {
      if (!v) continue;
      v.addEventListener('click', () => setPlaying(!playing));
      v.addEventListener('loadedmetadata', () => {
        videoReady.add(id);
        syncVideos(true);
      });
      v.addEventListener('canplay', () => {
        videoReady.add(id);
        syncVideos(false);
      });
    }

    rateSelect.addEventListener('change', () => {
      rate = Number(rateSelect.value) || 1;
      syncVideos(false);
    });

    timeSlider.addEventListener('pointerdown', () => { setScrubbing(true); });
    timeSlider.addEventListener('input', () => {
      setScrubbing(true);
      seekTo(Number(timeSlider.value), true);
    });
    const endSliderScrub = () => {
      if (!scrubbing) return;
      setScrubbing(false);
      syncVideos(true);
    };
    timeSlider.addEventListener('pointerup', endSliderScrub);
    timeSlider.addEventListener('change', endSliderScrub);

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
        setScrubbing(true);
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
        setScrubbing(false);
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

    function refreshAllCanvasSizes() {
      measureCanvas(mapCanvas);
      measureCanvas(throttleCanvas);
      measureCanvas(brakeCanvas);
      paintAll();
    }
    perfState.onCanvasRefresh = refreshAllCanvasSizes;
    window.addEventListener('resize', refreshAllCanvasSizes, { passive: true });
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(entries => {
        for (const entry of entries) {
          const cr = entry.contentRect;
          if (cr.width >= 10 && cr.height >= 10) {
            canvasSizeCache.set(entry.target, { w: cr.width, h: cr.height });
          }
        }
        if (!perfState.slideTransitioning) paintAll();
      });
      ro.observe(mapCanvas);
      ro.observe(throttleCanvas);
      ro.observe(brakeCanvas);
    }

    // Automatically pause/resume videos when scrolling away from slides 0..1 so below-the-fold animations stay 120fps
    perfState.onVisibilityChange = visible => {
      if (!visible) {
        for (const v of vidMap.values()) {
          if (v && !v.paused) v.pause();
        }
      } else {
        lastTick = performance.now();
        syncVideos(true);
        paintAll();
      }
    };
    perfState.onTransitionEnd = () => {
      syncVideos(false);
      paintAll();
    };

    // Master clock synchronized across BOTH Left LIVE Dashboard & Right Dual Videos + Charts + Track Map
    let lastPaintAt = 0;
    function tick(now) {
      requestAnimationFrame(tick);
      const dt = Math.min(0.1, Math.max(0, (now - lastTick) / 1000));
      lastTick = now;
      if (document.hidden || !perfState.panelsVisible) return;
      // Pause canvas/DOM redraws completely during full-page section scrolls
      if (perfState.slideTransitioning) return;

      const minInterval = perfState.glidingHero ? 50 : 30;
      if (playing && !scrubbing) {
        if (now - lastPaintAt < minInterval) return;
        lastPaintAt = now;

        let wrapped = false;
        const refVid = vidMap.get(referenceLap().id);
        if (refVid && canSeekVideo(refVid) && !refVid.paused && !refVid.seeking) {
          if (refVid.ended || refVid.currentTime >= winDur - 0.04) {
            elapsed = winStart;
            wrapped = true;
          } else {
            elapsed = Math.max(winStart, Math.min(winEnd, winStart + refVid.currentTime));
          }
        } else {
          elapsed += dt * rate;
          if (elapsed >= winEnd) {
            elapsed = winStart + (elapsed - winEnd);
            wrapped = true;
          }
        }
        syncVideos(wrapped);
        paintAll(now);
      } else if (revSweepState?.active && now - lastPaintAt >= 30) {
        lastPaintAt = now;
        paintAll(now);
      }
    }

    updateLapVisibility();
    setPlaying(true);
    requestAnimationFrame(tick);
  }

  function bootShowcases() {
    fetch('assets/showcase-gr86.json')
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (!data) return;
        initUnifiedShowcase(data);
      })
      .catch(() => {});
  }

  // =========================================================================
  // DIRECT INSTALLER DOWNLOAD + MOTORSPORT THANK-YOU MODAL (ZERO GITHUB UI!)
  // =========================================================================
  function initDirectDownload() {
    const triggerBtn = document.getElementById('btn-direct-download');
    const modal = document.getElementById('download-modal');
    if (!triggerBtn || !modal) return;

    const statusEl = document.getElementById('dl-modal-status');
    const filenameEl = document.getElementById('dl-modal-filename');
    const filemetaEl = document.getElementById('dl-modal-filemeta');
    const statePillEl = document.getElementById('dl-modal-state-pill');
    const pulseEl = document.getElementById('dl-modal-pulse');
    const retryLink = document.getElementById('dl-modal-retry');

    const repo = cfg.githubRepo || 'Sebaxg86/VertexLab';
    const fallbackVersion = 'v' + String(cfg.desktopVersion || '0.2.13').replace(/^v/i, '');
    const fallbackName = cfg.installerFilename || `VertexLab-Setup-${fallbackVersion.replace(/^v/i, '')}.exe`;

    const installer = {
      url: (cfg.installerUrl || '').trim(),
      name: fallbackName,
      version: fallbackVersion,
      sizeLabel: '',
      ready: Boolean((cfg.installerUrl || '').trim())
    };

    function applyMetaToPage() {
      document.querySelectorAll('[data-text="desktop-version"]').forEach(el => {
        el.textContent = installer.version;
      });
      document.querySelectorAll('[data-text="installer-size"]').forEach(el => {
        el.textContent = installer.sizeLabel;
        el.hidden = !installer.sizeLabel;
      });
      if (filenameEl) filenameEl.textContent = installer.name;
      if (filemetaEl) {
        filemetaEl.textContent = installer.sizeLabel
          ? `${installer.version} · ${installer.sizeLabel} · Windows 10 / 11 (64-bit)`
          : `${installer.version} · Windows 10 / 11 (64-bit)`;
      }
      if (retryLink) {
        retryLink.href = installer.url || cfg.releasesUrl || `https://github.com/${repo}/releases`;
      }
    }

    function pickExeAsset(release) {
      if (!release || !Array.isArray(release.assets)) return null;
      return release.assets.find(a => /\.exe$/i.test(a.name || '')) || null;
    }

    // Auto-discover the latest .exe installer directly from GitHub Releases API (so future versions work automatically!)
    let discoveryPromise = null;
    function discoverLatestInstaller() {
      if (installer.ready) return Promise.resolve(installer);
      if (discoveryPromise) return discoveryPromise;

      const applyRelease = (rel, asset) => {
        installer.url = asset.browser_download_url;
        installer.name = asset.name || fallbackName;
        installer.version = rel.tag_name || fallbackVersion;
        installer.sizeLabel = asset.size ? `${(asset.size / 1048576).toFixed(1)} MB` : '';
        installer.ready = true;
        applyMetaToPage();
        return installer;
      };

      discoveryPromise = fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
        headers: { Accept: 'application/vnd.github+json' }
      })
        .then(r => r.ok ? r.json() : null)
        .then(rel => {
          const asset = pickExeAsset(rel);
          if (asset) return applyRelease(rel, asset);
          return fetch(`https://api.github.com/repos/${repo}/releases?per_page=6`, {
            headers: { Accept: 'application/vnd.github+json' }
          })
            .then(r => r.ok ? r.json() : [])
            .then(list => {
              if (Array.isArray(list)) {
                for (const item of list) {
                  const found = pickExeAsset(item);
                  if (found) return applyRelease(item, found);
                }
              }
              return installer;
            });
        })
        .catch(() => installer);

      return discoveryPromise;
    }

    function fireDirectDownload(url, filename) {
      if (!url) return false;
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || '';
      a.rel = 'noopener noreferrer';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => a.remove(), 250);
      return true;
    }

    let startTimer = 0;
    function openModal() {
      clearTimeout(startTimer);
      modal.hidden = false;
      modal.classList.remove('is-open', 'is-started', 'is-pending-release');
      perfState.modalOpen = true;
      applyMetaToPage();
      if (statusEl) statusEl.textContent = 'Tu descarga comenzará en un instante…';
      if (statePillEl) statePillEl.textContent = 'PREPARANDO';
      if (pulseEl) pulseEl.textContent = '↓';

      requestAnimationFrame(() => modal.classList.add('is-open'));

      discoverLatestInstaller().then(info => {
        if (modal.hidden) return;
        applyMetaToPage();
        startTimer = setTimeout(() => {
          if (modal.hidden) return;
          if (info.url) {
            fireDirectDownload(info.url, info.name);
            modal.classList.add('is-started');
            if (statusEl) statusEl.textContent = 'Descarga iniciada — revisa tu carpeta de Descargas.';
            if (statePillEl) statePillEl.textContent = 'DESCARGANDO ✓';
            if (pulseEl) pulseEl.textContent = '✓';
          } else {
            modal.classList.add('is-pending-release');
            if (statusEl) {
              statusEl.textContent = 'Instalador listo para vincular: sube el .exe a un Release en GitHub (o pega su URL en config.js) y se descargará directo aquí.';
            }
            if (statePillEl) statePillEl.textContent = 'PENDIENTE .EXE';
            if (pulseEl) pulseEl.textContent = '!';
          }
        }, 650);
      });
    }

    function closeModal() {
      clearTimeout(startTimer);
      modal.classList.remove('is-open');
      perfState.modalOpen = false;
      setTimeout(() => {
        if (!perfState.modalOpen) modal.hidden = true;
      }, 240);
    }

    triggerBtn.addEventListener('click', openModal);
    modal.querySelectorAll('[data-close-modal]').forEach(el => {
      el.addEventListener('click', closeModal);
    });
    if (retryLink) {
      retryLink.addEventListener('click', e => {
        if (installer.url) {
          e.preventDefault();
          fireDirectDownload(installer.url, installer.name);
        } else {
          retryLink.target = '_blank';
          retryLink.rel = 'noopener noreferrer';
        }
      });
    }
    window.addEventListener('keydown', e => {
      if (perfState.modalOpen && e.key === 'Escape') {
        e.preventDefault();
        closeModal();
      }
    });

    applyMetaToPage();
    discoverLatestInstaller();
  }

  initTopOnReload();
  bindConfig();
  initMobileNav();
  initHeroScroll();
  initHeroEntrance();
  initReveal();
  initDirectDownload();
  bootShowcases();
})();
