# 글 작업실 스킬 설치

[최신 스킬 ZIP](https://github.com/ko9ma7/blog-writing-studio/releases/latest/download/blog-writing-studio.zip) · [배포 내역과 SHA-256](https://github.com/ko9ma7/blog-writing-studio/releases/latest) · [AI 원고함](https://ko9ma7.github.io/blog-writing-studio/?studio=assistant&v=18)

릴리스에 첨부된 blog-writing-studio.zip을 받으세요. 저장소의 Code → Download ZIP은 개발용입니다. 설치용 ZIP에는 스킬 지침, 작성·검수 도구, 편집기 코드와 글꼴이 함께 있습니다. 로컬 파일 생성에는 Node.js 18 이상이 필요합니다. npm 설치나 API 키는 필요 없습니다. 브라우저가 없어도 로컬 HTML 편집기와 .writing.json을 만들 수 있습니다.

[개인 도구·템플릿·메일 제안 설명서](GUIDE.md) · 만든이 KO9MA LAB (ko9ma7)

## 에이전트에 맡기기

아래 문장을 파일을 다룰 수 있는 에이전트에 전달하세요.

> https://github.com/ko9ma7/blog-writing-studio/releases/latest 에서 blog-writing-studio.zip을 받아 릴리스의 SHA-256과 비교해 줘. 구성 파일을 확인한 뒤 현재 에이전트의 개인 스킬 폴더에 blog-writing-studio를 설치해 줘. 기존 설치가 있으면 먼저 활성 폴더 밖에 백업하고 중복 설치하지 마. SKILL.md와 scripts/editor/index.html을 확인하고 scripts/fill-layout.cjs를 Node로 실행해 양식 목록이 나오는지 확인해 줘.

## 직접 설치

ZIP을 풀면 blog-writing-studio 폴더가 나옵니다. 아래 경로의 skills 폴더 안에 이 폴더를 통째로 넣으세요. ~는 사용자 홈입니다. 설치된 다른 버전이 있으면 먼저 백업합니다. 프로젝트 전용 설치는 해당 프로젝트 루트에서 시작합니다.

| 제품 | 개인 설치 위치 | 프로젝트 전용 |
|---|---|---|
| [Codex](https://developers.openai.com/codex/skills/) | ~/.agents/skills/ | .agents/skills/ |
| [Antigravity](https://antigravity.google/docs/skills/) | ~/.agents/skills/ 또는 ~/.gemini/config/skills/ | .agents/skills/ |
| [Claude Code](https://code.claude.com/docs/en/skills) | ~/.claude/skills/ | .claude/skills/ |

Codex와 Antigravity는 공용 경로에 한 번만 설치해도 됩니다. Antigravity 전용 경로에 같은 이름의 이전 버전이 있으면 해당 버전이 우선합니다. 기존 Codex가 ~/.codex/skills/blog-writing-studio를 이미 인식한다면 그 사본을 갱신하세요.

[Claude 웹](https://support.claude.com/en/articles/12512180-use-skills-in-claude)은 ZIP 그대로 Plugins → Add → Upload plugin에서 업로드합니다. 이전 화면은 Customize → Skills → + → Create skill → Upload a skill입니다. 계정 설정에 따라 코드 실행 및 파일 생성 권한이 필요합니다. 원격 실행 환경은 PC의 원고함과 분리됩니다.

## 설치 확인과 첫 요청

새 대화에서 blog-writing-studio를 지정합니다. 목록에 없으면 앱을 다시 열고 skills/blog-writing-studio/SKILL.md가 한 폴더 더 깊이 들어가 있지 않은지 확인합니다.

> blog-writing-studio로 첨부한 사진과 메모를 바탕으로 초보자가 읽기 쉬운 네이버 블로그 글을 써 줘. 비교표와 소제목을 넣고, 사진 순서와 설명을 점검해 줘. 작업실 AI 원고함에 저장한 다음 다시 열어 확인하고 바로가기와 백업 파일을 줘. 브라우저 연결이 없으면 편집 가능한 HTML과 .writing.json을 만들어 줘. 네이버 발행은 내가 할게.

바로가기는 저장한 브라우저에서만 열립니다. 다른 기기에서는 내 글 → 원고 열기로 .writing.json을 선택합니다. 이전 post.json과 images 폴더는 함께 보관하고 스킬에 변환을 요청하세요.

## 호환 범위

- 네이버 빈 글에서 제목, 소제목 두 크기, 강조, 링크 주소, 기본 인용구, 구분선, 병합 표, 웹 사진과 기호를 확인했습니다. 목록은 기호와 번호가 있는 문단으로 붙으며 코드 블록은 일반 글자로 바뀔 수 있습니다.
- 별도 Chromium에서 추천 19종의 내보내기와 전체·부분 81종의 탭 간 복사, 구형 저장소 이전, 과거 원고 변환과 클립보드 대체 복사를 시험했습니다. 모든 양식을 네이버에서 시험한 것은 아닙니다.
- 사진 묶음은 표로 보냅니다. PC 사진은 PNG로 따로 붙이거나 네이버에 올린 사진을 연결합니다. 작성 중인 개인 사진과 글은 공개 저장소로 자동 전송하지 않습니다. 외부 이미지 표시는 해당 주소에 접속합니다.
- 동영상·MYBOX·파일·장소는 링크, 일정은 표, 스티커는 이모지, 수식은 텍스트로 옮깁니다. 네이버 전용 첨부와 발행 후 보존 여부는 별도로 확인하세요.
