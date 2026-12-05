/* =========================================================
   Opening quiz — Gemini Notebook usage + concept check
   Responses are saved to the Google Sheet (Apps Script) and everyone sees them live.
   ========================================================= */
(function () {
  const root = document.getElementById('quiz-app');
  if (!root) return;

  const ENDPOINT = 'https://script.google.com/macros/s/AKfycbyAv3a-1E1IMP5crRmX__2pQd5xq7JxwVD5gU-ra4RtIYAEXdeDLBGmCv5Lgsg2m9v0/exec';
  const SESSION = (new URLSearchParams(location.search).get('s') || 'dx-quiz-1205').slice(0, 40);
  const POLL_MS = 4000;

  const Q = [
    {
      id: 'q1', short: '활용 수준',
      title: 'Gemini Notebook, 얼마나 써 보셨나요?',
      options: [
        { v: 'l1', label: '처음 들어봐요' },
        { v: 'l2', label: '이름만 알아요' },
        { v: 'l3', label: '몇 번 써 봤어요' },
        { v: 'l4', label: '수업·업무에 자주 써요' },
        { v: 'l5', label: '동료에게 알려줄 수 있어요' }
      ]
    },
    {
      id: 'q2', short: '개념 퀴즈', answer: 'u2',
      title: 'Gemini Notebook은 무엇을 근거로 답할까요?',
      options: [
        { v: 'u1', label: '인터넷 전체 검색 결과' },
        { v: 'u2', label: '내가 올린 소스(자료)' },
        { v: 'u3', label: '최신 뉴스 기사' },
        { v: 'u4', label: '다른 선생님들의 노트북' }
      ],
      explain: '사용자가 올린 소스만을 근거로 답하기 때문에 할루시네이션(환각 현상)을 줄일 수 있습니다.'
    }
  ];
  const TYPES = {
    l1: { icon: '🌱', name: '첫걸음 탐험가', msg: '오늘이 가장 좋은 시작입니다. 소스 하나만 올려 봐도 충분해요.' },
    l2: { icon: '👀', name: '호기심 관찰자', msg: '이름은 익숙하시죠? 오늘 직접 눌러 보며 감을 잡아 보세요.' },
    l3: { icon: '🧭', name: '실전 입문자', msg: '써 본 경험이 있으니 오늘은 스튜디오 맞춤설정까지 가 봅시다.' },
    l4: { icon: '⚙️', name: '현장 활용가', msg: '이미 잘 쓰고 계시네요. 프롬프트 제작기로 한 단계 더 다듬어 보세요.' },
    l5: { icon: '🎓', name: '노트북 멘토', msg: '옆자리 선생님의 든든한 도우미가 되어 주세요!' }
  };
  const L = ['A', 'B', 'C', 'D', 'E'];

  /* ---------- State ---------- */
  const st = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  let clientId = st.get('dx_client_id', null);
  if (!clientId) { clientId = 'c' + Math.random().toString(36).slice(2) + Date.now().toString(36); st.set('dx_client_id', clientId); }
  const MY = 'dx_quiz_' + SESSION;
  let mine = st.get(MY, null);
  let ans = {};
  let step = 0;
  let res = { total: 0, q1: {}, q2: {} };

  const $ = (s) => root.querySelector(s);
  const form = $('.qz-form'), done = $('.qz-done');
  const stepEl = $('.qz-step'), bar = $('.qz-progress i'), title = $('.qz-title'), opts = $('.qz-options'), fb = $('.qz-feedback');
  const nextBtn = $('.qz-next');
  const resultsEls = document.querySelectorAll('[data-qz-results]');
  const totalEls = document.querySelectorAll('[data-qz-total]');
  const rateEls = document.querySelectorAll('[data-qz-rate]');
  const statusEls = document.querySelectorAll('[data-qz-status]');
  const present = document.getElementById('qz-present');

  /* ---------- Questions ---------- */
  function renderQ() {
    const q = Q[step];
    stepEl.textContent = `Q${step + 1} / ${Q.length} · ${q.short}`;
    bar.style.width = ((step + 1) / Q.length) * 100 + '%';
    title.textContent = q.title;
    fb.hidden = true; fb.className = 'qz-feedback';
    opts.innerHTML = q.options.map((o, i) => `
      <button type="button" class="qz-opt" data-v="${o.v}" aria-pressed="false">
        <span class="k">${L[i]}</span><span class="t">${o.label}</span>
      </button>`).join('');
    opts.querySelectorAll('.qz-opt').forEach((b) => b.addEventListener('click', () => pick(b)));
    nextBtn.hidden = true;
  }

  function pick(b) {
    const q = Q[step];
    if (q.answer && ans[q.id]) return; // concept quiz: one answer only
    ans[q.id] = b.dataset.v;
    opts.querySelectorAll('.qz-opt').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    if (q.answer) {
      const ok = b.dataset.v === q.answer;
      opts.querySelectorAll('.qz-opt').forEach((x) => {
        x.disabled = true;
        if (x.dataset.v === q.answer) x.classList.add('right');
        else if (x === b) x.classList.add('wrong');
      });
      fb.hidden = false;
      fb.classList.add(ok ? 'ok' : 'no');
      fb.innerHTML = `<b>${ok ? '정답입니다! 🎉' : '아쉬워요, 정답은 B입니다.'}</b>${q.explain}`;
      if (ok && window.dxConfetti) window.dxConfetti(b);
      nextBtn.textContent = '결과 보기';
    } else {
      nextBtn.textContent = '다음';
    }
    nextBtn.hidden = false;
  }

  nextBtn.addEventListener('click', async () => {
    if (step < Q.length - 1) { step++; renderQ(); return; }
    nextBtn.disabled = true; nextBtn.textContent = '저장 중…';
    try {
      await submit();
      mine = { ...ans }; st.set(MY, mine);
      showDone();
    } catch (e) {
      window.dxToast && window.dxToast('저장하지 못했습니다. 잠시 후 다시 눌러 주세요.');
    } finally { nextBtn.disabled = false; nextBtn.textContent = '결과 보기'; }
  });

  function showDone() {
    form.hidden = true; done.hidden = false;
    const t = TYPES[mine.q1] || TYPES.l1;
    const ok = mine.q2 === Q[1].answer;
    done.querySelector('.qz-type').innerHTML = `
      <span class="qz-type-ic">${t.icon}</span>
      <div><small>나의 Gemini Notebook 유형</small><b>${t.name}</b><p>${t.msg}</p></div>`;
    done.querySelector('.qz-score').innerHTML = ok
      ? '<span class="pill ok">개념 퀴즈 정답</span>'
      : '<span class="pill no">개념 퀴즈 오답 · 정답은 ‘내가 올린 소스’</span>';
    renderResults();
  }
  $('.qz-retry').addEventListener('click', () => {
    ans = {}; step = 0; form.hidden = false; done.hidden = true; renderQ();
  });

  /* ---------- Results ---------- */
  function bars(q, big) {
    const c = res[q.id] || {};
    const total = Object.values(c).reduce((a, b) => a + b, 0);
    const max = Math.max(1, ...Object.values(c));
    return q.options.map((o, i) => {
      const n = c[o.v] || 0, pct = total ? Math.round(n / total * 100) : 0;
      const me = mine && mine[q.id] === o.v;
      const right = q.answer === o.v;
      return `<div class="rb ${n && n === max ? 'lead' : ''} ${right ? 'right' : ''}">
        <div class="rb-top"><span class="rb-l"><span class="rb-k">${L[i]}</span>${o.label}${right ? '<em class="ans">정답</em>' : ''}${me && !big ? '<em>내 응답</em>' : ''}</span><span class="rb-n"><b>${pct}%</b><small>${n}명</small></span></div>
        <div class="rb-track"><i style="width:${total ? n / total * 100 : 0}%"></i></div>
      </div>`;
    }).join('');
  }
  function renderResults() {
    const html = (big) => Q.map((q, i) => `
      <div class="rq"><div class="rq-head"><span class="rq-no">Q${i + 1}</span><h4>${q.title}</h4></div>${bars(q, big)}</div>`).join('');
    resultsEls.forEach((el) => { el.innerHTML = html(el.dataset.qzResults === 'big'); });
    setTotal(res.total || 0);
    const c2 = res.q2 || {}; const t2 = Object.values(c2).reduce((a, b) => a + b, 0);
    const rate = t2 ? Math.round((c2[Q[1].answer] || 0) / t2 * 100) : 0;
    rateEls.forEach((el) => { el.textContent = t2 ? rate + '%' : '–'; });
  }
  let shown = null;
  function setTotal(n) {
    const prev = shown; shown = n;
    totalEls.forEach((el) => {
      if (prev === null || n === prev) { el.textContent = n; return; }
      const from = prev, t0 = performance.now();
      const step = (t) => { const k = Math.min(1, (t - t0) / 700); el.textContent = Math.round(from + (n - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
      if (n > prev) {
        el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
        const p = document.createElement('span'); p.className = 'plus'; p.textContent = '+' + (n - prev);
        el.parentElement.style.position = 'relative'; el.parentElement.appendChild(p);
        setTimeout(() => p.remove(), 1300);
      }
    });
  }
  function status(t, live) { statusEls.forEach((el) => { el.textContent = t; el.classList.toggle('live', !!live); }); }

  /* ---------- Server ---------- */
  async function submit() {
    const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ session: SESSION, clientId, q1: ans.q1, q2: ans.q2 || '' }) });
    const d = await r.json();
    if (!d.ok) throw new Error(d.error || 'fail');
    res = d; renderResults();
  }
  async function poll() {
    try {
      const d = await fetch(`${ENDPOINT}?action=results&session=${encodeURIComponent(SESSION)}&t=${Date.now()}`).then((r) => r.json());
      if (d.ok) {
        res = d; renderResults();
        const t = new Date();
        status(`실시간 · ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}:${String(t.getSeconds()).padStart(2, '0')}`, true);
      }
    } catch (e) { status('연결 재시도 중…', false); }
  }
  setInterval(() => { if (!document.hidden) poll(); }, POLL_MS);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });

  /* ---------- Big-screen view ---------- */
  function openPresent() {
    present.hidden = false; document.body.style.overflow = 'hidden';
    const url = location.href.split('#')[0];
    const img = present.querySelector('.pv-qr img');
    if (!img.getAttribute('src')) { img.onerror = () => { img.hidden = true; }; img.src = 'https://api.qrserver.com/v1/create-qr-code/?size=360x360&margin=0&data=' + encodeURIComponent(url + '#quiz'); }
    present.querySelector('.pv-url').textContent = url.replace(/^https?:\/\//, '');
    renderResults();
    present.requestFullscreen && present.requestFullscreen().catch(() => {});
  }
  function closePresent() {
    present.hidden = true; document.body.style.overflow = '';
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  document.querySelectorAll('[data-qz-present]').forEach((b) => b.addEventListener('click', openPresent));
  present.querySelector('.pv-close').addEventListener('click', closePresent);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !present.hidden) closePresent(); });
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && !present.hidden) { present.hidden = true; document.body.style.overflow = ''; } });

  /* ---------- Start ---------- */
  if (mine) showDone(); else renderQ();
  poll();
})();
