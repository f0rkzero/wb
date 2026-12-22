(function () {
  if (window.location.hash === '#home' && window.history && window.history.replaceState) {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }
  var LOADER_SCRIPT = 'loadstring(game:HttpGet("https://moondiety.com/loader"))()';

  var toastEl = document.getElementById('toast');
  var toastTimer = null;

  function showToast(msg, isError) {
    if (!toastEl) return;
    var textEl = toastEl.querySelector('.toast-text');
    var iconEl = toastEl.querySelector('.toast-icon');
    if (textEl) textEl.textContent = msg;
    if (iconEl) {
      iconEl.className = isError
        ? 'toast-icon fas fa-circle-exclamation toast-icon-error'
        : 'toast-icon fas fa-check-circle toast-icon-success';
    }
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('show');
    }, 2600);
  }

  window.showToast = showToast;

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
  }

  function copyString(text, onDone) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(onDone).catch(function () {
        fallbackCopy(text);
        onDone();
      });
    } else {
      fallbackCopy(text);
      onDone();
    }
  }

  var navbar = document.getElementById('navbar');

  function updateScrollUI() {
    var scrollY = window.scrollY || window.pageYOffset || 0;
    if (navbar) navbar.classList.toggle('scrolled', scrollY > 18);
  }

  window.addEventListener('scroll', updateScrollUI, { passive: true });
  updateScrollUI();

  var navLinksBox = document.querySelector('.nav-links');
  if (navLinksBox) {
    var navPill = document.createElement('span');
    navPill.className = 'nav-indicator';
    navPill.setAttribute('aria-hidden', 'true');
    navLinksBox.insertBefore(navPill, navLinksBox.firstChild);

    var navLinks = Array.prototype.slice.call(navLinksBox.querySelectorAll('.nav-link'));
    var activeNavLink = navLinksBox.querySelector('.nav-link.active');

    function moveNavIndicator(target) {
      if (!target || window.innerWidth <= 1024) {
        navPill.style.opacity = '0';
        return;
      }
      navPill.style.width = target.offsetWidth + 'px';
      navPill.style.transform = 'translateX(' + target.offsetLeft + 'px)';
      navPill.style.opacity = '1';
    }

    navLinks.forEach(function (link) {
      link.addEventListener('mouseenter', function () {
        moveNavIndicator(link);
      });
    });

    navLinksBox.addEventListener('mouseleave', function () {
      moveNavIndicator(activeNavLink);
    });

    window.addEventListener('resize', function () {
      moveNavIndicator(activeNavLink);
    }, { passive: true });

    requestAnimationFrame(function () {
      moveNavIndicator(activeNavLink);
    });
  }

  function defaultAvatar(u) {
    var uid = u && (u.discordId || u.id);
    if (uid && /^\d+$/.test(String(uid))) {
      try {
        return 'https://cdn.discordapp.com/embed/avatars/' + Number((BigInt(String(uid)) >> 22n) % 6n) + '.png';
      } catch (e) {}
    }
    return '/media/logo.png';
  }

  function resolveAvatar(u, size) {
    var a = u && (u.avatar_url || u.avatarUrl || u.avatar);
    if (!a) return defaultAvatar(u);
    if (/^https?:\/\//.test(a) || a.charAt(0) === '/') return a;
    if (u.id || u.discordId) {
      return 'https://cdn.discordapp.com/avatars/' + (u.id || u.discordId) + '/' + a + '.png?size=' + (size || 64);
    }
    return defaultAvatar(u);
  }

  function bindAvatarFallback(img, u) {
    var def = defaultAvatar(u);
    img.onerror = function () {
      if (img.src !== def && def !== '/media/logo.png') {
        img.onerror = function () {
          img.onerror = null;
          img.src = '/media/logo.png';
        };
        img.src = def;
        return;
      }
      img.onerror = null;
      img.src = '/media/logo.png';
    };
  }

  function initNavAccount() {
    var btn = document.getElementById('nav-account-btn');
    var avBox = document.getElementById('nav-acc-avatar');
    var lbl = document.getElementById('nav-acc-label');
    if (!btn || !avBox || !lbl) return;

    function renderNavAccount(user) {
      while (avBox.firstChild) avBox.removeChild(avBox.firstChild);
      if (user && (user.username || user.name || user.global_name || user.avatar)) {
        var name = user.username || user.name || user.global_name || 'Dashboard';
        btn.classList.add('is-signed-in');
        btn.setAttribute('title', 'Dashboard (' + name + ')');
        var img = document.createElement('img');
        img.src = resolveAvatar(user, 64);
        img.alt = name;
        bindAvatarFallback(img, user);
        var dot = document.createElement('span');
        dot.className = 'nav-acc-dot';
        avBox.appendChild(img);
        avBox.appendChild(dot);
        lbl.textContent = 'Dashboard';
      } else {
        btn.classList.remove('is-signed-in');
        btn.removeAttribute('title');
        var ic = document.createElement('i');
        ic.className = 'fas fa-user';
        avBox.appendChild(ic);
        lbl.textContent = 'Dashboard';
      }
    }

    window.renderNavAccount = renderNavAccount;

    var host = window.location.hostname;
    var isLocal = host === '127.0.0.1' || host === 'localhost';
    var hasSession = document.cookie.indexOf('mv_in=1') !== -1;
    try {
      if (isLocal && new URLSearchParams(window.location.search).get('preview_pfp') === '1') {
        renderNavAccount({ username: 'zer0to8', avatar: '/media/zer0to8.png' });
        return;
      }
      if (!hasSession) {
        sessionStorage.removeItem('md_nav_user');
        return;
      }
      var raw = sessionStorage.getItem('md_nav_user');
      if (raw) {
        var cached = JSON.parse(raw);
        if (cached && cached.ts && Date.now() - cached.ts < 1800000) {
          renderNavAccount(cached);
          return;
        }
      }
    } catch (e) {}

    if (isLocal || !hasSession) return;

    fetch('https://api.moondiety.com/api/me', { credentials: 'include' })
      .then(function (r) {
        if (r.status === 401) {
          try { sessionStorage.removeItem('md_nav_user'); } catch (e) {}
          renderNavAccount(null);
          return null;
        }
        return r.ok ? r.json() : null;
      })
      .then(function (data) {
        if (!data) return;
        var u = data.user || data;
        var summary = {
          ts: Date.now(),
          username: u.username || u.name || u.global_name || 'Dashboard',
          avatar: resolveAvatar(u),
          id: u.id || u.discordId || ''
        };
        try { sessionStorage.setItem('md_nav_user', JSON.stringify(summary)); } catch (e) {}
        renderNavAccount(summary);
      })
      .catch(function () {});
  }

  initNavAccount();

  function initParticleLogo() {
    var canvas = document.getElementById('moondiety-particles');
    var section = document.getElementById('prefooter-cta');
    var anchor = document.getElementById('prefooter-logo-anchor');
    if (!canvas || !canvas.getContext || !section || !anchor) return;
    var ctx = canvas.getContext('2d');
    var particles = [];
    var embers = [];
    var cssW = 800;
    var cssH = 440;
    var cx = 400;
    var cy = 150;
    var glyphSize = 108;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var pointer = { x: 0, y: 0, vx: 0, vy: 0, active: false, lastX: 0, lastY: 0 };
    var blastTimer = 0;
    var isVisible = false;
    var rafId = 0;
    var loadedImg = null;
    var resizeTimer = null;
    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function measureStage() {
      var sRect = section.getBoundingClientRect();
      var aRect = anchor.getBoundingClientRect();
      cssW = Math.max(300, Math.round(sRect.width));
      cssH = Math.max(260, Math.round(sRect.height));
      cx = aRect.left - sRect.left + aRect.width * 0.5;
      cy = aRect.top - sRect.top + aRect.height * 0.5;
      glyphSize = cssW < 540 ? 86 : 108;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function buildParticles(img, preservePos) {
      measureStage();
      var off = document.createElement('canvas');
      off.width = glyphSize;
      off.height = glyphSize;
      var octx = off.getContext('2d');
      octx.drawImage(img, 0, 0, glyphSize, glyphSize);

      var data = octx.getImageData(0, 0, glyphSize, glyphSize).data;
      particles = [];
      var step = 2;
      var half = glyphSize * 0.5;
      for (var y = 0; y < glyphSize; y += step) {
        for (var x = 0; x < glyphSize; x += step) {
          var idx = (y * glyphSize + x) * 4;
          var a = data[idx + 3];
          if (a < 72) continue;
          var r = data[idx];
          var g = data[idx + 1];
          var b = data[idx + 2];
          var shade = (x + y) / glyphSize;
          var color;
          if (shade < 0.72) {
            color = 'rgb(' + Math.min(255, r + 42) + ',' + Math.min(255, g + 125) + ',' + Math.min(255, b + 145) + ')';
          } else if (shade > 1.28) {
            color = 'rgb(' + Math.max(190, r - 18) + ',' + Math.max(16, g - 6) + ',' + Math.max(60, b - 10) + ')';
          } else {
            color = 'rgb(' + Math.max(235, r) + ',' + Math.max(30, g) + ',' + Math.max(88, b) + ')';
          }
          var ox = x - half;
          var oy = y - half;
          var ang = Math.random() * Math.PI * 2;
          var dist = reducedMotion || preservePos ? 0 : 48 + Math.random() * 140;
          particles.push({
            ox: ox,
            oy: oy,
            x: cx + ox + Math.cos(ang) * dist,
            y: cy + oy + Math.sin(ang) * dist,
            vx: (Math.random() - 0.5) * 2.2,
            vy: (Math.random() - 0.5) * 2.2,
            r: 0.85 + Math.random() * 0.95,
            mass: 0.72 + Math.random() * 0.74,
            phase: Math.random() * Math.PI * 2,
            swirlSeed: Math.random() * 6.28,
            color: color
          });
        }
      }

      if (!embers.length && !reducedMotion) {
        for (var e = 0; e < 30; e++) {
          var ea = Math.random() * Math.PI * 2;
          var er = 68 + Math.random() * 150;
          embers.push({
            ang: ea,
            rad: er,
            speed: (Math.random() > 0.5 ? 1 : -1) * (0.002 + Math.random() * 0.004),
            r: 0.7 + Math.random() * 1.1,
            alpha: 0.16 + Math.random() * 0.28,
            wobble: Math.random() * Math.PI * 2
          });
        }
      }
      renderFrame(0);
    }

    function scatterBurst(originX, originY, forceScale) {
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        var dx = p.x - originX;
        var dy = p.y - originY;
        var dist = Math.hypot(dx, dy) || 1;
        var force = ((forceScale || 14) + Math.random() * 10) / p.mass;
        var tang = (Math.random() - 0.5) * 6;
        p.vx += (dx / dist) * force - (dy / dist) * tang * 0.35;
        p.vy += (dy / dist) * force + (dx / dist) * tang * 0.35;
      }
      blastTimer = 34;
    }

    function renderFrame(ts) {
      ctx.clearRect(0, 0, cssW, cssH);

      var glowAlpha = pointer.active ? 0.2 : 0.14;
      var glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, glyphSize * 1.5);
      glow.addColorStop(0, 'rgba(235, 30, 85, ' + glowAlpha + ')');
      glow.addColorStop(0.55, 'rgba(235, 30, 85, 0.045)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, glyphSize * 1.5, 0, Math.PI * 2);
      ctx.fill();

      var t = (ts || 0) * 0.002;
      if (!reducedMotion) {
        for (var k = 0; k < embers.length; k++) {
          var em = embers[k];
          em.ang += em.speed;
          var ex = cx + Math.cos(em.ang) * (em.rad + Math.sin(t + em.wobble) * 14);
          var ey = cy + Math.sin(em.ang) * (em.rad * 0.72 + Math.cos(t + em.wobble) * 10);
          ctx.globalAlpha = em.alpha * (0.7 + 0.3 * Math.sin(t * 1.6 + em.wobble));
          ctx.fillStyle = '#ff4d7d';
          ctx.beginPath();
          ctx.arc(ex, ey, em.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (blastTimer > 0) blastTimer--;
      var hoverNearCenter = pointer.active && Math.hypot(pointer.x - cx, pointer.y - cy) < 88;
      var pushRadius = cssW < 540 ? 96 : 138;

      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        var tx = cx + p.ox;
        var ty = cy + p.oy;

        if (!reducedMotion) {
          if (pointer.active) {
            var dx = p.x - pointer.x;
            var dy = p.y - pointer.y;
            var d = Math.hypot(dx, dy) || 1;
            if (d < pushRadius) {
              var falloff = (pushRadius - d) / pushRadius;
              var push = falloff * falloff * (7.6 / p.mass);
              var curl = Math.sin(p.swirlSeed + t * 2.4) * 1.8 * falloff;
              p.vx += (dx / d) * push - (dy / d) * curl + pointer.vx * 0.11 * falloff;
              p.vy += (dy / d) * push + (dx / d) * curl + pointer.vy * 0.11 * falloff;
            }
            if (hoverNearCenter) {
              var cdx = p.x - cx;
              var cdy = p.y - cy;
              var cd = Math.hypot(cdx, cdy) || 1;
              var drift = (0.72 / p.mass);
              p.vx += (cdx / cd) * drift + Math.sin(p.y * 0.032 + t * 2.8 + p.phase) * 0.85;
              p.vy += (cdy / cd) * drift + Math.cos(p.x * 0.032 + t * 2.8 + p.phase) * 0.85;
            }
          }

          var pull = (hoverNearCenter || blastTimer > 0) ? (0.011 / p.mass) : (0.072 / p.mass);
          p.vx += (tx - p.x) * pull;
          p.vy += (ty - p.y) * pull;
          if (!pointer.active && blastTimer === 0) {
            p.vx += Math.cos(t * 1.2 + p.phase) * 0.02;
            p.vy += Math.sin(t * 1.2 + p.phase) * 0.02;
          }
          p.vx *= 0.86;
          p.vy *= 0.86;
          p.x += p.vx;
          p.y += p.vy;
        }

        var speed = Math.hypot(p.vx, p.vy);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.min(1, 0.8 + speed * 0.045);

        if (speed > 2.2) {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.r * 1.1;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x - p.vx * 1.4, p.y - p.vy * 1.4);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      pointer.vx *= 0.72;
      pointer.vy *= 0.72;
    }

    function tick(ts) {
      if (!isVisible) {
        rafId = 0;
        return;
      }
      renderFrame(ts);
      rafId = requestAnimationFrame(tick);
    }

    function ensureLoop() {
      if (!rafId && isVisible && !reducedMotion) {
        rafId = requestAnimationFrame(tick);
      }
    }

    section.addEventListener('pointermove', function (e) {
      var r = section.getBoundingClientRect();
      var nx = e.clientX - r.left;
      var ny = e.clientY - r.top;
      if (pointer.active) {
        pointer.vx = Math.max(-24, Math.min(24, nx - pointer.lastX));
        pointer.vy = Math.max(-24, Math.min(24, ny - pointer.lastY));
      }
      pointer.lastX = nx;
      pointer.lastY = ny;
      pointer.x = nx;
      pointer.y = ny;
      pointer.active = true;
      ensureLoop();
    });

    section.addEventListener('pointerleave', function () {
      pointer.active = false;
      pointer.vx = 0;
      pointer.vy = 0;
    });

    section.addEventListener('pointerdown', function (e) {
      if (e.target && e.target.closest && e.target.closest('a, button')) return;
      var r = section.getBoundingClientRect();
      var ox = e.clientX - r.left;
      var oy = e.clientY - r.top;
      if (Math.hypot(ox - cx, oy - cy) < 160) {
        scatterBurst(ox, oy, 15);
        ensureLoop();
      }
    });

    window.addEventListener('resize', function () {
      if (!loadedImg) return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        buildParticles(loadedImg, true);
      }, 120);
    }, { passive: true });

    var logoImg = new Image();
    logoImg.onload = function () {
      loadedImg = logoImg;
      buildParticles(logoImg, false);
      if ('IntersectionObserver' in window) {
        var obs = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            isVisible = entry.isIntersecting;
            if (isVisible) ensureLoop();
          });
        }, { threshold: 0.05 });
        obs.observe(section);
      } else {
        isVisible = true;
        ensureLoop();
      }
    };
    logoImg.src = '/media/logo.png';
  }

  initParticleLogo();

  var hamburger = document.getElementById('hamburger');
  var mobileMenu = document.getElementById('mobile-menu');
  var mobileOverlay = document.getElementById('mobile-overlay');
  var mobileClose = document.getElementById('mobile-close');

  function setDrawerOpen(open) {
    if (!mobileMenu || !hamburger) return;
    hamburger.classList.toggle('open', open);
    hamburger.setAttribute('aria-expanded', open ? 'true' : 'false');
    mobileMenu.classList.toggle('open', open);
    mobileMenu.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (mobileOverlay) mobileOverlay.classList.toggle('show', open);
    document.body.style.overflow = open ? 'hidden' : '';
  }

  if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', function () {
      setDrawerOpen(!mobileMenu.classList.contains('open'));
    });
    if (mobileClose) mobileClose.addEventListener('click', function () { setDrawerOpen(false); });
    if (mobileOverlay) mobileOverlay.addEventListener('click', function () { setDrawerOpen(false); });
    mobileMenu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () { setDrawerOpen(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mobileMenu.classList.contains('open')) setDrawerOpen(false);
    });
  }

  function triggerLoaderCopy(btn) {
    copyString(LOADER_SCRIPT, function () {
      showToast('Loader copied');
      if (btn) {
        var label = btn.querySelector('span');
        var prev = label ? label.textContent : '';
        btn.classList.add('copied');
        if (label) label.textContent = 'Copied';
        setTimeout(function () {
          btn.classList.remove('copied');
          if (label) label.textContent = prev || 'Copy script';
        }, 1700);
      }
      var cmdBar = document.getElementById('scripts');
      if (cmdBar) {
        cmdBar.classList.add('copied');
        setTimeout(function () { cmdBar.classList.remove('copied'); }, 1700);
      }
    });
  }

  window.copyLoaderScript = triggerLoaderCopy;

  document.querySelectorAll('[data-copy-loader], #copy-script').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      triggerLoaderCopy(btn);
    });
  });

  var cmdBar = document.getElementById('scripts');
  if (cmdBar) {
    cmdBar.addEventListener('pointermove', function (e) {
      var rect = cmdBar.getBoundingClientRect();
      cmdBar.style.setProperty('--mx', (e.clientX - rect.left) + 'px');
      cmdBar.style.setProperty('--my', (e.clientY - rect.top) + 'px');
    });
    cmdBar.addEventListener('click', function () {
      triggerLoaderCopy(document.getElementById('copy-script'));
    });
    cmdBar.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerLoaderCopy(document.getElementById('copy-script'));
      }
    });
  }

  document.querySelectorAll('[data-copy-url]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var val = btn.getAttribute('data-copy-url') || '';
      copyString(val, function () {
        var prev = btn.textContent;
        btn.textContent = 'Copied';
        showToast('Copied ' + val);
        setTimeout(function () { btn.textContent = prev; }, 1400);
      });
    });
  });

  document.querySelectorAll('.js-year').forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  document.querySelectorAll('.preview-shell').forEach(function (card) {
    card.addEventListener('pointermove', function (e) {
      var rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - rect.left) + 'px');
      card.style.setProperty('--my', (e.clientY - rect.top) + 'px');
    });
  });

  var wmStage = document.querySelector('.footer-watermark-stage');
  if (wmStage) {
    wmStage.addEventListener('pointermove', function (e) {
      var rect = wmStage.getBoundingClientRect();
      wmStage.style.setProperty('--fx', (e.clientX - rect.left) + 'px');
      wmStage.style.setProperty('--fy', (e.clientY - rect.top) + 'px');
    });
  }

  var THEME_KEYS = ['crimson', 'midnight', 'cyberpunk', 'aurora', 'sakura', 'forest', 'sunset', 'ocean', 'lavender', 'obsidian'];
  var V2_THEMES = {
    crimson: { name: 'Crimson', bg: '#17080c', surface: '#1f0a10', card: '#2c1018', cardHi: '#36141e', pill: '#18090d', accent: '#eb1e55', accent2: '#ff315b', glow: 'rgba(235, 30, 85, 0.38)' },
    midnight: { name: 'Midnight', bg: '#090c14', surface: '#0e1320', card: '#141b2d', cardHi: '#1a233a', pill: '#0c101b', accent: '#6366f1', accent2: '#818cf8', glow: 'rgba(99, 102, 241, 0.34)' },
    cyberpunk: { name: 'Cyberpunk', bg: '#120817', surface: '#190c21', card: '#231230', cardHi: '#2e183f', pill: '#14091b', accent: '#ec4899', accent2: '#22d3ee', glow: 'rgba(236, 72, 153, 0.34)' },
    aurora: { name: 'Aurora', bg: '#061311', surface: '#0a1c19', card: '#102723', cardHi: '#15342e', pill: '#081714', accent: '#10b981', accent2: '#34d399', glow: 'rgba(16, 185, 129, 0.32)' },
    sakura: { name: 'Sakura', bg: '#170c12', surface: '#201019', card: '#2b1622', cardHi: '#371d2c', pill: '#190d14', accent: '#f472b6', accent2: '#f9a8d4', glow: 'rgba(244, 114, 182, 0.32)' },
    forest: { name: 'Forest', bg: '#08120c', surface: '#0d1b12', card: '#14261a', cardHi: '#1b3223', pill: '#0a150e', accent: '#22c55e', accent2: '#4ade80', glow: 'rgba(34, 197, 94, 0.3)' },
    sunset: { name: 'Sunset', bg: '#160d07', surface: '#21130b', card: '#2e1b0f', cardHi: '#3b2214', pill: '#1a1009', accent: '#f97316', accent2: '#fb923c', glow: 'rgba(249, 115, 22, 0.34)' },
    ocean: { name: 'Ocean', bg: '#061117', surface: '#0a1922', card: '#102431', cardHi: '#152f40', pill: '#08141c', accent: '#06b6d4', accent2: '#38bdf8', glow: 'rgba(6, 182, 212, 0.32)' },
    lavender: { name: 'Lavender', bg: '#100c18', surface: '#171224', card: '#211932', cardHi: '#2a2040', pill: '#130e1e', accent: '#a855f7', accent2: '#c084fc', glow: 'rgba(168, 85, 247, 0.34)' },
    obsidian: { name: 'Obsidian', bg: '#0a0a0c', surface: '#111115', card: '#18181d', cardHi: '#222229', pill: '#0d0d10', accent: '#d4d4d8', accent2: '#ffffff', glow: 'rgba(255, 255, 255, 0.16)' }
  };

  var PREVIEW_GAMES = {
    'throw-a-seed': {
      name: 'Throw a Seed',
      sub: 'THROW A SEED',
      desc: 'Auto detected in Roblox and works on Xeno and Solara too.',
      col1: 'Auto Throw & Farm',
      col2: 'Garden & Events',
      left: [
        { name: 'Auto Throw (+20 Perfect)', desc: 'Hits max distance automatically every cast', on: true },
        { name: 'Snipe Moonbeam Zone', desc: 'Targets golden Moonbeam multipliers', on: true },
        { name: 'Auto Cycle (Throw + Train)', desc: 'Alternates throwing and gym strength', on: false }
      ],
      right: [
        { name: 'Auto Place Best Plants', desc: 'Drops your strongest seeds onto open pads', on: true },
        { name: 'Auto Big Tom Boss', desc: 'Joins boss waves and grabs chest drops', on: false },
        { name: '3D Crop & Star ESP', desc: 'Highlights Moonbeams and Star Crystals', on: true }
      ]
    },
    'grow-a-garden': {
      name: 'Grow a Garden',
      sub: 'GROW A GARDEN',
      desc: 'Harvests mutated fruits, buys seeds, and claims event drops.',
      col1: 'Garden Farm',
      col2: 'Shop & Pets',
      left: [
        { name: 'Auto Harvest Selected Fruits', desc: 'Picks ripe fruits with mutation filters', on: true },
        { name: 'Auto Buy Selected Seeds', desc: 'Restocks seeds and gear automatically', on: true },
        { name: 'Auto Grow Beanstalk', desc: 'Feeds the event beanstalk automatically', on: false }
      ],
      right: [
        { name: 'Auto Hatch & Place Eggs', desc: 'Opens egg slots and equips best pets', on: true },
        { name: 'Steal Best Fruit', desc: 'Warps to the highest value crops nearby', on: false },
        { name: 'Teleport Event Up & Down', desc: 'Quick warps between cloud and garden', on: true }
      ]
    },
    'murder-mystery-2': {
      name: 'Murder Mystery 2',
      sub: 'MURDER MYSTERY 2',
      desc: 'Role reveal ESP, auto grab dropped gun, silent aim, and coin farm.',
      col1: 'Roles & Combat',
      col2: 'Farm & Visuals',
      left: [
        { name: 'Insta Auto Get Gun', desc: 'Grabs the sheriff gun the second it drops', on: true },
        { name: 'Auto Avoid Murderer', desc: 'Keeps safe distance from the knife holder', on: true },
        { name: 'Silent Aim (Gun & Knife)', desc: 'Hits targets cleanly inside your FOV circle', on: false }
      ],
      right: [
        { name: 'Coin Auto Farm V2', desc: 'Collects coins safely until your bag is full', on: true },
        { name: 'Role Reveal Chams & Boxes', desc: 'Colors Murderer red and Sheriff blue', on: true },
        { name: 'Unlock All Weapon Skins', desc: 'Client skin changer with saved loadouts', on: false }
      ]
    },
    'dead-rails': {
      name: 'Dead Rails',
      sub: 'DEAD RAILS',
      desc: 'Full Bonds farm, gun & melee auras, train teleports, and item ESP.',
      col1: 'Bonds & Survival',
      col2: 'Auras & World',
      left: [
        { name: 'Auto Bonds', desc: 'Sweeps towns and vaults for Bonds fast', on: true },
        { name: 'Auto Heal & Revive', desc: 'Heals automatically when health gets low and revives fast', on: true },
        { name: 'Auto Open Crates & Store', desc: 'Loots supply drops straight into your sack', on: true }
      ],
      right: [
        { name: 'Gun Aura & Fast Fire', desc: 'Fires accurately with zero recoil or spread', on: true },
        { name: 'Ore, Train & Unicorn ESP', desc: 'Shows rare spawns and structures through walls', on: true },
        { name: 'Auto Win', desc: 'Rides safely to the final outpost bridge', on: false }
      ]
    },
    '99-nights-in-the-forest': {
      name: '99 Nights in the Forest',
      sub: '99 NIGHTS IN THE FOREST',
      desc: 'Kill & Chop auras, smart campfire fueling, stronghold raid, and bring items.',
      col1: 'Survival & Camp',
      col2: 'Auras & Bring',
      left: [
        { name: 'Auto Day Farm', desc: 'Runs safe day cycles while avoiding threats', on: true },
        { name: 'Smart Campfire Fueling', desc: 'Keeps fire stoked automatically every night', on: true },
        { name: 'Auto Raid Stronghold', desc: 'Clears waves and grabs stronghold rewards', on: false }
      ],
      right: [
        { name: 'Kill & Chop Aura', desc: 'Swings at nearby mobs and trees automatically', on: true },
        { name: '100% Instant Catch & Tame', desc: 'Skips fishing and animal taming wait times', on: true },
        { name: 'Fuel, Chest & Child ESP', desc: 'Marks lost children and loot across the forest', on: true }
      ]
    },
    'universal-hub': {
      name: 'Universal Hub',
      sub: 'UNIVERSAL',
      desc: 'Works in any Roblox game and supports Xeno and Solara too.',
      col1: 'Combat & Movement',
      col2: 'Visuals & Bots',
      left: [
        { name: 'Cam Lock & Silent Aim', desc: 'Smooth targeting with Wall & Team Checks', on: true },
        { name: 'Bunny Hop & Wall Climb', desc: 'Spider climb, double jump, and fly speed', on: true },
        { name: 'Anti Fling & Bypass Adonis', desc: 'Protects your character from trolls and kicks', on: true }
      ],
      right: [
        { name: '3D Corner Box & Chams', desc: 'Crisp boxes, skeleton lines, and mini radar', on: true },
        { name: 'Spawn Follower Bots', desc: 'Summon orbit bots and copy any outfit', on: false },
        { name: 'Copy Target Avatar', desc: 'Clones any player look and dance emotes', on: false }
      ]
    }
  };

  var studio = document.getElementById('v2-studio');
  if (studio) {
    var activeThemeIdx = 0;
    var themeNameEl = document.getElementById('theme-active-name');
    var themeCycleLabel = document.getElementById('v2-theme-cycle-label');
    var themeCycleBtn = document.getElementById('v2-theme-cycle-btn');
    var customAccentInput = document.getElementById('v2-custom-accent');
    var hubWindow = document.getElementById('v2-hub-window');
    var minBanner = document.getElementById('v2-min-banner');
    var miniToast = document.getElementById('v2-mini-toast');
    var miniToastTitle = document.getElementById('v2-mini-toast-title');
    var miniToastSub = document.getElementById('v2-mini-toast-sub');
    var miniToastTimer = null;
    var soundToggle = document.getElementById('v2-sound-toggle');
    var audioCtx = null;

    function playClickTone() {
      if (soundToggle && !soundToggle.classList.contains('on')) return;
      try {
        var Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        if (!audioCtx) audioCtx = new Ctx();
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(640, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(320, audioCtx.currentTime + 0.045);
        gain.gain.setValueAtTime(0.035, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.05);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.055);
      } catch (e) {}
    }

    function showMiniToast(title, sub) {
      if (!miniToast || !miniToastTitle || !miniToastSub) return;
      miniToastTitle.textContent = title;
      miniToastSub.textContent = sub;
      miniToast.hidden = false;
      clearTimeout(miniToastTimer);
      miniToastTimer = setTimeout(function () {
        miniToast.hidden = true;
      }, 2100);
    }

    function hexToRgb(hex) {
      var clean = String(hex || '').replace('#', '');
      if (clean.length === 3) clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
      var num = parseInt(clean, 16);
      if (isNaN(num)) return { r: 235, g: 30, b: 85 };
      return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
    }

    function mixDark(rgb, factor) {
      var r = Math.round(rgb.r * factor);
      var g = Math.round(rgb.g * factor);
      var b = Math.round(rgb.b * factor);
      return 'rgb(' + r + ', ' + g + ', ' + b + ')';
    }

    function applyCustomAccent(hex) {
      var rgb = hexToRgb(hex);
      studio.style.setProperty('--v2-bg', mixDark(rgb, 0.09));
      studio.style.setProperty('--v2-surface', mixDark(rgb, 0.13));
      studio.style.setProperty('--v2-card', mixDark(rgb, 0.18));
      studio.style.setProperty('--v2-card-hi', mixDark(rgb, 0.23));
      studio.style.setProperty('--v2-pill', mixDark(rgb, 0.095));
      studio.style.setProperty('--v2-accent', hex);
      studio.style.setProperty('--v2-accent-2', 'rgba(' + Math.min(255, rgb.r + 36) + ',' + Math.min(255, rgb.g + 36) + ',' + Math.min(255, rgb.b + 36) + ', 1)');
      studio.style.setProperty('--v2-accent-glow', 'rgba(' + rgb.r + ', ' + rgb.g + ', ' + rgb.b + ', 0.36)');
      document.querySelectorAll('[data-v2-theme]').forEach(function (b) {
        b.classList.remove('active');
      });
      if (themeNameEl) themeNameEl.textContent = 'Custom (' + hex.toUpperCase() + ')';
      if (themeCycleLabel) themeCycleLabel.textContent = 'Custom';
    }

    function applyV2Theme(key) {
      var t = V2_THEMES[key];
      if (!t) return;
      activeThemeIdx = Math.max(0, THEME_KEYS.indexOf(key));
      studio.style.setProperty('--v2-bg', t.bg);
      studio.style.setProperty('--v2-surface', t.surface);
      studio.style.setProperty('--v2-card', t.card);
      studio.style.setProperty('--v2-card-hi', t.cardHi);
      studio.style.setProperty('--v2-pill', t.pill);
      studio.style.setProperty('--v2-accent', t.accent);
      studio.style.setProperty('--v2-accent-2', t.accent2);
      studio.style.setProperty('--v2-accent-glow', t.glow);
      if (customAccentInput) customAccentInput.value = t.accent;
      document.querySelectorAll('[data-v2-theme]').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-v2-theme') === key);
      });
      if (themeNameEl) themeNameEl.textContent = t.name;
      if (themeCycleLabel) themeCycleLabel.textContent = t.name;
      playClickTone();
      showMiniToast('Theme changed', t.name);
    }

    document.querySelectorAll('[data-v2-theme]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyV2Theme(btn.getAttribute('data-v2-theme'));
      });
    });

    if (customAccentInput) {
      customAccentInput.addEventListener('input', function () {
        applyCustomAccent(customAccentInput.value);
      });
    }

    if (themeCycleBtn) {
      themeCycleBtn.addEventListener('click', function () {
        var nextKey = THEME_KEYS[(activeThemeIdx + 1) % THEME_KEYS.length];
        applyV2Theme(nextKey);
      });
    }

    function switchStudioView(viewName) {
      document.querySelectorAll('[data-studio-view]').forEach(function (tab) {
        var active = tab.getAttribute('data-studio-view') === viewName;
        tab.classList.toggle('active', active);
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      document.querySelectorAll('[data-studio-panel]').forEach(function (panel) {
        panel.hidden = panel.getAttribute('data-studio-panel') !== viewName;
      });
      if (viewName === 'hub') {
        if (hubWindow) hubWindow.hidden = false;
        if (minBanner) minBanner.hidden = true;
      }
      playClickTone();
    }

    document.querySelectorAll('[data-studio-view]').forEach(function (tab) {
      tab.addEventListener('click', function () {
        switchStudioView(tab.getAttribute('data-studio-view'));
      });
    });

    var islandBtn = document.getElementById('v2-island-trigger');
    var islandPopover = document.getElementById('v2-island-popover');
    if (islandBtn && islandPopover) {
      islandBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var nextOpen = islandPopover.hidden;
        islandPopover.hidden = !nextOpen;
        islandBtn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
        playClickTone();
      });
      document.addEventListener('click', function (e) {
        if (!islandPopover.hidden && !islandPopover.contains(e.target) && !islandBtn.contains(e.target)) {
          islandPopover.hidden = true;
          islandBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }

    document.querySelectorAll('[data-open-switcher]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (islandPopover) islandPopover.hidden = true;
        if (islandBtn) islandBtn.setAttribute('aria-expanded', 'false');
        switchStudioView('switcher');
      });
    });

    document.querySelectorAll('[data-open-hub]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (islandPopover) islandPopover.hidden = true;
        if (islandBtn) islandBtn.setAttribute('aria-expanded', 'false');
        switchStudioView('hub');
      });
    });

    function setHubMinimized(minimized) {
      if (!hubWindow || !minBanner) return;
      hubWindow.hidden = minimized;
      minBanner.hidden = !minimized;
      playClickTone();
    }

    var minBtn = document.getElementById('v2-min-btn');
    var closeBtn = document.getElementById('v2-close-btn');
    if (minBtn) minBtn.addEventListener('click', function () { setHubMinimized(true); });
    if (closeBtn) closeBtn.addEventListener('click', function () { setHubMinimized(true); });

    var v2NavBtns = studio.querySelectorAll('[data-v2-tab]');
    var v2Search = document.getElementById('v2-search');
    var activeSidebarTab = 'home';

    function filterHubItems() {
      var q = v2Search ? v2Search.value.trim().toLowerCase() : '';
      var v2Items = studio.querySelectorAll('[data-v2-item]');
      v2Items.forEach(function (card) {
        var tab = card.getAttribute('data-v2-tab-panel');
        var text = (card.getAttribute('data-v2-item') || '').toLowerCase();
        var matchTab = q ? true : tab === activeSidebarTab;
        var matchQuery = !q || text.indexOf(q) !== -1;
        card.hidden = !(matchTab && matchQuery);
      });
      studio.querySelectorAll('[data-v2-col-group]').forEach(function (col) {
        var visibleCount = 0;
        col.querySelectorAll('[data-v2-item]').forEach(function (c) {
          if (!c.hidden) visibleCount++;
        });
        col.hidden = visibleCount === 0;
      });
    }

    function activateSidebarTab(tabName) {
      activeSidebarTab = tabName;
      if (v2Search && v2Search.value) v2Search.value = '';
      v2NavBtns.forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-v2-tab') === tabName);
      });
      filterHubItems();
    }

    v2NavBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        activateSidebarTab(btn.getAttribute('data-v2-tab'));
        playClickTone();
      });
    });

    if (v2Search) {
      v2Search.addEventListener('input', filterHubItems);
    }

    function wireToggleButton(tgl) {
      tgl.addEventListener('click', function (e) {
        e.stopPropagation();
        var on = tgl.classList.toggle('on');
        playClickTone();
        var toastName = tgl.getAttribute('data-v2-toast');
        if (toastName) showMiniToast(toastName, on ? 'Turned on' : 'Turned off');
        syncKeybindCount();
      });
    }

    function buildGameItemCard(item) {
      var card = document.createElement('div');
      card.className = 'v2-item-card';

      var info = document.createElement('div');
      info.className = 'v2-item-info';
      var title = document.createElement('div');
      title.className = 'v2-item-name';
      title.textContent = item.name;
      var desc = document.createElement('div');
      desc.className = 'v2-item-desc';
      desc.textContent = item.desc;
      info.appendChild(title);
      info.appendChild(desc);

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'v2-toggle' + (item.on ? ' on' : '');
      btn.setAttribute('data-v2-toast', item.name);
      btn.setAttribute('aria-label', 'Toggle ' + item.name);
      wireToggleButton(btn);

      card.appendChild(info);
      card.appendChild(btn);
      return card;
    }

    function loadPreviewGame(slug) {
      var data = PREVIEW_GAMES[slug];
      if (!data) return;
      var winSub = document.getElementById('v2-win-game');
      var homeTitle = document.getElementById('v2-home-card-title');
      var homeDesc = document.getElementById('v2-home-card-desc');
      var col1Title = document.getElementById('v2-game-col1-title');
      var col2Title = document.getElementById('v2-game-col2-title');
      var leftSlot = document.getElementById('v2-game-left-slot');
      var rightSlot = document.getElementById('v2-game-right-slot');

      if (winSub) winSub.textContent = data.sub;
      if (homeTitle) homeTitle.textContent = data.name;
      if (homeDesc) homeDesc.textContent = data.desc;
      if (col1Title) col1Title.textContent = data.col1;
      if (col2Title) col2Title.textContent = data.col2;

      studio.querySelectorAll('.js-v2-game-label').forEach(function (el) {
        el.textContent = data.name;
      });

      if (leftSlot) {
        while (leftSlot.firstChild) leftSlot.removeChild(leftSlot.firstChild);
        data.left.forEach(function (it) { leftSlot.appendChild(buildGameItemCard(it)); });
      }
      if (rightSlot) {
        while (rightSlot.firstChild) rightSlot.removeChild(rightSlot.firstChild);
        data.right.forEach(function (it) { rightSlot.appendChild(buildGameItemCard(it)); });
      }

      studio.querySelectorAll('[data-switch-game]').forEach(function (row) {
        var active = row.getAttribute('data-switch-game') === slug;
        row.classList.toggle('active', active);
        var pill = row.querySelector('[data-game-pill]');
        if (pill) {
          if (active) {
            pill.className = 'v2-live-pill';
            pill.textContent = 'Active Now';
          } else {
            pill.className = 'v2-pill-btn';
            pill.textContent = 'Switch';
          }
        }
      });
    }

    studio.querySelectorAll('[data-switch-game]').forEach(function (row) {
      row.addEventListener('click', function () {
        var slug = row.getAttribute('data-switch-game');
        loadPreviewGame(slug);
        switchStudioView('hub');
        activateSidebarTab('game');
        showMiniToast('Loaded game script', PREVIEW_GAMES[slug].name);
      });
    });

    loadPreviewGame('throw-a-seed');
    activateSidebarTab('home');

    studio.querySelectorAll('.v2-toggle').forEach(wireToggleButton);

    studio.querySelectorAll('.v2-pin-btn').forEach(function (pin) {
      pin.addEventListener('click', function (e) {
        e.stopPropagation();
        var pinned = pin.classList.toggle('pinned');
        playClickTone();
        showMiniToast('FPS Boost', pinned ? 'Pinned to top' : 'Unpinned');
      });
    });

    var kbCountEl = document.getElementById('v2-kb-count');
    function syncKeybindCount() {
      if (!kbCountEl) return;
      var activeCount = studio.querySelectorAll('.v2-kb-row .v2-toggle.on').length;
      kbCountEl.textContent = String(activeCount);
    }

    studio.querySelectorAll('.v2-kb-row').forEach(function (row) {
      if (row.classList.contains('v2-kb-fixed')) return;
      row.addEventListener('click', function () {
        var tgl = row.querySelector('.v2-toggle');
        if (tgl) {
          tgl.classList.toggle('on');
          playClickTone();
          syncKeybindCount();
        }
      });
    });
    syncKeybindCount();

    var boundToggleKey = 'H';
    var listeningForKey = false;
    var keybindBtn = document.getElementById('v2-keybind-btn');

    function setBoundKey(ch) {
      boundToggleKey = ch;
      studio.querySelectorAll('.js-v2-key-label').forEach(function (el) {
        el.textContent = ch;
      });
    }

    if (keybindBtn) {
      keybindBtn.addEventListener('click', function () {
        listeningForKey = true;
        keybindBtn.textContent = '...';
        playClickTone();
      });
    }

    document.addEventListener('keydown', function (e) {
      var tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (listeningForKey) {
        if (/^[a-zA-Z0-9]$/.test(e.key)) {
          listeningForKey = false;
          var nextCh = e.key.toUpperCase();
          setBoundKey(nextCh);
          showMiniToast('Toggle key set', nextCh);
        } else if (e.key === 'Escape') {
          listeningForKey = false;
          setBoundKey(boundToggleKey);
        }
        return;
      }
      if (e.key.toUpperCase() === boundToggleKey && minBanner && !minBanner.hidden) {
        setHubMinimized(false);
        showMiniToast('Window restored', 'Pressed ' + boundToggleKey);
      }
    });

    function syncRange(rangeEl, valEl, suffix) {
      if (!rangeEl || !valEl) return;
      valEl.textContent = rangeEl.value + suffix;
      if (rangeEl.id === 'v2-scale-range' && hubWindow) {
        var scaleVal = Number(rangeEl.value) / 100;
        hubWindow.style.transform = scaleVal === 1 ? '' : 'scale(' + scaleVal + ')';
      }
    }

    var scaleRange = document.getElementById('v2-scale-range');
    var scaleVal = document.getElementById('v2-scale-val');
    if (scaleRange && scaleVal) {
      scaleRange.addEventListener('input', function () {
        syncRange(scaleRange, scaleVal, '%');
      });
    }

    var fpsRange = document.getElementById('v2-fps-range');
    var fpsVal = document.getElementById('v2-fps-val');
    if (fpsRange && fpsVal) {
      fpsRange.addEventListener('input', function () {
        syncRange(fpsRange, fpsVal, 'fps');
      });
    }

    studio.querySelectorAll('[data-step-target]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var targetId = btn.getAttribute('data-step-target');
        var delta = Number(btn.getAttribute('data-step-delta')) || 0;
        var input = document.getElementById(targetId);
        if (!input) return;
        var min = Number(input.min);
        var max = Number(input.max);
        var next = Math.max(min, Math.min(max, Number(input.value) + delta));
        input.value = String(next);
        playClickTone();
        if (targetId === 'v2-scale-range') syncRange(scaleRange, scaleVal, '%');
        if (targetId === 'v2-fps-range') syncRange(fpsRange, fpsVal, 'fps');
      });
    });

    var pasteBtn = document.getElementById('v2-paste-btn');
    if (pasteBtn) {
      pasteBtn.addEventListener('click', function () {
        playClickTone();
        showToast('Config imported');
        showMiniToast('Config imported', 'Loaded shared settings');
      });
    }

    var exportBtn = document.getElementById('v2-export-btn');
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        playClickTone();
        copyString('MD_CFG_V2_CRIMSON_100', function () {
          showToast('Config code copied');
          showMiniToast('Config exported', 'Copied to clipboard');
        });
      });
    }

    var modalSearch = document.getElementById('v2-modal-search');
    if (modalSearch) {
      modalSearch.addEventListener('input', function () {
        var q = modalSearch.value.trim().toLowerCase();
        studio.querySelectorAll('[data-modal-game]').forEach(function (row) {
          var g = (row.getAttribute('data-modal-game') || '').toLowerCase();
          row.hidden = q ? g.indexOf(q) === -1 : false;
        });
      });
    }

    var pingEls = studio.querySelectorAll('.js-live-ping');
    var fpsEls = studio.querySelectorAll('.js-live-fps');
    var uptimeEls = studio.querySelectorAll('.js-v2-uptime');
    var frameStep = 0;
    var uptimeSec = 151;
    setInterval(function () {
      frameStep = (frameStep + 1) % 4;
      uptimeSec++;
      var pingSamples = ['24', '23', '25', '24'];
      var fpsSamples = ['117', '118', '116', '119'];
      var mins = Math.floor(uptimeSec / 60);
      var secs = uptimeSec % 60;
      var uptimeStr = mins + 'm ' + secs + 's';
      pingEls.forEach(function (el) { el.textContent = pingSamples[frameStep]; });
      fpsEls.forEach(function (el) { el.textContent = fpsSamples[frameStep]; });
      uptimeEls.forEach(function (el) { el.textContent = uptimeStr; });
    }, 1500);
  }

  var privBtn = document.getElementById('preview-priv-btn');
  var privNote = document.getElementById('preview-priv-note');
  if (privBtn) {
    privBtn.addEventListener('click', function () {
      var hidden = privBtn.classList.toggle('is-hidden');
      privBtn.textContent = hidden ? 'Hidden from Ranking' : 'Shown on Ranking';
      if (privNote) {
        privNote.textContent = hidden
          ? 'Your Discord name is hidden from public rankings.'
          : 'Your Discord name and stats show on the global board.';
      }
      showToast(hidden ? 'Hidden from rankings' : 'Shown on rankings');
    });
  }

  function initHomeLeaderboard() {
    var listEl = document.getElementById('home-lb-list');
    var meEl = document.getElementById('home-lb-me');
    var tagEl = document.getElementById('home-lb-tag');
    var sortTabs = document.querySelectorAll('[data-lb-sort]');
    if (!listEl) return;

    var activeSort = 'playtime';
    var lbCache = {};
    var lbTried = {};
    var lbSeq = 0;

    function fmtNum(n) {
      return Math.max(0, Math.floor(Number(n) || 0)).toLocaleString();
    }

    function plural(n, one, many) {
      return fmtNum(n) + ' ' + (Number(n) === 1 ? one : many);
    }

    function fmtTime(sec) {
      var s = Math.max(0, Math.floor(Number(sec) || 0));
      var h = Math.floor(s / 3600);
      var m = Math.floor((s % 3600) / 60);
      if (h >= 100) return h.toLocaleString() + 'h';
      if (h > 0) return m > 0 ? h + 'h ' + m + 'm' : h + 'h';
      return m + 'm';
    }

    function sortVal(entry, sort) {
      if (sort === 'games') return plural(entry.gamesPlayed, 'game', 'games');
      if (sort === 'runs') return plural(entry.runs, 'run', 'runs');
      if (sort === 'streak') return fmtNum(entry.streakDays) + 'd streak';
      return fmtTime(entry.playtimeSec);
    }

    function makeEl(tag, cls, text) {
      var node = document.createElement(tag);
      if (cls) node.className = cls;
      if (text !== undefined) node.textContent = text;
      return node;
    }

    function renderError() {
      listEl.textContent = '';
      listEl.appendChild(makeEl('div', 'ps-lb-empty', 'Live rankings load on moondiety.com'));
      if (meEl) meEl.textContent = 'Open Top 100 to view live players';
    }

    function renderBoard(data, sort) {
      var ready = Boolean(data && data.ready);
      var entries = Array.isArray(data && data.entries) ? data.entries.slice(0, 3) : [];
      if (tagEl) {
        tagEl.className = ready ? 'ps-tag good' : 'ps-tag';
        tagEl.textContent = ready ? 'LIVE' : 'TOP 100';
      }

      listEl.textContent = '';
      if (!entries.length) {
        listEl.appendChild(
          makeEl('div', 'ps-lb-empty', ready ? 'No ranked players yet. Run Moondiety to be first.' : 'Rankings are currently updating.')
        );
      } else {
        entries.forEach(function (entry, idx) {
          var row = makeEl('div', 'ps-lb-row r' + (idx + 1));
          var left = makeEl('div', 'ps-lb-left');
          var av = makeEl('span', 'ps-lb-av');
          var img = document.createElement('img');
          img.src = resolveAvatar(entry, 64);
          img.alt = '';
          img.width = 28;
          img.height = 28;
          bindAvatarFallback(img, entry);
          av.appendChild(img);

          var info = makeEl('div', 'ps-lb-info');
          var sub = entry.topGame ? 'Top game: ' + entry.topGame : plural(entry.gamesPlayed, 'game', 'games');
          info.append(makeEl('div', 'ps-lb-name', entry.username || 'Discord user'), makeEl('div', 'ps-lb-sub', sub));
          left.append(makeEl('span', 'ps-lb-rank', '#' + (entry.rank || (idx + 1))), av, info);
          row.append(left, makeEl('span', 'ps-lb-val', sortVal(entry, sort)));
          listEl.appendChild(row);
        });
      }

      if (meEl) {
        meEl.textContent = '';
        if (data && data.me) {
          meEl.append('Your standing: ', makeEl('b', '', '#' + data.me.rank), ' \u00b7 ' + sortVal(data.me, sort));
        } else if (data && data.user) {
          meEl.textContent = 'Verified \u00b7 Run any game to enter Top 100';
        } else if (data && data.global && typeof data.global.verifiedUsers === 'number') {
          meEl.append(makeEl('b', '', fmtNum(data.global.verifiedUsers)), ' verified players tracked');
        } else {
          meEl.textContent = 'Verify with Discord to enter the Top 100';
        }
      }
    }

    function sortMetric(entry, sort) {
      if (sort === 'games') return Number(entry.gamesPlayed) || 0;
      if (sort === 'runs') return Number(entry.runs) || 0;
      if (sort === 'streak') return Number(entry.streakDays) || 0;
      return Number(entry.playtimeSec) || 0;
    }

    function sortFallback(baseData, sort) {
      var list = Array.isArray(baseData && baseData.entries) ? baseData.entries.slice() : [];
      list.sort(function (a, b) {
        return (sortMetric(b, sort) - sortMetric(a, sort)) || ((Number(b.playtimeSec) || 0) - (Number(a.playtimeSec) || 0));
      });
      var ranked = list.map(function (entry, idx) {
        return Object.assign({}, entry, { rank: idx + 1 });
      });
      var nextMe = null;
      if (baseData.me) {
        var found = null;
        for (var i = 0; i < ranked.length; i++) {
          if ((baseData.me.discordId && ranked[i].discordId === baseData.me.discordId) ||
              (!baseData.me.discordId && baseData.me.username && ranked[i].username === baseData.me.username)) {
            found = ranked[i];
            break;
          }
        }
        nextMe = found ? Object.assign({}, baseData.me, { rank: found.rank }) : baseData.me;
      }
      return {
        ready: true,
        sort: sort,
        entries: ranked,
        me: nextMe,
        user: baseData.user || null,
        global: baseData.global || {}
      };
    }

    function loadSort(sort) {
      activeSort = sort;
      var seq = ++lbSeq;
      if (lbCache[sort]) {
        renderBoard(lbCache[sort], sort);
        return;
      }

      var renderedInstant = false;
      if (sort !== 'playtime' && lbCache.playtime && lbCache.playtime.ready) {
        renderBoard(sortFallback(lbCache.playtime, sort), sort);
        renderedInstant = true;
      }

      if (lbTried[sort] && renderedInstant) return;
      lbTried[sort] = true;

      var isPub = document.cookie.indexOf('mv_in=1') === -1;
      var lbUrl = 'https://api.moondiety.com/api/leaderboard?sort=' + encodeURIComponent(sort) + (isPub ? '&pub=1' : '');
      fetch(lbUrl, { credentials: isPub ? 'omit' : 'include' })
        .then(function (r) {
          return r.ok ? r.json() : null;
        })
        .then(function (data) {
          if (!data || typeof data !== 'object') throw new Error('bad');
          if (data.ready) {
            lbCache[sort] = data;
            if (seq === lbSeq && activeSort === sort) renderBoard(data, sort);
            return;
          }
          if (!renderedInstant && seq === lbSeq && activeSort === sort) {
            renderBoard(data, sort);
          }
        })
        .catch(function () {
          if (!renderedInstant && seq === lbSeq) renderError();
        });
    }

    sortTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var key = tab.getAttribute('data-lb-sort');
        if (!key || key === activeSort) return;
        sortTabs.forEach(function (t) {
          t.classList.toggle('active', t === tab);
        });
        loadSort(key);
      });
    });

    loadSort('playtime');
  }

  initHomeLeaderboard();

  function initHomeChangelogs() {
    var gridEl = document.getElementById('home-updates-grid');
    var filtersEl = document.getElementById('home-updates-filters');
    var tagEl = document.getElementById('home-updates-tag');
    var footEl = document.getElementById('home-updates-foot');
    var moreBtn = document.getElementById('home-updates-more');
    if (!gridEl) return;

    var allEntries = [];
    var activeGame = 'all';
    var showAll = false;
    var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    function makeNode(tag, cls, text) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text !== undefined) n.textContent = text;
      return n;
    }

    function fmtVer(raw) {
      var t = String(raw || '').replace(/^[vV]/, '');
      if (t.indexOf('.') !== -1) return 'v' + t;
      var n = parseInt(t, 10);
      if (!n || n < 1) return 'v2.1';
      return 'v' + ((20 + n) / 10).toFixed(1);
    }

    function fmtWhen(entry) {
      var ts = Number(entry && entry.ts) || 0;
      if (ts > 1e11) ts = Math.floor(ts / 1000);
      if (ts > 1e9) {
        var d = new Date(ts * 1000);
        var now = new Date();
        var sameDay = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
        var hr = d.getHours();
        var mn = d.getMinutes();
        var clock = ((hr + 11) % 12 + 1) + ':' + (mn < 10 ? '0' + mn : mn) + (hr >= 12 ? ' PM' : ' AM');
        if (sameDay) return 'Today, ' + clock;
        var yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
        if (d.getFullYear() === yest.getFullYear() && d.getMonth() === yest.getMonth() && d.getDate() === yest.getDate()) {
          return 'Yesterday, ' + clock;
        }
        return MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
      }
      return String((entry && entry.date) || '');
    }

    function gameSlug(name, gameId) {
      if (String(gameId) === '0') return 'universal-hub';
      return String(name || '')
        .toLowerCase()
        .replace(/['’]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    }

    function renderFilters() {
      if (!filtersEl) return;
      var seen = {};
      var games = [];
      allEntries.forEach(function (e) {
        if (!e || !e.game || seen[e.gameId]) return;
        seen[e.gameId] = true;
        games.push({ id: String(e.gameId), name: e.game });
      });
      if (games.length < 2) {
        filtersEl.hidden = true;
        return;
      }
      filtersEl.textContent = '';
      filtersEl.hidden = false;

      var allBtn = makeNode('button', 'updates-filter-btn' + (activeGame === 'all' ? ' active' : ''), 'All updates');
      allBtn.type = 'button';
      allBtn.addEventListener('click', function () {
        activeGame = 'all';
        showAll = false;
        renderFilters();
        renderCards();
      });
      filtersEl.appendChild(allBtn);

      games.slice(0, 6).forEach(function (g) {
        var btn = makeNode('button', 'updates-filter-btn' + (activeGame === g.id ? ' active' : ''), g.name);
        btn.type = 'button';
        btn.addEventListener('click', function () {
          activeGame = g.id;
          showAll = false;
          renderFilters();
          renderCards();
        });
        filtersEl.appendChild(btn);
      });
    }

    function renderCards() {
      gridEl.textContent = '';
      var filtered = activeGame === 'all'
        ? allEntries
        : allEntries.filter(function (e) { return String(e.gameId) === activeGame; });

      if (!filtered.length) {
        gridEl.appendChild(makeNode('div', 'updates-empty', 'No updates posted here yet. Join our Discord to see live changes.'));
        if (footEl) footEl.hidden = true;
        return;
      }

      var limit = showAll ? Math.min(18, filtered.length) : Math.min(6, filtered.length);
      filtered.slice(0, limit).forEach(function (entry) {
        var card = makeNode('article', 'update-card');
        var head = makeNode('div', 'update-card-head');
        var titleWrap = makeNode('div', 'update-card-title');
        var link = makeNode('a', 'update-game-link', entry.game || 'Moondiety');
        link.href = '/games?game=' + encodeURIComponent(gameSlug(entry.game, entry.gameId));
        titleWrap.append(link, makeNode('span', 'update-date', fmtWhen(entry)));
        head.append(titleWrap, makeNode('span', 'update-ver-pill', fmtVer(entry.ver)));

        var changes = Array.isArray(entry.changes) ? entry.changes : [];
        var list = makeNode('ul', 'update-list');
        var maxLines = 4;
        changes.slice(0, maxLines).forEach(function (line) {
          list.appendChild(makeNode('li', '', String(line)));
        });

        card.append(head, list);

        if (changes.length > maxLines) {
          var expand = makeNode('button', 'update-expand', '+' + (changes.length - maxLines) + ' more changes');
          expand.type = 'button';
          expand.addEventListener('click', function () {
            changes.slice(maxLines).forEach(function (line) {
              list.appendChild(makeNode('li', '', String(line)));
            });
            expand.remove();
          });
          card.appendChild(expand);
        }

        gridEl.appendChild(card);
      });

      if (footEl && moreBtn) {
        if (filtered.length > 6) {
          footEl.hidden = false;
          moreBtn.textContent = showAll ? 'Show less' : 'Show more updates (' + Math.min(18, filtered.length) + ')';
        } else {
          footEl.hidden = true;
        }
      }
    }

    if (moreBtn) {
      moreBtn.addEventListener('click', function () {
        showAll = !showAll;
        renderCards();
      });
    }

    fetch('https://api.moondiety.com/changelogs')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        var list = data && Array.isArray(data.entries) ? data.entries : [];
        allEntries = list;
        if (tagEl && list.length) {
          tagEl.className = 'ps-tag good';
          tagEl.textContent = 'LIVE';
        }
        renderFilters();
        renderCards();
      })
      .catch(function () {
        gridEl.textContent = '';
        gridEl.appendChild(makeNode('div', 'updates-empty', 'Live updates load from api.moondiety.com once synced.'));
        if (footEl) footEl.hidden = true;
      });
  }

  initHomeChangelogs();

  var execToggle = document.getElementById('exec-toggle');
  var execMarquee = document.getElementById('exec-marquee');
  var execGrid = document.getElementById('executors-track');
  if (execToggle && execMarquee && execGrid) {
    execToggle.addEventListener('click', function () {
      var showGrid = execGrid.hidden;
      execGrid.hidden = !showGrid;
      execMarquee.hidden = showGrid;
      execToggle.textContent = showGrid ? 'Switch to ribbon' : 'View all 20';
    });
  }

  document.querySelectorAll('.faq-trigger').forEach(function (trigger) {
    trigger.addEventListener('click', function () {
      var card = trigger.closest('.faq-card');
      if (!card) return;
      var willOpen = !card.classList.contains('open');
      document.querySelectorAll('.faq-card.open').forEach(function (other) {
        other.classList.remove('open');
        var otherBtn = other.querySelector('.faq-trigger');
        if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
      });
      if (willOpen) {
        card.classList.add('open');
        trigger.setAttribute('aria-expanded', 'true');
      } else {
        trigger.setAttribute('aria-expanded', 'false');
      }
    });
  });

  var animEls = document.querySelectorAll('[data-anim]');
  if (animEls.length) {
    if ('IntersectionObserver' in window) {
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('anim-in');
            obs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08 });
      animEls.forEach(function (el) { obs.observe(el); });
    } else {
      animEls.forEach(function (el) { el.classList.add('anim-in'); });
    }
  }
})();
