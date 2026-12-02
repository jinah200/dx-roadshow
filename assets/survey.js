/* =========================================================
   Live survey — Gemini Notebook usage level
   ========================================================= */
(function () {
  const root = document.getElementById('survey-app');
  if (!root) return;

  const CFG = Object.assign({ SURVEY_ENDPOINT: '', SESSION: 'default', POLL_MS: 4000 }, window.DX_CONFIG || {});
  const urlSession = new URLSearchParams(location.search).get('s');
  const SESSION = (urlSession || CFG.SESSION).slice(0, 40);
  const ENDPOINT = (CFG.SURVEY_ENDPOINT || '').trim();
  const DEMO = !ENDPOINT;

  const QUESTIONS = [
    {
      id: 'q1',
      title: 'Gemini Notebook을 얼마나 활용하고 계신가요?',
      short: '활용 수준',
      options: [
        { v: 'l1', label: '처음 들어봐요', desc: '오늘 처음 만나요' },
        { v: 'l2', label: '이름만 알아요', desc: '써 본 적은 없어요' },
        { v: 'l3', label: '몇 번 써 봤어요', desc: '자료 요약 정도' },
        { v: 'l4', label: '수업·업무에 자주 써요', desc: '스튜디오 기능까지' },
        { v: 'l5', label: '동료에게 알려줄 수 있어요', desc: '연수·안내 가능' }
      ]
    },
    {
      id: 'q2',
      title: '오늘 가장 해 보고 싶은 활용은 무엇인가요?',
      short: '관심 활용',
      options: [
        { v: 'u1', label: '수업 자료 만들기', desc: '슬라이드·영상 개요' },
        { v: 'u2', label: '복습·확인 활동', desc: '퀴즈·플래시카드' },
        { v: 'u3', label: '교육과정·지도서 분석', desc: '성취기준 정리' },
        { v: 'u4', label: '평가·피드백 지원', desc: '채점 기준·피드백' },
        { v: 'u5', label: '연구·자료 정리', desc: '보고서·마인드맵' }
      ]
    }
  ];
  const LETTERS = ['A', 'B', 'C', 'D', 'E'];

  /* ---------- Local state ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  let clientId = store.get('dx_client_id', null);
  if (!clientId) { clientId = 'c' + Math.random().toString(36).slice(2) + Date.now().toString(36); store.set('dx_client_id', clientId); }
  const MY_KEY = 'dx_my_answer_' + SESSION;
  let mine = store.get(MY_KEY, null);
  let answers = mine ? Object.assign({}, mine) : {};
  let step = 0;
  let results = { total: 0, q1: {}, q2: {} };
  let editing = false;

  /* ---------- Elements ---------- */
  const $ = (s) => root.querySelector(s);
  const formEl = $('.sv-form');
  const doneEl = $('.sv-done');
  const qTitle = $('.sv-q-title');
  const qStep = $('.sv-step');
  const qBar = $('.sv-progress i');
  const optsEl = $('.sv-options');
  const prevBtn = $('.sv-prev');
  const nextBtn = $('.sv-next');
  const resultsEl = document.getElementById('sv-results');
  const totalEls = document.querySelectorAll('[data-sv-total]');
  const statusEls = document.querySelectorAll('[data-sv-status]');
  const presentEl = document.getElementById('sv-present');

  /* ---------- Rendering: question ---------- */
  function renderQuestion() {
    const q = QUESTIONS[step];
    qTitle.textContent = q.title;
    qStep.textContent = `Q${step + 1} / ${QUESTIONS.length}`;
    qBar.style.width = ((step + 1) / QUESTIONS.length) * 100 + '%';
    optsEl.innerHTML = '';
    q.options.forEach((o, i) => {
      const id = `sv-${q.id}-${o.v}`;
      const label = document.createElement('label');
      label.className = 'sv-opt';
      label.htmlFor = id;
      label.innerHTML = `
        <input type="radio" name="${q.id}" id="${id}" value="${o.v}" ${answers[q.id] === o.v ? 'checked' : ''}>
        <span class="sv-key">${LETTERS[i]}</span>
        <span class="sv-txt"><b>${o.label}</b><small>${o.desc}</small></span>
        <span class="sv-check" aria-hidden="true"></span>`;
      label.querySelector('input').addEventListener('change', (e) => {
        answers[q.id] = e.target.value;
        updateNav();
      });
      optsEl.appendChild(label);
    });
    updateNav();
  }
  function updateNav() {
    const q = QUESTIONS[step];
    prevBtn.hidden = step === 0;
    nextBtn.disabled = !answers[q.id];
    nextBtn.textContent = step === QUESTIONS.length - 1 ? (editing ? '응답 수정하기' : '응답 제출하기') : '다음';
  }
  prevBtn.addEventListener('click', () => { if (step > 0) { step--; renderQuestion(); } });
  nextBtn.addEventListener('click', async () => {
    if (step < QUESTIONS.length - 1) { step++; renderQuestion(); return; }
    nextBtn.disabled = true;
    nextBtn.textContent = '제출 중…';
    try {
      await submit();
      mine = Object.assign({}, answers);
      store.set(MY_KEY, mine);
      editing = false;
      showDone();
    } catch (e) {
      nextBtn.disabled = false;
      updateNav();
      toast('제출하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    }
  });
  root.querySelector('.sv-edit').addEventListener('click', () => {
    editing = true; step = 0;
    formEl.hidden = false; doneEl.hidden = true;
    renderQuestion();
  });

  function showDone() {
    formEl.hidden = true; doneEl.hidden = false;
    const list = doneEl.querySelector('.sv-mine');
    list.innerHTML = QUESTIONS.map((q) => {
      const o = q.options.find((x) => x.v === (mine || {})[q.id]);
      return `<li><span>${q.short}</span><b>${o ? o.label : '-'}</b></li>`;
    }).join('');
    renderResults();
  }

  /* ---------- Rendering: results ---------- */
  function barsHTML(q, big) {
    const counts = results[q.id] || {};
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    const max = Math.max(1, ...Object.values(counts));
    return q.options.map((o, i) => {
      const c = counts[o.v] || 0;
      const pct = total ? Math.round((c / total) * 100) : 0;
      const isMine = mine && mine[q.id] === o.v;
      const lead = c > 0 && c === max;
      return `
        <div class="rb ${lead ? 'lead' : ''} ${isMine ? 'mine' : ''}">
          <div class="rb-top">
            <span class="rb-label"><span class="rb-key">${LETTERS[i]}</span>${o.label}${isMine && !big ? '<em>내 응답</em>' : ''}</span>
            <span class="rb-num"><b>${pct}%</b><small>${c}명</small></span>
          </div>
          <div class="rb-track"><i style="width:${total ? (c / total) * 100 : 0}%"></i></div>
        </div>`;
    }).join('');
  }
  function renderResults() {
    if (resultsEl) {
      resultsEl.innerHTML = QUESTIONS.map((q, i) => `
        <div class="rq">
          <div class="rq-head"><span class="rq-no">Q${i + 1}</span><h4>${q.title}</h4></div>
          ${barsHTML(q, false)}
        </div>`).join('');
    }
    setTotal(results.total || 0);
    if (presentEl && !presentEl.hidden) renderPresent();
  }
  /* Total count: count-up + 'bump' animation when it rises */
  let shownTotal = null;
  function setTotal(n) {
    const prev = shownTotal;
    shownTotal = n;
    totalEls.forEach((el) => {
      if (prev === null) { el.textContent = n; return; }
      if (n === prev) return;
      const from = prev, t0 = performance.now(), dur = 700;
      const step = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        el.textContent = Math.round(from + (n - from) * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      if (n > prev) {
        el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
        const host = el.parentElement;
        if (host && el.offsetParent) {
          if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
          const plus = document.createElement('span');
          plus.className = 'plus';
          plus.textContent = '+' + (n - prev);
          plus.style.left = (el.offsetLeft + el.offsetWidth / 2) + 'px';
          plus.style.top = (el.offsetTop - 6) + 'px';
          host.appendChild(plus);
          setTimeout(() => plus.remove(), 1300);
        }
      }
    });
  }
  function renderPresent() {
    presentEl.querySelector('.pv-body').innerHTML = QUESTIONS.map((q, i) => `
      <section class="pv-q">
        <div class="rq-head"><span class="rq-no">Q${i + 1}</span><h3>${q.title}</h3></div>
        ${barsHTML(q, true)}
      </section>`).join('');
  }
  function setStatus(text, live) {
    statusEls.forEach((el) => {
      el.textContent = text;
      el.classList.toggle('live', !!live);
    });
  }

  /* ---------- Data: server / demo ---------- */
  const DEMO_KEY = 'dx_demo_responses_' + SESSION;
  const channel = 'BroadcastChannel' in window ? new BroadcastChannel('dx-survey') : null;

  function demoAggregate() {
    const all = store.get(DEMO_KEY, {});
    const out = { total: 0, q1: {}, q2: {} };
    Object.values(all).forEach((a) => {
      out.total++;
      if (a.q1) out.q1[a.q1] = (out.q1[a.q1] || 0) + 1;
      if (a.q2) out.q2[a.q2] = (out.q2[a.q2] || 0) + 1;
    });
    return out;
  }

  async function submit() {
    const payload = { session: SESSION, clientId, q1: answers.q1, q2: answers.q2 || '' };
    if (DEMO) {
      const all = store.get(DEMO_KEY, {});
      all[clientId] = { q1: payload.q1, q2: payload.q2 };
      store.set(DEMO_KEY, all);
      results = demoAggregate();
      channel && channel.postMessage('update');
      renderResults();
      return;
    }
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'fail');
    results = data;
    renderResults();
  }

  let fails = 0;
  async function poll() {
    if (DEMO) {
      results = demoAggregate();
      renderResults();
      setStatus('데모 모드 · 이 브라우저에서만 집계', false);
      return;
    }
    try {
      const res = await fetch(`${ENDPOINT}?action=results&session=${encodeURIComponent(SESSION)}&t=${Date.now()}`);
      const data = await res.json();
      if (data.ok) {
        results = data;
        renderResults();
        fails = 0;
        const t = new Date();
        setStatus(`실시간 · ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}:${String(t.getSeconds()).padStart(2, '0')} 갱신`, true);
      }
    } catch (e) {
      fails++;
      setStatus('연결 재시도 중…', false);
    }
  }
  let timer = null;
  function startPolling() {
    clearInterval(timer);
    poll();
    timer = setInterval(() => { if (!document.hidden) poll(); }, Math.max(2500, CFG.POLL_MS));
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
  if (channel) channel.onmessage = () => poll();
  window.addEventListener('storage', (e) => { if (e.key === DEMO_KEY) poll(); });

  /* ---------- Presentation mode ---------- */
  function openPresent() {
    if (!presentEl) return;
    presentEl.hidden = false;
    document.body.style.overflow = 'hidden';
    const url = location.href.split('#')[0];
    const qr = presentEl.querySelector('.pv-qr img');
    if (qr && !qr.getAttribute('src')) { qr.onerror = () => { qr.hidden = true; }; } if (qr && !qr.getAttribute('src')) qr.src = 'https://api.qrserver.com/v1/create-qr-code/?size=360x360&margin=0&data=' + encodeURIComponent(url);
    const urlEl = presentEl.querySelector('.pv-url');
    if (urlEl) urlEl.textContent = url.replace(/^https?:\/\//, '');
    renderPresent();
    if (presentEl.requestFullscreen) presentEl.requestFullscreen().catch(() => {});
  }
  function closePresent() {
    if (!presentEl) return;
    presentEl.hidden = true;
    document.body.style.overflow = '';
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  document.querySelectorAll('[data-present]').forEach((b) => b.addEventListener('click', openPresent));
  presentEl && presentEl.querySelector('.pv-close').addEventListener('click', closePresent);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && presentEl && !presentEl.hidden) closePresent(); });
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && presentEl && !presentEl.hidden) { presentEl.hidden = true; document.body.style.overflow = ''; }
  });

  /* ---------- Demo notice ---------- */
  const note = document.getElementById('sv-demo-note');
  if (note) note.hidden = !DEMO;

  function toast(m) { (window.dxToast || alert)(m); }

  /* ---------- Start ---------- */
  if (mine) showDone(); else renderQuestion();
  startPolling();
})();
