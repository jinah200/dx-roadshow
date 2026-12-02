/* DX Roadshow · 공통 스크립트 */
(function () {
  /* ---------- 모바일 메뉴 ---------- */
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', () => {
      const open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open);
    });
  }

  /* ---------- 토스트 ---------- */
  let toastEl;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(() => toastEl.classList.remove('show'), 1800);
  }

  /* ---------- 복사 버튼 ---------- */
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (_) {}
      ta.remove();
      return ok;
    }
  }
  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const src = document.getElementById(btn.dataset.copy);
      if (!src) return;
      const text = (src.dataset.text || src.innerText).trim();
      const ok = await copyText(text);
      const label = btn.querySelector('.label');
      if (ok) {
        btn.classList.add('done');
        if (label) label.textContent = '복사됨';
        toast('클립보드에 복사했습니다. Gemini Notebook에 붙여넣으세요.');
        setTimeout(() => {
          btn.classList.remove('done');
          if (label) label.textContent = '복사';
        }, 1600);
      } else {
        toast('복사하지 못했습니다. 직접 선택해 복사해 주세요.');
      }
    });
  });

  /* ---------- 웹앱 iframe 로딩 ---------- */
  const frame = document.querySelector('.app-frame iframe');
  if (frame) {
    frame.addEventListener('load', () => frame.parentElement.classList.add('loaded'));
    setTimeout(() => frame.parentElement.classList.add('loaded'), 8000);
  }

  /* =========================================================
     WELCOME 무대 전용
     ========================================================= */
  const canvas = document.getElementById('confetti-canvas');
  if (!canvas) return;

  /* 1. 리본 꽃가루 */
  const stage = canvas.parentElement;
  const ctx = canvas.getContext('2d');
  const colors = ['#60A5FA', '#FBBF24', '#34D399', '#FB7185', '#A78BFA', '#FDE047'];
  let particles = [];
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = stage.clientWidth * dpr;
    canvas.height = stage.clientHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();
  const W = () => stage.clientWidth;
  const H = () => stage.clientHeight;

  function make(burst) {
    return {
      x: burst ? W() * (0.25 + Math.random() * 0.5) : Math.random() * W(),
      y: burst ? H() * 0.48 : -20 - Math.random() * H() * 0.4,
      vx: burst ? (Math.random() - 0.5) * 13 : (Math.random() - 0.5) * 1.4,
      vy: burst ? -5 - Math.random() * 9 : 1.2 + Math.random() * 2,
      size: 5 + Math.random() * 6,
      color: colors[(Math.random() * colors.length) | 0],
      tilt: Math.random() * Math.PI * 2,
      vTilt: 0.05 + Math.random() * 0.08,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.1
    };
  }
  for (let i = 0; i < 38; i++) { const p = make(false); p.y = Math.random() * H(); particles.push(p); }
  function burst(n) { for (let i = 0; i < n; i++) particles.push(make(true)); }

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function tick() {
    ctx.clearRect(0, 0, W(), H());
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx + Math.sin(p.tilt) * 0.6;
      p.y += p.vy;
      p.vy = Math.min(p.vy + 0.075, 3.6);
      p.vx *= 0.99;
      p.tilt += p.vTilt;
      p.rot += p.vRot;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, Math.cos(p.tilt));
      ctx.globalAlpha = 0.8;
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size * 0.28, p.size, p.size * 0.56);
      ctx.restore();
      if (p.y > H() + 30) {
        if (particles.length > 42) particles.splice(i, 1);
        else particles[i] = make(false);
      }
    }
    requestAnimationFrame(tick);
  }
  if (!reduce) {
    tick();
    setTimeout(() => burst(60), 350);
    setInterval(() => burst(45), 15000);
  }
  const btnConfetti = document.getElementById('btn-confetti');
  if (btnConfetti) btnConfetti.addEventListener('click', () => burst(80));

  /* 2. 100 BPM 웰컴 멜로디 (캐릭터 0.6초 바운스와 박자 일치) */
  let audio = null, playing = false, timer = null, idx = 0;
  const melody = [
    523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33,
    523.25, 587.33, 659.25, 783.99, 1046.5, 0, 783.99, 659.25,
    587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 523.25,
    659.25, 783.99, 880.0, 1046.5, 880.0, 783.99, 523.25, 0
  ];
  function tone(f) {
    if (!f || !audio) return;
    const t = audio.currentTime;
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(0.08, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    osc.connect(g); g.connect(audio.destination);
    osc.start(t); osc.stop(t + 0.38);
  }
  const btnMusic = document.getElementById('btn-music');
  if (btnMusic) {
    btnMusic.addEventListener('click', () => {
      if (!playing) {
        if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
        if (audio.state === 'suspended') audio.resume();
        playing = true;
        btnMusic.classList.add('active');
        btnMusic.textContent = '🔊 멜로디 끄기';
        timer = setInterval(() => { tone(melody[idx % melody.length]); idx++; }, 300);
      } else {
        playing = false;
        clearInterval(timer);
        btnMusic.classList.remove('active');
        btnMusic.textContent = '🎵 멜로디 켜기';
      }
    });
  }

  /* 3. 전체화면 & 마우스 자동 숨김 */
  const btnFull = document.getElementById('btn-fullscreen');
  if (btnFull) {
    btnFull.addEventListener('click', () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
      else document.exitFullscreen().catch(() => {});
    });
    document.addEventListener('fullscreenchange', () => {
      btnFull.textContent = document.fullscreenElement ? '↩️ 전체화면 종료' : '🖥️ 전체화면';
      setTimeout(resize, 100);
    });
  }
  let idle;
  function wake() {
    document.body.classList.remove('idle');
    clearTimeout(idle);
    if (document.fullscreenElement) idle = setTimeout(() => document.body.classList.add('idle'), 2800);
  }
  ['mousemove', 'click', 'touchstart', 'keydown'].forEach((e) => window.addEventListener(e, wake, { passive: true }));
  document.addEventListener('fullscreenchange', wake);
})();
