/* =========================================================
   Gemini Notebook screen tour (Tip page)
   ========================================================= */
(function () {
  const nb = document.getElementById('nb');
  const stage = document.getElementById('nb-stage');
  if (!nb || !stage) return;

  const STEPS = [
    {
      title: '노트북 만들기', where: '오른쪽 위',
      desc: '한 단원, 한 주제마다 노트북을 하나씩 만듭니다. 주제가 섞이면 답도 섞입니다.',
      todo: ['오른쪽 위 ‘＋ 노트북 만들기’를 누릅니다', '이름은 “학년 교과_단원”처럼 짓습니다. 예) 5학년 사회_2단원'],
      tip: '연수 자료, 업무 자료도 주제별로 노트북을 나누면 나중에 찾기 쉽습니다.'
    },
    {
      title: '소스 추가', where: '왼쪽 · 출처',
      desc: '노트북이 답의 근거로 삼을 자료를 넣습니다. 무엇을 넣느냐가 답의 질을 정합니다.',
      todo: ['‘＋ 소스 추가’로 PDF, 구글 문서·슬라이드, 웹사이트 주소, 유튜브 링크, 복사한 글을 넣습니다', '‘＋ 메모 만들기’로 내 수업 아이디어를 직접 적어 둘 수도 있습니다'],
      tip: '좋은 소스 3~5개가 어설픈 소스 30개보다 낫습니다.'
    },
    {
      title: '웹에서 소스 찾기', where: '왼쪽 · 검색창',
      desc: '자료가 부족하면 검색창에 주제를 입력해 웹 자료를 찾아 소스로 더할 수 있습니다.',
      todo: ['검색창에 주제를 입력하고 화살표를 누릅니다', '찾은 자료 중 교육청·기관·박물관처럼 출처가 분명한 것만 골라 추가합니다'],
      tip: '빠르게 찾아 주는 만큼, 남길 자료를 고르는 눈이 중요합니다.'
    },
    {
      title: '소스 고르기', where: '왼쪽 · 소스 목록',
      desc: '체크된 소스만 답의 근거가 됩니다. 질문에 맞게 범위를 좁히세요.',
      todo: ['질문과 관련 없는 소스는 체크를 끕니다', '입력창 오른쪽 ‘소스 N개’로 지금 몇 개를 쓰는지 확인합니다'],
      tip: '예시 화면에서는 웹 자료 하나를 꺼서 ‘소스 4개’가 되었습니다.'
    },
    {
      title: '맞춤형 채팅 설정 · 질문하기', where: '가운데 · 입력창',
      desc: '입력창 왼쪽 설정 아이콘에서 답변 방식을 정한 뒤, 질문을 입력합니다.',
      todo: ['설정 아이콘을 눌러 아래 B. 수업용 설정문을 붙여 넣습니다', '질문은 짧아도 됩니다. 대신 누가 볼 자료인지를 밝힙니다. 예) “5학년이 읽을 요약으로”'],
      tip: '한 번 정해 두면 이 노트북의 답에 계속 적용됩니다.'
    },
    {
      title: '답 확인 · 메모에 저장', where: '가운데 · 답변',
      desc: '답 속 작은 숫자(인용)를 누르면 근거가 된 원문 위치가 열립니다.',
      todo: ['핵심 문장마다 인용 번호를 눌러 원문을 확인합니다', '쓸 만한 답은 ‘메모에 저장’으로 남겨 다음 작업의 재료로 씁니다'],
      tip: '확인하지 않은 답은 수업에 쓰지 않는 것이 원칙입니다.'
    },
    {
      title: '스튜디오로 만들기', where: '오른쪽 · 스튜디오',
      desc: '같은 소스로 오디오·영상·슬라이드·퀴즈 등 9가지 산출물을 만듭니다.',
      todo: ['수업 단계에 맞는 버튼을 고릅니다 — 도입은 오디오·동영상, 전개는 슬라이드·마인드맵, 정리는 퀴즈·플래시카드', '맞춤 설정에는 대상·분량·초점을 한두 줄로 적습니다. 설정문은 프롬프트 웹앱이 만들어 줍니다'],
      tip: '같은 설정으로 2~3개 만들어 비교한 뒤 고르세요. (F. 프롬프트보다 안목)'
    },
    {
      title: '함께 쓰기 · 공유', where: '오른쪽 위',
      desc: '완성한 노트북을 동학년 선생님과 함께 쓰면 자료가 쌓입니다.',
      todo: ['오른쪽 위 ‘공유’에서 함께 쓸 사람을 추가합니다', '학생과 공유할 때는 학교 계정 정책을 먼저 확인합니다'],
      tip: '학생 이름·사진 등 개인정보가 담긴 자료는 소스로 넣지 않습니다.'
    }
  ];

  const stepsEl = document.querySelector('.tour-steps');
  const $ = (s) => document.querySelector(s);
  let cur = 0;

  stepsEl.innerHTML = STEPS.map((s, i) =>
    `<button role="tab" data-i="${i}" aria-selected="false"><span class="mono">${i + 1}</span>${s.title}</button>`).join('');
  const stepBtns = [...stepsEl.querySelectorAll('button')];

  function go(i) {
    cur = (i + STEPS.length) % STEPS.length;
    const s = STEPS[cur];
    nb.classList.add('touring');
    nb.querySelectorAll('.tgt').forEach((t) => t.classList.toggle('spot', Number(t.dataset.step) === cur + 1));
    stepBtns.forEach((b, k) => { b.setAttribute('aria-selected', String(k === cur)); b.classList.toggle('done', k < cur); });
    $('.tour-no').textContent = `STEP ${cur + 1} / ${STEPS.length}`;
    $('.tour-where').textContent = s.where;
    $('.tour-title').textContent = s.title;
    $('.tour-desc').textContent = s.desc;
    $('.tour-do').innerHTML = s.todo.map((t) => `<li>${t}</li>`).join('');
    $('.tour-tip').innerHTML = `<span class="mono">TIP</span>${s.tip}`;
    $('#tour-prev').disabled = cur === 0;
    $('#tour-next').textContent = cur === STEPS.length - 1 ? '처음으로' : '다음';
    const card = $('.tour-card');
    card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash');
  }

  stepBtns.forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.i))));
  nb.querySelectorAll('.tgt').forEach((t) => t.addEventListener('click', () => go(Number(t.dataset.step) - 1)));
  $('#tour-prev').addEventListener('click', () => go(cur - 1));
  $('#tour-next').addEventListener('click', () => go(cur + 1));

  /* Shrink the screen proportionally to fit the width */
  const BASE = 1120;
  function fit() {
    const sc = Math.min(1, stage.clientWidth / BASE);
    nb.style.transform = `scale(${sc})`;
    stage.style.height = nb.offsetHeight * sc + 'px';
  }
  window.addEventListener('resize', fit);
  fit();
  go(0);
})();
