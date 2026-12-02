/* =========================================================
   Gemini Bridge
   ---------------------------------------------------------
   The original app called /api/prompt/enhance and /api/prompt/diagnose
   on its own server. GitHub Pages can't run a server, so this
   script catches those two requests and calls the Gemini API
   directly from the browser.
   - The API key is stored only in this browser (localStorage).
   - Get a key: https://aistudio.google.com/apikey
   ========================================================= */
(function () {
  const KEY_STORE = 'nsl_gemini_api_key';
  const MODEL_STORE = 'nsl_gemini_model';
  const DEFAULT_MODEL = 'gemini-flash-latest';
  const nativeFetch = window.fetch.bind(window);

  /* ---------- API key modal ---------- */
  function askKey() {
    return new Promise((resolve) => {
      const wrap = document.createElement('div');
      wrap.innerHTML = `
        <div style="position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.45);display:grid;place-items:center;padding:20px;font-family:'Pretendard Variable',Pretendard,sans-serif">
          <div style="width:min(460px,100%);background:#fff;border-radius:20px;padding:28px;box-shadow:0 24px 60px rgba(15,23,42,.25)">
            <div style="font-size:12px;font-weight:700;color:#1A73E8;letter-spacing:.04em">AI 기능 연결</div>
            <h2 style="margin:6px 0 8px;font-size:20px;font-weight:800;color:#0f172a">Gemini API 키를 입력해 주세요</h2>
            <p style="margin:0 0 16px;font-size:14px;line-height:1.65;color:#475569">‘AI 자동 고도화’와 ‘AI 진단’은 선생님의 Gemini API 키로 실행됩니다. 키는 <b>이 브라우저에만</b> 저장되고 다른 곳으로 전송되지 않습니다.</p>
            <input id="nsl-key" type="password" autocomplete="off" placeholder="AIza…" style="width:100%;box-sizing:border-box;padding:12px 14px;border:1px solid #cbd5e1;border-radius:12px;font-size:15px;outline:none" />
            <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener" style="display:inline-block;margin-top:10px;font-size:13px;color:#1A73E8;font-weight:600">무료 API 키 발급받기 (Google AI Studio) →</a>
            <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:22px">
              <button id="nsl-cancel" style="padding:10px 16px;border-radius:999px;border:1px solid #e2e8f0;background:#fff;font-weight:700;font-size:14px;cursor:pointer">취소</button>
              <button id="nsl-ok" style="padding:10px 18px;border-radius:999px;border:0;background:#1A73E8;color:#fff;font-weight:700;font-size:14px;cursor:pointer">저장하고 실행</button>
            </div>
          </div>
        </div>`;
      document.body.appendChild(wrap);
      const input = wrap.querySelector('#nsl-key');
      input.focus();
      const done = (v) => { wrap.remove(); resolve(v); };
      wrap.querySelector('#nsl-cancel').onclick = () => done(null);
      wrap.querySelector('#nsl-ok').onclick = () => {
        const v = input.value.trim();
        if (v) { try { localStorage.setItem(KEY_STORE, v); } catch (e) {} }
        done(v || null);
      };
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') wrap.querySelector('#nsl-ok').click(); });
    });
  }

  async function getKey() {
    let k = null;
    try { k = localStorage.getItem(KEY_STORE); } catch (e) {}
    return k || (await askKey());
  }

  /* ---------- Gemini call ---------- */
  async function callGemini(systemText, userText, schema) {
    const key = await getKey();
    if (!key) throw new Error('Gemini API 키가 없어 AI 기능을 실행하지 않았습니다. 버튼을 다시 누르면 키를 입력할 수 있습니다.');
    let model = DEFAULT_MODEL;
    try { model = localStorage.getItem(MODEL_STORE) || DEFAULT_MODEL; } catch (e) {}
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
    const res = await nativeFetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemText }] },
        contents: [{ role: 'user', parts: [{ text: userText }] }],
        generationConfig: { temperature: 0.6, responseMimeType: 'application/json', responseSchema: schema }
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data?.error?.message || `HTTP ${res.status}`;
      if (res.status === 400 || res.status === 403) { try { localStorage.removeItem(KEY_STORE); } catch (e) {} }
      throw new Error(`Gemini 호출 실패: ${msg}`);
    }
    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
    return JSON.parse(text);
  }

  const SYSTEM = `당신은 대한민국 초등학교 교사를 돕는 수업 설계 및 프롬프트 엔지니어링 전문가입니다.
2022 개정 초등학교 교육과정 성취기준, 3·6·오⁺ 깊이 있는 탐구수업(질문·탐구 전략), 그리고 Gemini Notebook(구 NotebookLM) 스튜디오 기능(AI 오디오 오버뷰, 동영상 개요, 슬라이드 자료, 인포그래픽, 보고서, 마인드맵, 데이터 테이블, 플래시카드, 퀴즈)을 잘 압니다.
모든 출력은 한국어로, 교사가 Gemini Notebook 스튜디오의 '맞춤 설정' 칸에 바로 붙여 넣어 쓸 수 있게 구체적으로 작성합니다. 업로드한 소스에 근거하도록 하고, 소스에 없는 내용은 지어내지 않도록 지시를 포함합니다.`;

  async function enhance(body) {
    const user = `아래 정보를 바탕으로 초안 프롬프트를 고도화하세요.
- 스튜디오: ${body.studioLabel}
- 학년군: ${body.gradeBandLabel}
- 교과: ${body.subjectArea}
- 성취기준: ${body.standardStatement || '(미지정)'}
- 탐구 단계: ${body.inquiryPhase}
- 질문 유형: ${(body.questionTypes || []).join(', ')}
- 탐구 전략: ${body.inquiryStrategy}
- 주제: ${body.topic || '(미지정)'}
- 대상: ${body.audience || '(미지정)'}
- 소스 유형: ${(body.sources || []).join(', ')}
- 고도화 목표: ${body.enhancementGoal}

[초안 프롬프트]
${body.draftPrompt}

출력: enhancedPrompt(완성된 프롬프트 전문), improvements(무엇을 어떻게 다듬었는지 3~5개, 각 한 문장), notebookTip(이 스튜디오에서 결과물 품질을 높이는 실전 팁 한 문장).`;
    return callGemini(SYSTEM, user, {
      type: 'OBJECT',
      properties: {
        enhancedPrompt: { type: 'STRING' },
        improvements: { type: 'ARRAY', items: { type: 'STRING' } },
        notebookTip: { type: 'STRING' }
      },
      required: ['enhancedPrompt', 'improvements', 'notebookTip']
    });
  }

  async function diagnose(body) {
    const user = `교사가 작성한 아래 프롬프트를 진단하고 재설계하세요.
- 대상 스튜디오: ${body.targetStudioLabel}
- 학년군: ${body.gradeBandLabel}
- 목표: ${body.goal}

[원본 프롬프트]
${body.originalPrompt}

진단 기준 4가지(이 이름 그대로 사용): "2022 성취기준·학년 적합성", "질문·탐구 깊이", "자료 근거 통제", "교실 수업 실행 구체성".
각 기준의 status는 "우수", "보통", "개선 필요" 중 하나, feedback은 구체적 근거와 개선 방향 1~2문장.
출력: summary(핵심 진단 요약 2~3문장), criteria(4개), keyChanges(재설계에서 바꾼 핵심 3~5개), upgradedPrompt(재설계된 프롬프트 전문).`;
    return callGemini(SYSTEM, user, {
      type: 'OBJECT',
      properties: {
        summary: { type: 'STRING' },
        criteria: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: { name: { type: 'STRING' }, status: { type: 'STRING' }, feedback: { type: 'STRING' } },
            required: ['name', 'status', 'feedback']
          }
        },
        keyChanges: { type: 'ARRAY', items: { type: 'STRING' } },
        upgradedPrompt: { type: 'STRING' }
      },
      required: ['summary', 'criteria', 'keyChanges', 'upgradedPrompt']
    });
  }

  const json = (obj, status = 200) =>
    new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json' } });

  window.fetch = async function (input, init) {
    const url = typeof input === 'string' ? input : input?.url || '';
    const route = url.includes('/api/prompt/enhance') ? enhance : url.includes('/api/prompt/diagnose') ? diagnose : null;
    if (!route) return nativeFetch(input, init);
    try {
      const body = JSON.parse(init?.body || '{}');
      return json(await route(body));
    } catch (e) {
      return json({ error: e.message || 'AI 요청 처리 중 오류가 발생했습니다.' }, 500);
    }
  };

  /* Reset key: run nslResetGeminiKey() in the console */
  window.nslResetGeminiKey = () => { try { localStorage.removeItem(KEY_STORE); } catch (e) {} return 'Gemini API key removed'; };
})();
