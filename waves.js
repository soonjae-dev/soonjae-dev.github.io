(() => {
  const canvas = document.querySelector('.particles');
  const ctx = canvas.getContext('2d');
  const portrait = document.querySelector('.portrait');
  const themeButton = document.querySelector('#theme-toggle');
  const motionButton = document.querySelector('#motion-toggle');
  const systemDark = matchMedia('(prefers-color-scheme: dark)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let preference;
  try { preference = localStorage.getItem('home-theme'); } catch {}
  let dark;
  let moving = !reduced.matches;
  let width = 0, height = 0, range = 0;
  let points = [];
  let portraitFade;
  let frame = 0, previous = 0;

  function setButton(button, label, icon) {
    button.title = label;
    button.setAttribute('aria-label', label);
    button.querySelector('i').className = 'bi bi-' + icon;
    button.hidden = false;
  }

  function applyTheme() {
    dark = preference === 'dark' || (preference !== 'light' && systemDark.matches);
    document.documentElement.dataset.homeTheme = dark ? 'dark' : 'light';
    setButton(themeButton, dark ? '라이트 모드' : '다크 모드', dark ? 'sun' : 'moon');
    if (ctx) draw();
  }

  // Keep the entire portrait clear, including lines crossing it from either side.
  function updatePortraitFade() {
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

  themeButton.onclick = () => {
    preference = dark ? 'light' : 'dark';
    try { localStorage.setItem('home-theme', preference); } catch {}
    applyTheme();
  };
  systemDark.addEventListener('change', applyTheme);
  applyTheme();
  if (!ctx) return;
  motionButton.onclick = () => { moving = !moving; syncMotion(); };
  reduced.addEventListener('change', () => { moving = !reduced.matches; syncMotion(); });
  document.addEventListener('visibilitychange', syncMotion);
  new ResizeObserver(resize).observe(canvas);
  new ResizeObserver(updatePortraitFade).observe(document.querySelector('.profile-home'));
  syncMotion();
})();
