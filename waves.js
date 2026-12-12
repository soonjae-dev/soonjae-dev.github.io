(() => {
  const root = document.documentElement;
  const mobile = matchMedia(document.querySelector('link[href*="phone.css"]').media);
  const canvas = document.querySelector('.particles');
  const ctx = canvas?.getContext('2d');
  const portrait = document.querySelector('.portrait');
  const themeButton = document.querySelector('#theme-toggle') || document.createElement('button');
  const motionButton = document.querySelector('#motion-toggle');
  const systemDark = matchMedia('(prefers-color-scheme: dark)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let preference, dark;
  let paint = () => {};
  function setButton(button, label, icon) {
    button.title = label;
    button.setAttribute('aria-label', label);
    button.querySelector('i').className = 'bi bi-' + icon;
    button.hidden = false;
  }

  // Keep Quarto's original desktop navigation. Build the phone tabs from its links.
  function setupPhone() {
    const dock = document.createElement('nav');
    dock.className = 'phone-tabs';
    dock.setAttribute('aria-label', '주 메뉴');
    dock.lang = 'en';
    const brand = document.createElement('a');
    brand.className = 'phone-brand';
    brand.href = '/';
    brand.setAttribute('aria-label', '홈으로');
    brand.innerHTML = '<svg width="30" height="26" viewBox="0 0 32 26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M2 13 Q6 1 10 13 T18 13 T26 13 Q28 19 30 15"/><path opacity=".52" d="M2 16 Q6 22 10 11 T18 11 T26 11 Q28 6 30 11"/></svg>Portfolio';
    const links = [...document.querySelectorAll(canvas ? '.home-links a' : '.navbar-nav .nav-link')];
    const icons = ['person', 'grid-1x2', 'camera', 'journal-text'];
    const path = location.pathname.replace(/index\.html$/, '');
    const parent = path.endsWith('/experience.html') ? 'About' : path.endsWith('/interests.html') ? 'Blog' : '';
    function tab(href, label, icon, active) {
      const link = document.createElement('a');
      link.href = href;
      link.innerHTML = '<i aria-hidden="true" class="bi bi-' + icon + '"></i>';
      link.append(label);
      if (active) link.setAttribute('aria-current', link.pathname === location.pathname || canvas ? 'page' : 'location');
      dock.append(link);
    }
    tab('/', 'Home', 'house', !!canvas);
    links.forEach((a, i) => {
      const label = a.textContent.trim();
      tab(a.href, label, icons[i], label === parent || a.pathname === path ||
        (label === 'Projects' && path.startsWith('/projects/')));
    });
    document.body.append(dock);
    if (canvas) {
      document.querySelector('.cover').prepend(brand);
    } else {
      const bar = document.querySelector('.navbar-container');
      bar.prepend(brand);
      themeButton.type = 'button';
      themeButton.className = 'phone-theme';
      themeButton.innerHTML = '<i class="bi" aria-hidden="true"></i>';
      bar.append(themeButton);
      const listing = document.querySelector('.quarto-listing');
      if (listing) {
        const title = document.querySelector('.quarto-title h1');
        const heading = document.createElement('h1');
        heading.className = 'phone-heading';
        heading.textContent = 'Projects';
        title.insertAdjacentElement('afterend', heading);
      }
    }
    root.classList.add('phone-ready');
  }

  function applyTheme() {
    if (!canvas && !mobile.matches) return;
    try { preference = localStorage.getItem('home-theme') || preference; } catch {}
    dark = preference === 'dark' || (preference !== 'light' && systemDark.matches);
    root.dataset.homeTheme = dark ? 'dark' : 'light';
    setButton(themeButton, dark ? '라이트 모드' : '다크 모드', dark ? 'sun' : 'moon');
    paint();
  }
  function syncLayout() {
    if (mobile.matches && !root.classList.contains('phone-ready')) setupPhone();
    applyTheme();
  }
  themeButton.onclick = () => {
    preference = dark ? 'light' : 'dark';
    try { localStorage.setItem('home-theme', preference); } catch {}
    applyTheme();
  };
  syncLayout();
  mobile.addEventListener('change', syncLayout);
  systemDark.addEventListener('change', applyTheme);
  window.addEventListener('pageshow', applyTheme);
  if (!ctx) return;
  let moving = !reduced.matches;
  let width = 0, height = 0, range = 0;
  let points = [];
  let portraitFade;
  let frame = 0, previous = 0, elapsed = 0;
  let ripple = -10, origin = .5;
  canvas.addEventListener('pointerdown', event => {
    if (!moving || !mobile.matches) return;
    origin = event.offsetX / width;
    ripple = elapsed;
  });

  // A family of sine curves forms a ribbon. A tap sends a short pulse along it.
  function drawWave() {
    const t = elapsed;
    const stroke = ctx.createLinearGradient(0, 0, width, 0);
    stroke.addColorStop(0, dark ? '#55d8ff' : '#107eda');
    stroke.addColorStop(.48, dark ? '#8fbfff' : '#435de1');
    stroke.addColorStop(1, dark ? '#c29fff' : '#8854df');
    ctx.strokeStyle = stroke;
    ctx.fillStyle = stroke;
    const amplitude = Math.min(height * .20, 72);
    const baseline = Math.min(height * .76, Math.max(height * .59, 51 + amplitude));
    function y(x, strand) {
      const phase = x * 5.8 - t * .76;
      const pulse = (elapsed - ripple) * .72 - Math.abs(x - origin);
      const tap = pulse < .4 ? Math.exp(-60 * pulse * pulse) * .55 : 0;
      return baseline + amplitude * (
        .78 * Math.sin(phase + strand * 1.35) +
        .40 * Math.cos(7.4 * x + .59 * t - strand * 1.1) +
        .35 * strand - tap);
    }
    for (let n = -12; n <= 12; n++) {
      ctx.beginPath();
      ctx.globalAlpha = n === 0 ? .84 : .23 + .18 * (1 - Math.abs(n) / 12);
      ctx.lineWidth = n === 0 ? 1.45 : .8;
      for (let x = 0; x <= width + 3; x += 3) ctx.lineTo(x, y(x / width, n / 12));
      ctx.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const x = (i / 6 + t * .045 + .07) % 1;
      const cy = y(x, (i % 3 - 1) * .75);
      for (const r of [6, 2.25]) {
        ctx.globalAlpha = r === 6 ? .11 : .93;
        ctx.beginPath();
        ctx.arc(x * width, cy, r, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // Keep the entire portrait clear, including lines crossing it from either side.
  function updatePortraitFade() {
    if (mobile.matches) return;
    const photo = portrait.getBoundingClientRect();
    const field = canvas.getBoundingClientRect();
    const x = photo.left + photo.width / 2 - field.left;
    const y = photo.top + photo.height / 2 - field.top;
    const clearRadius = photo.width / 2 + 10;
    const fadeWidth = Math.min(132, Math.max(64, field.width * .14));
    portraitFade = ctx.createRadialGradient(x, y, clearRadius, x, y, clearRadius + fadeWidth);
    portraitFade.addColorStop(0, '#000');
    portraitFade.addColorStop(.25, 'rgba(0,0,0,.88)');
    portraitFade.addColorStop(.75, 'rgba(0,0,0,.12)');
    portraitFade.addColorStop(1, 'transparent');
    draw();
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    if (mobile.matches) { points = []; draw(); return; }
    range = Math.min(155, Math.max(94, width * .14));
    const count = Math.min(110, Math.ceil(width * height / (range * range * .29)));
    points = Array.from({length: count}, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 6 + Math.random() * 12;
      return {
        x: Math.random() * width, y: Math.random() * height,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        radius: 1 + Math.random() * 1.65
      };
    });
    updatePortraitFade();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    if (mobile.matches) { drawWave(); return; }
    ctx.strokeStyle = dark ? '#c7d6ef' : '#68528b';
    ctx.fillStyle = dark ? '#e2e7fc' : '#594478';
    ctx.lineWidth = .85;
    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      for (let j = 0; j < i; j++) {
        const b = points[j];
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (distance >= range) continue;
        ctx.globalAlpha = .35 * (1 - distance / range);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.globalAlpha = dark ? .8 : .58;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    if (portraitFade) {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = 1;
      ctx.fillStyle = portraitFade;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }

  function animate(now) {
    if (now - previous >= 1000 / 30) {
      const seconds = previous ? Math.min(now - previous, 80) / 1000 : 0;
      previous = now;
      elapsed += seconds;
      for (const point of points) {
        point.x += point.vx * seconds;
        point.y += point.vy * seconds;
        if (point.x < 0 || point.x > width) point.vx *= -1;
        if (point.y < 0 || point.y > height) point.vy *= -1;
      }
      draw();
    }
    frame = requestAnimationFrame(animate);
  }

  function syncMotion() {
    cancelAnimationFrame(frame);
    previous = 0;
    setButton(motionButton, moving ? '모션 멈춤' : '모션 재생', moving ? 'pause-fill' : 'play-fill');
    if (moving && !document.hidden) frame = requestAnimationFrame(animate);
  }

  motionButton.onclick = () => { moving = !moving; syncMotion(); };
  reduced.addEventListener('change', () => { moving = !reduced.matches; syncMotion(); });
  document.addEventListener('visibilitychange', syncMotion);
  paint = draw;
  mobile.addEventListener('change', resize);
  resize();
  new ResizeObserver(resize).observe(canvas);
  new ResizeObserver(updatePortraitFade).observe(document.querySelector('.profile-home'));
  syncMotion();
})();
