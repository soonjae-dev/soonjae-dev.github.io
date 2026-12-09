(() => {
  const canvas = document.querySelector('.wave-field');
  const ctx = canvas.getContext('2d');
  const themeToggle = document.querySelector('#theme-toggle');
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  let preference;
  try { preference = localStorage.getItem('home-theme'); } catch {}
  let dark;
  function applyTheme() {
    dark = preference === 'dark' || (preference !== 'light' && systemTheme.matches);
    document.documentElement.dataset.homeTheme = dark ? 'dark' : 'light';
    themeToggle.textContent = dark ? '라이트 모드' : '다크 모드';
  }
  applyTheme();
  themeToggle.hidden = false;
  themeToggle.onclick = () => {
    preference = dark ? 'light' : 'dark';
    try { localStorage.setItem('home-theme', preference); } catch {}
    applyTheme();
    if (ctx) draw();
  };
  systemTheme.addEventListener('change', () => { applyTheme(); if (ctx) draw(); });
  if (!ctx) return;
  const toggle = document.querySelector('#motion-toggle');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let moving = !reduced.matches;
  let visible = true;
  let elapsed = 0;
  let frame = 0;
  let previous = 0;
  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const phase = elapsed / 6500;
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 43; i++) {
      const band = i / 42;
      ctx.beginPath();
      for (let x = 0; x <= w + 5; x += 5) {
        const u = x / w;
        const envelope = .07 + .13 * Math.sin(u * Math.PI);
        const angle = 6.1 * u + band * 2.7 + .35 * Math.sin(phase);
        const y = h * (.65 + .15 * band + envelope * Math.sin(angle) + .055 * Math.sin(11 * u - band + phase * .45));
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = dark ? 'rgba(149,171,216,' + (.09 + .18 * band) + ')'
                             : 'rgba(87,115,164,' + (.10 + .19 * band) + ')';
      ctx.lineWidth = .75;
      ctx.stroke();
    }
  }
  function tick(now) {
    if (previous) elapsed += Math.min(80, now - previous);
    previous = now;
    draw();
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    previous = 0;
    toggle.textContent = moving ? 'Ⅱ  모션 멈춤' : '▷  모션 재생';
    if (moving && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  new ResizeObserver(() => {
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * scale);
    canvas.height = Math.round(canvas.clientHeight * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    draw();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(canvas);
  toggle.hidden = false;
  toggle.onclick = () => { moving = !moving; sync(); };
  reduced.addEventListener('change', () => { moving = !reduced.matches; sync(); });
  document.addEventListener('visibilitychange', sync);
  sync();
})();
