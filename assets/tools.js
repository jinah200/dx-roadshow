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

  /* ---------- 3. High-quality prompt assembler (P · T · Format · Context · Examples) ---------- */
  const pc = document.getElementById('pctfe');
  if (pc) {
    const fields = [...pc.querySelectorAll('textarea[data-k]')];
    const byK = (k) => fields.find((t) => t.dataset.k === k);
    const out = document.getElementById('pctfe-out');
    const ORDER = ['P', 'C', 'T', 'F', 'E'];
    const LABEL = { P: '역할', C: '맥락', T: '작업', F: '형식·어조', E: '예시' };
    const SAMPLE = {
      P: '당신은 20년 경력의 베테랑 상담 교사입니다. 학생 개개인의 장점을 따뜻한 시선으로 바라보는 능력이 탁월합니다.',
      T: "이번 학기 '기후 위기와 대응' 수업을 위한 수행평가 채점 루브릭(평가 기준표)을 작성해 주세요. 작업은 다음 단계로 진행해 주세요.\n1. \n2. \n3. ",
      F: "위의 수업 계획안을 표(Table) 형식으로 정리해 주세요. 열(Column)은 '활동 단계', '교수 활동', '학생 활동', '준비물 및 유의사항'으로 구성하고, 말투는 선생님들께 전달할 공문서처럼 격식 있고 명료한 어조로 작성해 주세요.",
      C: '<초5 과학>의 <물질의 상태 변화> 단원이야. 실험기구가 부족해서 <종이컵, 드라이기 등>만 활용한 5분 내외의 간이 실험을 제안해주고 전체 의견을 에듀테크 도구로 공유할 수 있도록 설계해줘.',
      E: "학생의 성장을 돕는 '샌드위치 피드백(칭찬-개선점-격려)'을 작성할 거야. 아래 예시의 어조와 구조를 참고해서 다른 학생들의 피드백을 작성해 줘.\n예) 논리적인 근거 제시가 매우 탁월합니다. 다만, 반대 의견에 대한 재반박 과정이 보완된다면 설득력이 더 높아질 것 같아요. 다음 토론에서의 활약이 기대됩니다!"
    };
    const saved = store.get('dx_pctfe2', {});
    fields.forEach((t) => { t.value = saved[t.dataset.k] || ''; });
    const build = () => ORDER.map((k) => byK(k)).filter((t) => t && t.value.trim())
      .map((t) => `[${LABEL[t.dataset.k]}]\n${t.value.trim()}`).join('\n\n');
    const refresh = () => {
      const txt = build();
      out.textContent = txt || '위 칸을 채우면 여기에서 한 번에 조립됩니다.';
      out.classList.toggle('empty', !txt);
      const v = {}; fields.forEach((t) => { v[t.dataset.k] = t.value; }); store.set('dx_pctfe2', v);
    };
    pc.addEventListener('input', refresh);
    pc.querySelectorAll('.pf-ex').forEach((b) => b.addEventListener('click', () => {
      const t = byK(b.dataset.k); if (!t) return;
      t.value = SAMPLE[b.dataset.k]; refresh(); t.focus();
    }));
    const clr = document.getElementById('pctfe-clear');
    if (clr) clr.addEventListener('click', () => { fields.forEach((t) => { t.value = ''; }); refresh(); });
    document.getElementById('pctfe-copy').addEventListener('click', (e) => {
      const txt = build();
      if (!txt) { window.dxToast && window.dxToast('먼저 한 칸 이상 채워 주세요.'); return; }
      copy(txt, e.currentTarget);
    });
    refresh();
  }

  /* ---------- Copy buttons for fixed text (data-copy) ---------- */
  document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', () => {
    const el = document.getElementById(b.dataset.copy);
    if (el) copy(el.innerText, b);
  }));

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
