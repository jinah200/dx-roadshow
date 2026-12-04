/* =========================================================
   Prompt builders
   - Picking options completes the sentence.
   - The default selection matches the lecture's original prompt.
   ========================================================= */
(function () {
  /* Korean particle helper: 을/를, 이/가, 은/는, 와/과, 으로/로 */
  function hasBatchim(word) {
    const ch = String(word).trim().slice(-1);
    const code = ch.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0;
    return /[013678LMNlmn]$/.test(ch);
  }
  const J = {
    eul: (w) => w + (hasBatchim(w) ? '을' : '를'),
    i: (w) => w + (hasBatchim(w) ? '이' : '가')
  };
  const GRADES = ['1학년', '2학년', '3학년', '4학년', '5학년', '6학년'];

  const B = {
    /* ---- 2. Convergent question ---- */
    conv: {
      fields: [
        { id: 'grade', label: '눈높이', type: 'chips', options: ['기본', ...GRADES], value: '기본' },
        { id: 'count', label: '정리 개수', type: 'chips', options: ['기본', '3가지', '5가지', '7가지'], value: '기본' },
        { id: 'format', label: '형식', type: 'chips', options: ['기본', '표로', '한 문장씩', '마인드맵 구조로'], value: '기본' },
        { id: 'cite', label: '출처도 함께', type: 'toggle', value: false }
      ],
      render: (v) => {
        let s = '이 문서들의 공통적인 핵심은 뭐야?';
        const p = [];
        if (v.grade !== '기본') p.push(`초등학교 ${v.grade} 눈높이로`);
        if (v.count !== '기본') p.push(`${v.count}로`);
        if (v.format !== '기본') p.push(v.format);
        if (p.length) s += ' ' + p.join(' ') + ' 정리해줘.';
        if (v.cite) s += ' 각 내용의 출처도 함께 알려줘.';
        return s;
      }
    },

    /* ---- 2. Divergent question ---- */
    div: {
      fields: [
        { id: 'who', label: '대상', type: 'chips', options: ['학생들', '저학년 학생들', '고학년 학생들', '동료 선생님들'], value: '학생들' },
        { id: 'n', label: '개수', type: 'chips', options: ['3가지', '5가지', '7가지'], value: '5가지' },
        { id: 'kind', label: '활동 성격', type: 'chips', options: ['색다른', '놀이 중심', '토론 중심', '만들기 중심', '몸으로 하는'], value: '색다른' },
        { id: 'cond', label: '조건 (여러 개 선택)', type: 'multi', options: ['준비물 없이', '10분 안에', '모둠 활동으로', '에듀테크 활용'], value: [] }
      ],
      render: (v) => {
        let s = `이 주제를 가지고 ${J.i(v.who)} 좋아할 만한 ${v.n} ${v.kind} 활동을 제안해줘.`;
        if (v.cond.length) s += ` 조건: ${v.cond.join(', ')}.`;
        return s;
      }
    },

    /* ---- 4. Chat customization ---- */
    chat: {
      fields: [
        { id: 'grade', label: '학년', type: 'chips', options: GRADES, value: '5학년' },
        { id: 'role', label: '역할', type: 'chips', options: ['수업 설계 전문가', '평가·피드백 도우미', '학급 운영 도우미', '업무 문서 도우미'], value: '수업 설계 전문가' },
        { id: 'basis', label: '근거', type: 'chips', options: ['2022 개정 교육과정 성취기준', '업로드한 소스', '학교 교육계획'], value: '2022 개정 교육과정 성취기준' },
        { id: 'format', label: '답변 형식', type: 'chips', options: ['기본', '표 중심', '글머리 기호'], value: '기본' },
        { id: 'easy', label: '어려운 용어 쉽게 풀기', type: 'toggle', value: true },
        { id: 'infer', label: '추론은 ‘추론’ 표시', type: 'toggle', value: true },
        { id: 'cite', label: '소스 근거 함께 제시', type: 'toggle', value: true }
      ],
      render: (v) => {
        let s = `당신은 초등학교 ${v.grade} 담임 교사를 돕는 ${v.role}입니다. 모든 답변은 ${v.basis}에 근거하여 작성하세요. `;
        s += v.easy ? `학생 수준은 초등학교 ${v.grade}이며, 어렵거나 생소한 용어는 쉽게 풀어서 설명하세요.` : `학생 수준은 초등학교 ${v.grade}입니다.`;
        if (v.infer && v.cite) s += ' 소스에 없는 내용을 추론할 경우 ‘추론’이라고 명시하고, 소스 내 근거를 반드시 함께 제시하세요.';
        else if (v.infer) s += ' 소스에 없는 내용을 추론할 경우 ‘추론’이라고 명시하세요.';
        else if (v.cite) s += ' 답변마다 소스 내 근거를 함께 제시하세요.';
        if (v.format === '표 중심') s += ' 답변은 표 형식으로 정리하세요.';
        if (v.format === '글머리 기호') s += ' 답변은 글머리 기호로 정리하세요.';
        return s;
      }
    },

    /* ---- 5. Briefing doc ---- */
    brief: {
      fields: [
        { id: 'grade', label: '학년', type: 'chips', options: GRADES, value: '5학년' },
        { id: 'src', label: '자료', type: 'chips', options: ['교과서 단원', '수업 자료', '연수 자료'], value: '교과서 단원' },
        { id: 'n', label: '핵심 내용 개수', type: 'chips', options: ['3가지', '5가지', '7가지'], value: '5가지' },
        { id: 'one', label: '‘오늘의 핵심 한 줄’ 넣기', type: 'toggle', value: true }
      ],
      render: (v) => {
        const unit = v.src === '교과서 단원' ? '단원' : '자료';
        let s = `1. 업로드한 ${J.eul(v.src)} 초등학교 ${J.i(v.grade)} 이해할 수 있는 쉬운 말로 정리해줘.\n`;
        s += `2. 이 ${unit}에서 꼭 알아야 할 핵심 내용 ${v.n}를 한 문장씩 정리해줘.`;
        if (v.one) s += `\n3. 마지막에 '오늘의 핵심 한 줄'로 ${unit} 전체를 한 문장으로 요약해줘.`;
        return s;
      }
    },

    /* ---- 5. Study guide ---- */
    guide: {
      fields: [
        { id: 'level', label: '눈높이', type: 'chips', options: ['초등학교', '초등 저학년', '초등 중학년', '초등 고학년'], value: '초등학교' },
        { id: 'items', label: '함께 넣을 것 (여러 개 선택)', type: 'multi', options: ['정의와 쉬운 예시 한 문장', '핵심 질문', '낱말 풀이', '생활 속 연결'], value: ['정의와 쉬운 예시 한 문장'] }
      ],
      render: (v) => {
        const items = v.items.length ? v.items : ['정의와 쉬운 예시 한 문장'];
        return `${v.level} 눈높이의 ${J.eul(items.join(', '))} 함께 넣어줘.`;
      }
    },

    /* ---- 5. Flashcards ---- */
    flash: {
      fields: [
        { id: 'grade', label: '학년', type: 'chips', options: GRADES, value: '5학년' },
        { id: 'n', label: '장수', type: 'chips', options: ['10장', '15장', '20장'], value: '10장' },
        { id: 'by', label: '정리 기준', type: 'chips', options: ['시대별', '개념별', '인물별', '사건별'], value: '시대별' },
        { id: 'quiz', label: '퀴즈도 만들기', type: 'toggle', value: true }
      ],
      render: (v) => {
        const content = { 시대별: '대표적인 사건이나 인물', 개념별: '핵심 뜻과 예시', 인물별: '한 일과 남긴 것', 사건별: '원인과 결과' }[v.by];
        const quiz = { 시대별: '흐름을 알 수 있는 중요한 유물, 유적에 대한 퀴즈', 개념별: '이해를 확인하는 퀴즈', 인물별: '인물을 알아맞히는 퀴즈', 사건별: '일어난 순서를 맞히는 퀴즈' }[v.by];
        let s = `업로드한 교과서 단원으로 초등학교 ${v.grade} 복습용 플래시카드 ${v.n}을 만들어줘.\n`;
        s += `1. 각 ${v.by}로 ${J.eul(content)} 정리해줘.\n2. 초등학생이 이해할 수 있는 쉬운 말로 써줘.`;
        if (v.quiz) s += `\n3. 각 ${v.by}로 ${quiz}도 만들어줘.`;
        return s;
      }
    },

    /* ---- 5. Slides ---- */
    slide: {
      fields: [
        { id: 'style', label: '스타일', type: 'chips', options: ['깔끔하고 세련되면서 약간의 귀여움을 추가한 스타일', '차분하고 전문적인 스타일', '밝고 발랄한 스타일', '손그림 느낌의 따뜻한 스타일'], value: '깔끔하고 세련되면서 약간의 귀여움을 추가한 스타일' },
        { id: 'size', label: '글자', type: 'chips', options: ['크게', '읽기 편한 크기로'], value: '크게' },
        { id: 'img', label: '이미지', type: 'chips', options: ['어울리게 매칭', '꼭 필요한 곳에만'], value: '어울리게 매칭' },
        { id: 'num', label: '우측 하단 번호 영역', type: 'toggle', value: true },
        { id: 'outline', label: '개요 (수업 흐름을 적어 넣으세요)', type: 'text', placeholder: '예) 1. 도입: 오늘의 질문  2. 전개: 핵심 개념 3가지  3. 정리: 퀴즈', value: '' }
      ],
      render: (v) => {
        let s = '교육자료 슬라이드를 다음 개요에 맞게 만들어줘.\n';
        s += `1. 스타일은 ${v.style}\n`;
        s += `2. 텍스트는 ${v.size} 처리하고 이미지는 ${v.img === '어울리게 매칭' ? '어울리게 매칭해줘.' : '꼭 필요한 곳에만 넣어줘.'}`;
        if (v.num) s += '\n3. 우측 하단 영역은 모든 슬라이드에서 동일한 단색으로 처리해줘.(슬라이드 번호를 넣어줘)';
        s += '\n<개요>';
        if (v.outline.trim()) s += '\n' + v.outline.trim();
        return s;
      }
    },

    /* ---- 5. Infographic ---- */
    info: {
      fields: [
        { id: 'src', label: '자료', type: 'chips', options: ['첨부 PDF', '교과서 단원', '업로드한 자료'], value: '첨부 PDF' },
        { id: 'goal', label: '목적', type: 'chips', options: ['학생들이 한눈에 이해할 수 있도록', '복습에 쓸 수 있도록', '학부모님께 안내할 수 있도록'], value: '학생들이 한눈에 이해할 수 있도록' },
        { id: 'dir', label: '방향', type: 'chips', options: ['가로형', '세로형'], value: '가로형' },
        { id: 'tone', label: '어조', type: 'chips', options: ['담백하고 명확한', '친근하고 다정한'], value: '담백하고 명확한' },
        { id: 'point', label: '하단 강조 포인트', type: 'toggle', value: true },
        { id: 'char', label: '캐릭터 (선택 · 비워 두면 빠집니다)', type: 'text', placeholder: '예) 직접 만든 캐릭터, 아기 고양이', value: '' }
      ],
      render: (v) => {
        let s = `<${v.src}>의 핵심 내용을 <${v.goal}> ${v.dir} 인포그래픽 구조로 정리해 주세요.\n`;
        if (v.char.trim()) s += `학생들이 좋아하는 귀여운 캐릭터 [${v.char.trim()}]로 제작해주세요.\n`;
        s += '1. 메인 제목: (강렬하고 짧게)\n2. 한 줄 요약: (전체 내용을 관통하는 핵심 문장)\n3. 짧은 설명: (초등학생도 이해할 수 있는 1~2줄 문장)\n추천 아이콘/이미지 키워드';
        if (v.point) s += '\n- 하단 강조 포인트: 학생들이 꼭 기억해야 할 주의사항이나 핵심 단어 1개';
        s += `\n[제약사항] 모든 텍스트는 군더더기 없이 ${v.tone} 어조로 작성해 주세요.`;
        return s;
      }
    },

    /* ---- 6. Ask Gemini ---- */
    ask: {
      fields: [
        { id: 'studio', label: '만들 산출물', type: 'chips', options: ['인포그래픽', '슬라이드 자료', '퀴즈', '플래시카드', 'AI 오디오 오버뷰', '동영상 개요', '마인드맵', '보고서'], value: '인포그래픽' },
        { id: 'purpose', label: '목적', type: 'chips', options: ['기본', '학생들이 이해하기 쉬운', '복습에 좋은', '수업 도입에 쓸'], value: '기본' }
      ],
      render: (v) => {
        const target = v.purpose === '기본' ? v.studio : `${v.purpose} ${v.studio}`;
        return `Gemini Notebook에서 ${J.eul(target)} 잘 만들게 하려면 어떻게 프롬프트를 넣으면 좋을까요?`;
      }
    },

    /* ---- 6. Skill ---- */
    skill: {
      fields: [
        { id: 'studio', label: '스킬로 만들 산출물', type: 'chips', options: ['슬라이드', '인포그래픽', '퀴즈', '플래시카드', '오디오 오버뷰', '마인드맵', '보고서'], value: '슬라이드' }
      ],
      render: (v) => `Gemini Notebook에서 ${J.eul(v.studio)} 효과적으로 생성하기 위한 프롬프트를 제작하는 스킬을 제작해주세요.`
    }
  };

  /* ---------- Rendering ---------- */
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function mount(el) {
    const key = el.dataset.builder;
    const cfg = B[key];
    if (!cfg) return;
    const defaults = {};
    cfg.fields.forEach((f) => { defaults[f.id] = Array.isArray(f.value) ? [...f.value] : f.value; });
    let v = JSON.parse(JSON.stringify(defaults));

    const title = el.dataset.title || '';
    el.innerHTML = `
      ${title ? `<div class="bd-head"><span class="bd-title">${esc(title)}</span><button class="bd-reset" type="button">강의 예시로 되돌리기</button></div>` : `<div class="bd-head bd-head-only"><button class="bd-reset" type="button">강의 예시로 되돌리기</button></div>`}
      <div class="bd-fields">
        ${cfg.fields.map((f) => fieldHTML(key, f)).join('')}
      </div>
      <div class="bd-out">
        <div class="bd-out-top"><span>완성된 프롬프트</span><button class="copy" type="button">복사</button></div>
        <p class="bd-text" aria-live="polite"></p>
      </div>`;

    const textEl = el.querySelector('.bd-text');
    const update = () => { textEl.textContent = cfg.render(v); syncUI(); };

    function syncUI() {
      cfg.fields.forEach((f) => {
        const wrap = el.querySelector(`[data-f="${f.id}"]`);
        if (!wrap) return;
        if (f.type === 'chips') wrap.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v[f.id])));
        if (f.type === 'multi') wrap.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(v[f.id].includes(b.dataset.v))));
        if (f.type === 'toggle') wrap.querySelector('button').setAttribute('aria-pressed', String(!!v[f.id]));
        if (f.type === 'text') { const t = wrap.querySelector('textarea'); if (t.value !== v[f.id]) t.value = v[f.id]; }
      });
    }

    el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || !el.contains(b)) return;
      if (b.classList.contains('bd-reset')) { v = JSON.parse(JSON.stringify(defaults)); update(); return; }
      if (b.classList.contains('copy')) { window.dxCopy && window.dxCopy(textEl.textContent, b); return; }
      const wrap = b.closest('[data-f]');
      if (!wrap) return;
      const f = cfg.fields.find((x) => x.id === wrap.dataset.f);
      if (f.type === 'chips') v[f.id] = b.dataset.v;
      if (f.type === 'multi') {
        const i = v[f.id].indexOf(b.dataset.v);
        if (i > -1) v[f.id].splice(i, 1); else v[f.id].push(b.dataset.v);
      }
      if (f.type === 'toggle') v[f.id] = !v[f.id];
      update();
    });
    el.addEventListener('input', (e) => {
      const t = e.target.closest('textarea');
      if (!t) return;
      v[t.closest('[data-f]').dataset.f] = t.value;
      textEl.textContent = cfg.render(v);
    });
    update();
  }

  function fieldHTML(key, f) {
    if (f.type === 'toggle') {
      return `<div class="bd-field bd-toggle" data-f="${f.id}"><button type="button" class="tg" aria-pressed="false"><i></i>${esc(f.label)}</button></div>`;
    }
    if (f.type === 'text') {
      return `<div class="bd-field bd-wide" data-f="${f.id}"><label class="bd-label" for="bd-${key}-${f.id}">${esc(f.label)}</label><textarea id="bd-${key}-${f.id}" rows="2" placeholder="${esc(f.placeholder || '')}"></textarea></div>`;
    }
    const long = f.options.some((o) => o.length > 14);
    return `<div class="bd-field ${long ? 'bd-wide' : ''}" data-f="${f.id}">
      <span class="bd-label">${esc(f.label)}</span>
      <div class="chips" role="group" aria-label="${esc(f.label)}">${f.options.map((o) => `<button type="button" data-v="${esc(o)}" aria-pressed="false">${esc(o)}</button>`).join('')}</div>
    </div>`;
  }

  document.querySelectorAll('[data-builder]').forEach(mount);
  window.dxBuilders = B;
})();
