/* DX Roadshow · shared script */
(function () {
  /* Scroll reveal */
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && reveals.length) {
    const ro = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); ro.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach((el) => ro.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('in'));
  }

  /* Mobile menu */
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', () => {
      const open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
  }

  /* Toast */
  let el;
  window.dxToast = function (msg) {
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 2000);
  };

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
  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const src = document.getElementById(btn.dataset.copy);
      if (!src) return;
      const ok = await copyText(src.innerText.trim());
      const label = btn.querySelector('.label');
      if (ok) {
        btn.classList.add('done');
        if (label) label.textContent = '복사됨';
        window.dxToast('복사했습니다. Gemini Notebook에 붙여 넣으세요.');
        setTimeout(() => { btn.classList.remove('done'); if (label) label.textContent = '복사'; }, 1600);
      } else {
        window.dxToast('복사하지 못했습니다. 직접 선택해 복사해 주세요.');
      }
    });
  });

  /* Tip page table of contents: highlight the current section */
  const tocLinks = document.querySelectorAll('.toc a');
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const map = new Map([...tocLinks].map((a) => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          tocLinks.forEach((a) => a.classList.remove('on'));
          const a = map.get(en.target.id);
          if (a) a.classList.add('on');
        }
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    map.forEach((_, id) => { const t = document.getElementById(id); if (t) io.observe(t); });
  }
})();

/* =========================================================
   40-minute lecture timer (kept across pages)
   ========================================================= */
(function () {
  const KEY = 'dx_timer';
  const TOTAL = 40 * 60;
  const SEGS = [
    { s: 0, e: 5, label: '출발점 확인' },
    { s: 5, e: 15, label: '넣고·정하기' },
    { s: 15, e: 28, label: '확인·바꾸기' },
    { s: 28, e: 36, label: '고르고·다듬기' },
    { s: 36, e: 40, label: '내 교실로' }
  ];
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
  const set = (v) => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch (e) {} };
  const fmt = (sec) => { sec = Math.max(0, Math.floor(sec)); return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'); };

  const navInner = document.querySelector('.nav-inner');
  let chip = null;
  const startBtn = document.getElementById('timer-start');
  const resetBtn = document.getElementById('timer-reset');
  const sec = document.getElementById('roadmap');
  const bars = sec ? sec.querySelectorAll('.tl-bar span') : [];
  const now = sec ? sec.querySelector('.tl-now') : null;
  const items = sec ? sec.querySelectorAll('.tl-item') : [];

  function render() {
    const st = get();
    if (!st) {
      if (chip) { chip.remove(); chip = null; }
      if (sec) {
        sec.classList.remove('timer-on');
        bars.forEach((b) => b.classList.remove('cur', 'done'));
        items.forEach((i) => i.classList.remove('cur', 'done'));
      }
      if (startBtn) startBtn.querySelector('span').textContent = '강의 타이머 시작';
      if (resetBtn) resetBtn.hidden = true;
      return;
    }
    const el = (Date.now() - st.start) / 1000;
    const min = el / 60;
    const idx = SEGS.findIndex((g) => min >= g.s && min < g.e);
    const over = el > TOTAL;
    const label = over ? '시간 초과' : SEGS[idx].label;

    if (navInner && !chip) {
      chip = document.createElement('a');
      chip.className = 'nav-timer';
      chip.href = 'index.html#roadmap';
      chip.title = '40분 로드맵 보기';
      navInner.insertBefore(chip, navInner.querySelector('.nav-toggle'));
    }
    if (chip) {
      chip.classList.toggle('over', over);
      chip.innerHTML = `<i></i><span>${label}</span><b>${over ? '+' + fmt(el - TOTAL) : fmt(TOTAL - el)}</b>`;
    }
    if (sec) {
      sec.classList.add('timer-on');
      bars.forEach((b, i) => { b.classList.toggle('cur', i === idx); b.classList.toggle('done', over || (idx > -1 && i < idx)); });
      items.forEach((it, i) => { it.classList.toggle('cur', i === idx); it.classList.toggle('done', over || (idx > -1 && i < idx)); });
      if (now) { now.style.left = Math.min(100, (el / TOTAL) * 100) + '%'; now.dataset.t = fmt(el); }
    }
    if (startBtn) startBtn.querySelector('span').textContent = over ? '강의 종료' : '진행 중 · ' + label;
    if (resetBtn) resetBtn.hidden = false;
  }
  if (startBtn) startBtn.addEventListener('click', () => { if (!get()) { set({ start: Date.now() }); render(); window.dxToast && window.dxToast('40분 타이머를 시작했습니다. 모든 페이지 상단에 표시됩니다.'); } });
  if (resetBtn) resetBtn.addEventListener('click', () => { set(null); render(); });
  window.addEventListener('storage', (e) => { if (e.key === KEY) render(); });
  render();
  setInterval(render, 1000);
})();

/* Core principles tabs */
(function () {
  document.querySelectorAll('[data-tabs]').forEach((box) => {
    const tabs = [...box.querySelectorAll('[role=tab]')];
    const show = (t, focus) => {
      tabs.forEach((x) => {
        const on = x === t;
        x.setAttribute('aria-selected', String(on));
        x.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(x.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) t.focus();
    };
    tabs.forEach((t, i) => {
      t.tabIndex = i === 0 ? 0 : -1;
      t.addEventListener('click', () => show(t));
      t.addEventListener('keydown', (e) => {
        const k = e.key;
        let n = null;
        if (k === 'ArrowDown' || k === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
        if (k === 'ArrowUp' || k === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
        if (n) { e.preventDefault(); show(n, true); }
      });
    });
  });
})();
