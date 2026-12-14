# 미국 대학 입시 AI 컨설턴트 (스킬 · 프롬프트)

설치하는 법과 쓰는 법을 화면으로 보려면: https://www.uscollegeroadmap.com/guide/ai

ChatGPT, Gemini, Claude 같은 AI가 **미국 대학 입시 컨설턴트처럼** 상담하게 만드는 지침과 참고 자료예요.
[미국 대입 로드맵](https://www.uscollegeroadmap.com)이 공식 페이지에서 확인해 둔 자료를 함께 넣었어요. 무료예요.

*A free instruction set ("skill") plus reference files that make ChatGPT, Gemini or Claude act like a US college admissions counselor. Written in Korean; the AI answers in the language you use.*

## 무엇을 해 주나요

- 학년·전공·성적·활동을 듣고, 지금 먼저 할 일 1~3가지를 정해 줘요.
- 스토리 만들기, 활동(EC) 키우기, 임팩트 보여 주기, 추천서 부탁, 에세이, 지원 방식(ED·EA·RD), 재정지원을 다뤄요.
- 마감일·합격률·금액 같은 사실은 공식 자료에서만 말하고, 모르면 "확인 필요"라고 해요.

## 하지 않는 것

- **합격 가능성을 말하지 않아요.** 확률, 안정권·상향 같은 판정 대신 사실(점수 범위, 합격률)만 말해요.
- **에세이·활동 설명·추천서를 대신 써 주지 않아요.** 질문으로 이야기를 끌어내고, 학생이 쓴 글에 반응해 줘요. Common App은 AI가 만든 내용을 자기 글처럼 내는 것을 부정행위로 봐요([Fraud Policy](https://www.commonapp.org/fraud-policy)).
- 합격을 보장하지 않아요.

## 파일

| 파일 | 내용 |
|---|---|
| [PROMPT.md](PROMPT.md) | 컨설턴트 지침 전체(12장). 어느 AI에든 붙여 넣을 수 있어요. |
| [QUICK-START.md](QUICK-START.md) | 바로 써 볼 수 있는 질문 12개 |
| [knowledge-all.md](knowledge-all.md) | 참고 자료 8개를 한 파일로 합친 것 |
| [us-college-consultant/](us-college-consultant/) | 스킬 폴더: `SKILL.md`(지침) + `references/`(참고 자료 8개) |
| [us-college-consultant.zip](us-college-consultant.zip) | 위 스킬 폴더를 묶은 파일 ([바로 내려받기](https://github.com/jyxl0905-oss/us-college-roadmap/raw/main/ai-consultant/us-college-consultant.zip)) |

참고 자료 8개: 지원 방식과 상황별 규칙 13가지 · Common App 채우는 법 · 수업 난이도와 전공별 과목 · 11~12학년에 꼭 할 일 · 비용·재정지원 규칙 · 전공별 학년 로드맵 · 대회·여름 프로그램에 대한 대학의 공식 입장 · 사이트 공식 자료 주소.

## 쓰는 법

### 1. 가장 쉬운 방법 — 어느 AI에서든 붙여 넣기
1. [PROMPT.md](PROMPT.md)를 열고 전체를 복사해요(오른쪽 위 복사 버튼).
2. 새 대화의 첫 메시지로 붙여 넣고, 이어서 내 상황을 적어요. 예: "나는 10학년이고 CS에 관심 있어. 뭐부터 하면 돼?"
3. 더 정확한 답을 원하면 [knowledge-all.md](knowledge-all.md) 파일도 같이 올려요.

### 2. ChatGPT — 프로젝트(Project)
1. 왼쪽 메뉴에서 새 프로젝트를 만들어요.
2. 프로젝트 설정의 **Instructions** 칸에 [PROMPT.md](PROMPT.md) 내용을 붙여 넣어요.
3. 파일에 [knowledge-all.md](knowledge-all.md)를 올려요. 무료 요금제는 프로젝트당 파일 5개까지라서 한 파일로 합쳐 두었어요.

맞춤 GPT(Custom GPT)는 2026년 12월 11일에 개인 계정에서 종료돼서 쓰지 않아요.

### 3. Gemini — 스킬(Skill)
1. [us-college-consultant.zip](us-college-consultant.zip)을 내려받아 압축을 풀어요.
2. Gemini 웹(또는 Mac 앱)에서 스킬 만들기 → 파일 올리기를 고르고, 압축을 푼 `us-college-consultant` 폴더를 올려요.

스킬 파일 올리기는 Gemini 웹과 Mac 앱에서만 되고, 스킬은 만 18세 이상만 쓸 수 있어요. 18세 미만이면 1번 방법을 써요.

### 4. Claude — 스킬(Skill)
1. [us-college-consultant.zip](us-college-consultant.zip)을 내려받아요(압축을 풀지 않아요).
2. Claude에서 **Plugins**(예전 화면은 Customize > Skills)로 가서 Add → Upload로 zip 파일을 올려요.
3. 설정의 Capabilities에서 코드 실행(파일 만들기) 기능이 켜져 있어야 해요.

Claude는 만 18세 이상만 쓸 수 있어요.

## 나이 제한 (각 회사 공식 약관·도움말, 2026-12-14 확인)

| 서비스 | 나이 |
|---|---|
| ChatGPT | 만 13세 이상(또는 그 나라에서 정한 나이). 18세 미만은 부모·보호자 허락 필요 |
| Gemini | 개인 Google 계정 기준 만 13세 이상(한국은 Google 계정이 만 14세 이상). 스킬 기능은 만 18세 이상 |
| Claude | 만 18세 이상 |

나이가 안 되면 부모님이 부모님 계정으로 쓰면서 같이 보는 방법이 있어요.

## 쓸 때 꼭 알아 둘 것

- **AI는 틀릴 수 있어요.** 마감일·금액·점수 기준은 원서를 내기 전에 대학 공식 페이지에서 다시 확인해요.
- **개인정보를 넣지 마세요.** 이름, 학교 이름, 연락처, 여권·계좌 정보는 필요 없어요.
- 지침의 **[공식]** 은 대학·Common App·정부 공식 페이지에서 확인한 내용이고, **[가이드]** 는 공식 규칙이 아닌 일반적인 상담 방법이에요.
- 참고 자료에는 확인한 날짜가 적혀 있어요. 날짜가 오래된 내용은 공식 페이지를 다시 봐요.
- ChatGPT·Gemini·Claude 앱에 직접 올려서 해 본 확인은 아직 하지 않았어요. 올리는 화면이 다르거나 안 되면 1번 방법(붙여 넣기)은 어디서나 돼요.

## 출처

- 지원 방식·상황별 규칙: Common App, NACAC Guide to Ethical Practice, College Board BigFuture, 각 대학 입학처
- 재정지원: studentaid.gov, 연방 학자금 핸드북(FSA Handbook), College Board(CSS Profile)
- 대학이 보는 것: [MIT — What we look for](https://mitadmissions.org/apply/process/what-we-look-for/), [MIT — 추천서 쓰는 법](https://mitadmissions.org/apply/parents-educators/writingrecs/), [Yale — What Yale Looks For](https://admissions.yale.edu/what-yale-looks-for)
- 수업: Harvard, Princeton, Yale, Caltech, Penn 입학처, College Board
- 문장마다의 출처 링크는 각 참고 파일 안에 있어요.

## 고치는 법 (운영자용)

- 지침은 `PROMPT.md`만 고쳐요.
- 참고 자료는 사이트 자료(`src/data`, `src/guide`)에서 자동으로 만들어져요. 직접 고치지 않아요.
- 고친 뒤 저장소 맨 위 폴더에서 아래 명령을 돌리면 스킬 폴더, `knowledge-all.md`, zip이 다시 만들어져요.

```bash
node scripts/gen-consultant-kit.mjs
```
