// AI 입시 컨설턴트(/guide/ai) — 빠른 시작 질문. [한국어, 영어] 쌍
// ai-consultant/QUICK-START.md는 scripts/gen-consultant-kit.mjs가 이 목록(한국어)에서 만든다.
type KE = [string, string]

export const QUICK_PROMPTS: { title: KE; body: KE }[] = [
  { title: ['지금 내가 할 일 정리', 'What should I do now?'],
    body: ['나는 [학년]이고 [전공]을 희망해. 내 기록은 아래와 같아. 이번 학기에 먼저 해야 할 일을 이유와 함께 정리해 줘. 모르는 건 나에게 물어봐.', 'I’m in [grade] and interested in [major]. My record is below. Tell me what to do first this semester and why. Ask me anything you need to know.'] },
  { title: ['내 스토리 찾기', 'Find my story'],
    body: ['내 원서의 스토리를 찾고 싶어. 한 번에 하나씩 질문해서 내 경험을 끌어내 줘. 다 묻고 나서 내 답에서 반복되는 주제를 짚어 줘. 한 문장 정리는 내가 쓸게.', 'I want to find the story of my application. Ask me one question at a time to draw out my experiences, then point out the themes that repeat in my answers. I’ll write the one-sentence summary myself.'] },
  { title: ['활동 키우기', 'Grow an activity'],
    body: ['내가 하는 활동은 [활동]이야. 기간·역할·주도성·결과로 살펴보고, 이 활동을 한 단계 키우려면 무엇을 할 수 있는지 질문으로 도와줘.', 'My activity is [activity]. Look at it by duration, role, initiative and results, and use questions to help me see how to take it one step further.'] },
  { title: ['활동 설명 다듬기(150자)', 'Tighten an activity description (150 characters)'],
    body: ['아래는 내가 쓴 활동 설명이야. 고쳐 쓰지 말고, 빠진 정보(역할·기간·숫자·결과)를 질문으로 물어봐 줘. 내가 답하면 어느 부분을 넣으면 좋을지만 알려줘.', 'Below is the activity description I wrote. Don’t rewrite it — ask me about what’s missing (role, duration, numbers, results). After I answer, just tell me which parts are worth adding.'] },
  { title: ['개인 에세이 주제 찾기', 'Find a personal essay topic'],
    body: ['Common App 에세이 주제를 찾고 싶어. 나에게 한 번에 하나씩 질문해서 내 경험을 끌어내 줘. 10개쯤 묻고 나서, 내 답에서 반복되는 주제 3가지를 짚어 줘. 글은 내가 써.', 'I want to find a topic for my Common App essay. Ask me one question at a time to draw out my experiences. After about 10, point out 3 themes that repeat in my answers. I’ll do the writing.'] },
  { title: ['내 에세이 초안 읽어 주기', 'Read my essay draft'],
    body: ['아래는 내가 직접 쓴 초안이야. 고쳐 쓰지 말고 (1) 읽고 나서 내가 어떤 사람으로 보이는지 (2) 모호한 문장 (3) 더 구체적으로 쓰면 좋을 곳을 알려줘.', 'Below is a draft I wrote myself. Don’t rewrite it. Tell me (1) what kind of person I come across as, (2) which sentences are vague, and (3) where I should be more specific.'] },
  { title: ['추천서 부탁 준비', 'Prepare to ask for recommendations'],
    body: ['선생님께 추천서를 부탁하려고 해. 누구에게 부탁하면 좋을지 생각할 질문을 해 주고, 선생님께 드릴 \'정리표\'에 넣을 항목을 알려줘. 메일은 내가 쓸게.', 'I’m going to ask teachers for recommendation letters. Ask me questions that help me decide whom to ask, and tell me what to put in the summary sheet I give them. I’ll write the email myself.'] },
  { title: ['목표 학교 비교 질문 만들기', 'Compare my target schools'],
    body: ['내 목표 학교는 [학교들]이야. 공식 자료에 있는 사실로 학교 간 차이를 정리하고, 내가 더 알아봐야 할 질문 5개를 만들어 줘. 합격 가능성은 말하지 마.', 'My target schools are [schools]. Using only facts from official sources, lay out how they differ and give me 5 questions I should research further. Don’t talk about my chances.'] },
  { title: ['지원 방식(ED·EA·RD) 이해하기', 'Understand ED, EA and RD'],
    body: ['각 지원 방식의 뜻과 규칙(합격하면 꼭 가야 하는지, 동시에 낼 수 있는지)을 쉬운 말로 설명해 줘. 어느 학교를 ED로 낼지는 내가 정할 거야. 정할 때 생각할 질문만 알려줘.', 'Explain each application plan and its rules in plain words (is it binding, can I apply elsewhere at the same time). I’ll decide where to apply ED — just give me the questions to think through.'] },
  { title: ['수업 계획 점검', 'Check my course plan'],
    body: ['내가 들은 과목과 들을 과목은 [과목들]이야. 내 희망 전공에서 보통 기대하는 과목과 비교해서 빠진 것이 있는지 알려줘. 학교마다 다르니 확인할 곳도 알려줘.', 'The courses I’ve taken and plan to take are [courses]. Compare them with what my intended major usually expects and tell me if anything is missing. It varies by college, so tell me where to check.'] },
  { title: ['재정지원 이해하기', 'Understand financial aid'],
    body: ['나는 [국제학생 / 미국 시민권·영주권자]야. 재정지원 용어(need-blind, need-aware, CSS Profile, FAFSA, merit)를 쉬운 말로 설명하고, 내 신분에서 무엇을 신청할 수 있는지 알려줘. 금액 추정은 하지 마.', 'I’m [an international student / a U.S. citizen or permanent resident]. Explain the aid terms (need-blind, need-aware, CSS Profile, FAFSA, merit) in plain words and tell me what I can apply for with my status. Don’t estimate amounts.'] },
  { title: ['부모님용: 지금 뭘 도와야 하나', 'For parents: how can I help now?'],
    body: ['자녀는 [학년]이고 상황은 아래와 같아요. 부모가 이번 학기에 챙길 일(서류, 비용, 일정)을 정리해 주세요. 자녀가 직접 해야 하는 일과 구분해 주세요.', 'My child is in [grade] and the situation is below. List what a parent should handle this semester (documents, costs, dates), separate from what my child must do themselves.'] },
]
