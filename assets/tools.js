/* =========================================================
   Practice tools: mission progress · PDF search · P-C-T-F-E assembler · memo pad
   ========================================================= */
(function () {
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const copy = (t, b) => window.dxCopy && window.dxCopy(t, b);

  /* ---------- 1. Mission progress (0/8) ---------- */
  const TOTAL = 8;
  let done = store.get('dx_missions', []);
  const btns = [...document.querySelectorAll('.mission')];
  const countEl = document.getElementById('pc-count');
  const fillEl = document.getElementById('pc-fill');
  const chip = document.getElementById('progress-chip');
  function renderMissions() {
    btns.forEach((b) => {
      const on = done.includes(b.dataset.m);
      b.setAttribute('aria-pressed', String(on));
      b.querySelector('span').textContent = on ? '미션 완료됨' : '미션 완료';
    });
    document.querySelectorAll('.nav-links a').forEach((a) => {
      const n = a.getAttribute('href').replace('#s', '');
      a.classList.toggle('done', done.includes(n));
    });
    if (countEl) countEl.textContent = `${done.length}/${TOTAL}`;
    if (fillEl) fillEl.style.width = (done.length / TOTAL) * 100 + '%';
    if (chip) chip.classList.toggle('all', done.length === TOTAL);
  }
  btns.forEach((b) => b.addEventListener('click', () => {
    const m = b.dataset.m;
    done = done.includes(m) ? done.filter((x) => x !== m) : [...done, m];
    store.set('dx_missions', done);
    renderMissions();
    if (done.length === TOTAL) { window.dxToast && window.dxToast('8단계 미션을 모두 마쳤습니다. 수고하셨습니다!'); window.dxConfetti && window.dxConfetti(chip); }
  }));
  if (chip) chip.addEventListener('click', () => {
    const next = ['1', '2', '3', '4', '5', '6', '7', '8'].find((n) => !done.includes(n));
    const el = document.getElementById(next ? 's' + next : 's8');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  });
  renderMissions();

  /* ---------- 2. Google filetype:pdf search ---------- */
  const form = document.getElementById('sr-form');
  if (form) {
    const input = document.getElementById('sr-input');
    const qEl = document.getElementById('sr-query');
    const gov = document.getElementById('sr-gov');
    const query = () => {
      const kw = input.value.trim() || '질문수업';
      return `${kw} filetype:pdf${gov.getAttribute('aria-pressed') === 'true' ? ' site:go.kr' : ''}`;
    };
    const refresh = () => { qEl.textContent = query(); };
    const open = () => window.open('https://www.google.com/search?q=' + encodeURIComponent(query()), '_blank', 'noopener');
    form.addEventListener('submit', (e) => { e.preventDefault(); refresh(); open(); });
    input.addEventListener('input', refresh);
    document.querySelectorAll('#sr-chips button').forEach((b) => b.addEventListener('click', () => {
      input.value = b.textContent; refresh(); open();
    }));
    gov.addEventListener('click', () => { gov.setAttribute('aria-pressed', String(gov.getAttribute('aria-pressed') !== 'true')); refresh(); });
    document.getElementById('sr-copy').addEventListener('click', (e) => copy(query(), e.currentTarget));
    refresh();
  }

  /* ---------- 3. P-C-T-F-E assembler ---------- */
  const pc = document.getElementById('pctfe');
  if (pc) {
    const fields = [...pc.querySelectorAll('textarea[data-k]')];
    const out = document.getElementById('pctfe-out');
    const LABEL = { P: '역할(Persona)', C: '맥락(Context)', T: '작업(Task)', F: '형식(Format)', E: '예시(Examples)' };
    const SAMPLE = {
      P: '당신은 초등학교 5학년 담임 교사를 돕는 수업 설계 전문가입니다.',
      C: '사회 5-2 2단원을 배우고 있고, 학생들은 역사 용어를 어려워합니다. 업로드한 교과서와 역사용어해설집을 근거로 하세요.',
      T: '단원 도입에 쓸 탐구 질문 5개를 만들어 주세요.',
      F: '표로 정리하고, 열은 ‘질문 · 질문 의도 · 예상 학생 답’으로 해 주세요.',
      E: '‘측우기는 왜 만들었을까?’처럼 이유를 묻는 질문을 포함해 주세요.'
    };
    const saved = store.get('dx_pctfe', {});
    fields.forEach((t) => { t.value = saved[t.dataset.k] || ''; });
    const build = () => {
      const parts = fields.filter((t) => t.value.trim()).map((t) => `[${LABEL[t.dataset.k]}]\n${t.value.trim()}`);
      return parts.join('\n\n');
    };
    const refresh = () => {
      const txt = build();
      out.textContent = txt || '위 칸을 채우면 여기에서 한 번에 조립됩니다.';
      out.classList.toggle('empty', !txt);
      const v = {}; fields.forEach((t) => { v[t.dataset.k] = t.value; }); store.set('dx_pctfe', v);
    };
    pc.addEventListener('input', refresh);
    document.getElementById('pctfe-sample').addEventListener('click', () => { fields.forEach((t) => { t.value = SAMPLE[t.dataset.k]; }); refresh(); });
    document.getElementById('pctfe-clear').addEventListener('click', () => { fields.forEach((t) => { t.value = ''; }); refresh(); });
    document.getElementById('pctfe-copy').addEventListener('click', (e) => {
      const txt = build();
      if (!txt) { window.dxToast && window.dxToast('먼저 한 칸 이상 채워 주세요.'); return; }
      copy(txt, e.currentTarget);
    });
    refresh();
  }

  /* ---------- 4. Classroom memo pad ---------- */
  const memo = document.getElementById('memo');
  if (memo) {
    const state = document.getElementById('memo-state');
    memo.value = store.get('dx_memo', '');
    let t;
    memo.addEventListener('input', () => {
      clearTimeout(t);
      state.textContent = '저장 중…';
      t = setTimeout(() => { store.set('dx_memo', memo.value); state.textContent = '이 브라우저에 자동 저장됨'; }, 400);
    });
    document.getElementById('memo-copy').addEventListener('click', (e) => {
      if (!memo.value.trim()) { window.dxToast && window.dxToast('먼저 메모를 적어 주세요.'); return; }
      copy(memo.value, e.currentTarget);
    });
    document.getElementById('memo-clear').addEventListener('click', () => {
      if (!memo.value) return;
      memo.value = ''; store.set('dx_memo', ''); state.textContent = '메모를 지웠습니다';
    });
  }
})();
