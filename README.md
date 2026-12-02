# DX Roadshow 웹교안

Google for Education · DX Roadshow 연수용 웹교안입니다. (부산광역시교육청)

| 페이지 | 파일 | 내용 |
|---|---|---|
| 01 Welcome | `index.html` | 흐름도 히어로 + 실시간 사전 설문 + 결과 발표 화면(QR) + 오늘의 흐름 |
| 02 Tip | `tip.html` | Gemini Notebook 맞춤형 채팅 설정 프롬프트, 추가 질문 (복사 버튼) |
| 03 프롬프트 웹앱 | `app.html` → `app/` | Notebook Studio Lab 핵심 기능 (사이트 안에서 직접 실행) |

```
dx-roadshow/
├─ index.html  tip.html  app.html  .nojekyll  README.md
├─ assets/        config.js(설정) · style.css · main.js · survey.js
├─ app/           Notebook Studio Lab (index.html · assets/ · img/)
└─ apps-script/   Code.gs  ← 실시간 설문 서버 코드 (깃허브에는 올려도 되고 안 올려도 됨)
```

---

## 1. GitHub Pages로 공개하기

1. GitHub에서 새 저장소를 만듭니다. (예: `dx-roadshow`, Public)
2. **Add file → Upload files**에서 이 폴더 안의 파일·폴더를 **구조 그대로** 끌어다 놓고 Commit 합니다.
3. **Settings → Pages** → Source: `Deploy from a branch`, Branch: `main` / `(root)` → Save
4. 1~2분 뒤 `https://아이디.github.io/dx-roadshow/` 로 접속합니다.

## 2. 실시간 설문

- 설문 서버(Google Apps Script) 주소가 `assets/config.js`에 이미 연결되어 있습니다.
- 응답은 연결한 스프레드시트의 `responses` 시트에 쌓이고, 각 화면은 4초마다 결과를 새로 불러옵니다.
- 같은 사람이 다시 응답하면 마지막 응답만 집계됩니다(브라우저 기준).
- **연수마다 새로 집계**하려면 `config.js`의 `SESSION` 값을 바꾸거나, 주소 뒤에 `?s=1203-busan`처럼 붙여 공유하세요.
- **결과 발표 화면**을 누르면 전체 화면으로 결과와 참여용 QR 코드가 나옵니다. (Esc로 닫기)
- 서버 코드 원본은 `apps-script/Code.gs`에 있습니다.

## 3. 프롬프트 웹앱

Notebook Studio Lab의 핵심 기능(프롬프트 빌더·추천 템플릿·내 보관함)만 담았습니다.
API 키가 필요한 AI 기능은 뺐기 때문에 별도 설정 없이 바로 쓸 수 있습니다.

## 4. 수정 방법

- 문구: 각 HTML 파일에서 바로 수정
- 설문 문항: `assets/survey.js` 위쪽 `QUESTIONS`
- 색·글꼴: `assets/style.css` 맨 위 `:root`
- 교과서 PDF 링크: `tip.html`의 `drive.google.com` 주소
