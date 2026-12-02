# DX Roadshow 웹교안

Google for Education · DX Roadshow 연수용 웹교안입니다. (부산광역시교육청)

| 페이지 | 파일 | 내용 |
|---|---|---|
| ❤️ Welcome | `index.html` | 연수 환영 화면 (꽃가루·멜로디·전체화면) + 바로가기 |
| 💎 Tip | `tip.html` | Gemini Notebook 맞춤형 채팅 설정 프롬프트, 추가 질문 (복사 버튼) |
| 🦄 프롬프트 웹앱 | `app.html` | Notebook Studio Lab 웹앱 임베드 |

## GitHub Pages로 공개하기

1. GitHub에서 새 저장소를 만듭니다. (예: `dx-roadshow`, Public)
2. **Add file → Upload files**에서 이 폴더의 파일을 **폴더 구조 그대로** 끌어다 놓고 Commit 합니다.
   - `index.html`, `tip.html`, `app.html`, `.nojekyll`, `assets/` 폴더
3. **Settings → Pages → Build and deployment**에서 Source를 `Deploy from a branch`, Branch를 `main` / `/(root)`로 선택하고 Save.
4. 1~2분 뒤 `https://아이디.github.io/dx-roadshow/` 주소로 접속합니다.

## 수정 방법

- 문구: 각 HTML 파일에서 바로 고치면 됩니다.
- 색·글꼴: `assets/style.css` 맨 위 `:root` 변수.
- 교과서 PDF 링크: `tip.html`의 `drive.google.com` 주소.
- 웹앱 주소: `app.html`의 `notebook-studio-lab.ai.studio` 주소 (두 군데).
