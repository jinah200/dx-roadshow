/* Gemini & Gemini Notebook deep dive · supplementary textbook script */
(function () {
  /* Contents menu (mobile) */
  const toggle = document.querySelector('.nav-toggle');
  const links = document.getElementById('nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', () => {
      const open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    links.addEventListener('click', (e) => {
      if (e.target.closest('a')) { links.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }
    });
  }

  /* Larger text (for projectors) */
  const fontBtn = document.getElementById('font-toggle');
  const applyBig = (on) => {
    document.documentElement.classList.toggle('big', on);
    if (fontBtn) fontBtn.setAttribute('aria-pressed', String(on));
  };
  try { applyBig(localStorage.getItem('dx_big') === '1'); } catch (e) {}
  if (fontBtn) fontBtn.addEventListener('click', () => {
    const on = !document.documentElement.classList.contains('big');
    applyBig(on);
    try { localStorage.setItem('dx_big', on ? '1' : '0'); } catch (e) {}
  });

  /* Toast */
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

  /* Copy */
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (_) {}
      ta.remove(); return ok;
    }
  }
  window.dxCopy = async function (text, btn) {
    const ok = await copyText(String(text).trim());
    if (ok) {
      if (btn) { btn.classList.add('done'); btn.textContent = '복사됨'; setTimeout(() => { btn.classList.remove('done'); btn.textContent = '복사'; }, 1500); }
      toast('복사했습니다. Gemini Notebook에 붙여 넣으세요.');
    } else {
      toast('복사하지 못했습니다. 직접 선택해 복사해 주세요.');
    }
  };

  /* Small confetti burst */
  window.dxConfetti = function (anchor) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = anchor ? anchor.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const colors = ['#4285f4', '#ea4335', '#fbbc04', '#34a853', '#8ab4f8'];
    for (let i = 0; i < 36; i++) {
      const p = document.createElement('i');
      p.className = 'cf';
      p.style.left = cx + 'px'; p.style.top = cy + 'px';
      p.style.background = colors[i % colors.length];
      const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 120;
      p.style.setProperty('--x', Math.cos(a) * d + 'px');
      p.style.setProperty('--y', Math.sin(a) * d - 40 + 'px');
      p.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 1100);
    }
  };

  /* Tabs */
  document.querySelectorAll('[data-tabs]').forEach((box) => {
    const tabs = [...box.querySelectorAll('[role=tab]')];
    const show = (t, focus) => {
      tabs.forEach((x) => {
        const on = x === t;
        x.setAttribute('aria-selected', String(on));
        x.tabIndex = on ? 0 : -1;
        const p = document.getElementById(x.getAttribute('aria-controls'));
        if (p) p.hidden = !on;
      });
      if (focus) t.focus();
      const mock = box.querySelector('.studio-mock');
      if (mock && t.dataset.studio) mock.querySelectorAll('[data-s]').forEach((x) => x.classList.toggle('on', x.dataset.s === t.dataset.studio));
    };
    const first = tabs[0];
    tabs.forEach((t, i) => {
      t.tabIndex = i === 0 ? 0 : -1;
      t.addEventListener('click', () => show(t));
      t.addEventListener('keydown', (e) => {
        let n = null;
        if (e.key === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
        if (e.key === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
        if (n) { e.preventDefault(); show(n, true); }
      });
    });
    if (first) show(first);
  });

  /* Scale the screen mockups proportionally to fit the width */
  const stages = [...document.querySelectorAll('[data-fit]')];
  function fit() {
    stages.forEach((st) => {
      const inner = st.firstElementChild; const base = Number(st.dataset.fit) || 980;
      const sc = Math.min(1, st.clientWidth / base);
      inner.style.width = base + 'px';
      inner.style.transform = `scale(${sc})`;
      st.style.height = inner.offsetHeight * sc + 'px';
    });
  }
  window.addEventListener('resize', fit);
  window.addEventListener('load', fit);
  fit();

  /* Highlight the current section in the nav */
  const navA = [...document.querySelectorAll('.nav-links a')];
  if ('IntersectionObserver' in window && navA.length) {
    const map = new Map(navA.map((a) => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          navA.forEach((a) => a.classList.remove('on'));
          const a = map.get(en.target.id);
          if (a) a.classList.add('on');
        }
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    map.forEach((_, id) => { const el = document.getElementById(id); if (el) io.observe(el); });
  }
})();
