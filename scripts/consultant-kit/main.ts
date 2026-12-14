// 지식 파일 생성기 — gen-consultant-kit.mjs가 esbuild로 묶어 실행함. 내용은 전부 사이트 검증 자료에서 그대로 가져옴(새로 쓰지 않음).
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, utimesSync, writeFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { PLANS, TIMELINE, OUTCOMES, REA_RULES, SOURCES as PLAN_SOURCES } from '../../src/guide/applyPlansContent'
import { SCENARIO_GROUPS, SCENARIOS, CA_LIMITS, CA_TIP_GROUPS, OTHER_APPS } from '../../src/guide/applyTipsContent'
import { COMMON_APP_PROMPTS, COMMON_APP_PROMPTS_SOURCE, COMMON_APP_PROMPTS_YEAR, COMMON_APP_WORD_RANGE } from '../../src/data/commonAppPrompts'
import { MUST_DO, mustDoRank } from '../../src/data/mustDo'
import { COURSE_GUIDE_VERIFIED, SUBJECTS, subjectLabel, gradeGuide, cellText, majorCores, rigorSources } from '../../src/data/courseGuide'
import { QUICK_PROMPTS } from '../../src/guide/aiConsultantContent'
import aidRules from '../../src/data/aidRules.json'
import roadmapsKo from '../../src/data/major-roadmaps.json'
import roadmapsEn from '../../src/data/major-roadmaps.en.json'
import programs from '../../src/data/programs.json'

const SITE = 'https://www.uscollegeroadmap.com'
// 언어: gen-consultant-kit.mjs가 한국어·영어를 따로 묶어 run(root, lang)을 부름. I = [한국어, 영어] 쌍에서 고를 자리
let EN = false
let I: 0 | 1 = 0
const L = (ko: string, en: string) => (EN ? en : ko)
const VERDICT = () => ({ no: L('안 됨', 'No'), yes: L('됨', 'Yes'), varies: L('학교마다 다름', 'Varies by school') })
// 출처 이름 중 한국어로만 적힌 것의 영어 이름
const LABEL_EN: Record<string, string> = {
  'Common App — ED 불합격 후 ED II': 'Common App — ED II after not being admitted ED',
  'Common App (대학용 도움말) — 제출 후 지원 방식 변경': 'Common App (member help) — changing the plan after submission',
}
const src = (s: { label: string; url: string }) => `[${EN ? (LABEL_EN[s.label] ?? s.label) : s.label}](${s.url})`

function applyPlans(): string {
  const o: string[] = [L('# 지원 방식(ED·EA·REA·RD·Rolling)과 "이럴 땐 어떻게 되나"', '# Application plans (ED, EA, REA, RD, Rolling) and "what happens if…"'), '',
    L('공식 자료: Common App, NACAC 윤리 기준, College Board BigFuture, 각 대학 입학처 (지원 방식 2026-11-21 확인 · 상황별 규칙 2026-12-13 확인).', 'Official sources: Common App, NACAC Guide to Ethical Practice, College Board BigFuture, and each college’s admissions office (plans checked 2026-11-21 · scenario rules checked 2026-12-13).'),
    L('학교 이름이 붙은 문장은 그 학교 공식 페이지 내용이고, 다른 학교는 다를 수 있어요. 마감 날짜는 원서를 내기 전에 공식 페이지에서 다시 확인해요.', 'A sentence that names a college comes from that college’s official page; other colleges may differ. Re-check deadlines on the official page before applying.'), '',
    L('## 지원 방식 6가지', '## The six application plans'), '']
  for (const p of PLANS) {
    o.push(`### ${p.short} (${p.full}) — ${p.oneLine[I]}`,
      `- ${L('합격하면 꼭 가야 하나', 'Binding if admitted')}: ${p.bindingText[I]}`, `- ${L('다른 학교와 같이', 'Applying elsewhere at the same time')}: ${p.others[I]}`, `- ${L('마감', 'Deadline')}: ${p.deadline[I]} · ${L('결과', 'Decision')}: ${p.decision[I]}`,
      ...p.points.map((x) => `- ${x[I]}`), ...(p.caution ? [`- ${L('주의', 'Caution')}: ${p.caution[I]}`] : []), '')
  }
  o.push(L('## 한 해 흐름', '## The year at a glance'), '', ...TIMELINE.map((x) => `- ${x.when[I]}: ${x.what[I]}`), '',
    L('## 조기 지원 결과 세 가지', '## Three early-application outcomes'), '', ...OUTCOMES.map((x) => `- **${x.title[I]}**: ${x.body[I]}`), '',
    L('## REA·SCEA 학교별로 같이 쓸 수 있는 것', '## What you may apply to alongside REA/SCEA, by college'), '', ...REA_RULES.map((r) => `- **${r.school} (${EN ? r.plan.replace('ED 제한', 'no ED elsewhere') : r.plan})**: ${r.allows[I]} — ${src({ label: L('공식 페이지', 'official page'), url: r.url })}`), '')
  o.push(L(`## 이럴 땐 어떻게 되나 — ${SCENARIOS.length}가지 상황`, `## What happens if… — ${SCENARIOS.length} scenarios`), '')
  for (const g of SCENARIO_GROUPS) {
    o.push(`### ${g.title[I]}`, '')
    for (const s of SCENARIOS.filter((x) => x.group === g.key)) {
      o.push(`**Q. ${s.q[I]}**`, `- ${L('답', 'Answer')}(${VERDICT()[s.verdict]}): ${s.short[I]}`, ...s.points.map((x) => `- ${x[I]}`), `- ${L('출처', 'Sources')}: ${s.sources.map(src).join(' · ')}`, '')
    }
  }
  o.push(L('## 출처', '## Sources'), '', ...PLAN_SOURCES.map((s) => `- ${src(s)}`), '')
  return o.join('\n')
}

function commonApp(): string {
  const o: string[] = [L('# Common App 채우는 법', '# Filling out the Common App'), '', L('공식 자료: Common App 도움말·공식 PDF, 각 대학 입학처 (2026-12-13 확인). 매년 8월 1일 새 시즌에 바뀔 수 있어요.', 'Official sources: Common App help pages and PDFs, and each college’s admissions office (checked 2026-12-13). Things can change when the new season opens on August 1.'), '',
    L('## 숫자로 보는 한도', '## Limits in numbers'), '', ...CA_LIMITS.map((l) => `- **${l.label[I]}: ${l.n}** — ${l.note[I]} (${src(l.src)})`), '']
  for (const g of CA_TIP_GROUPS) o.push(`## ${g.title[I]}`, '', ...g.tips.map((x) => `- **${x.title[I]}** — ${x.body[I]} (${src(x.src)})`), '')
  o.push(L('## Common App을 쓰지 않거나 다른 원서도 받는 학교', '## Colleges that don’t use the Common App or also take other applications'), '', ...OTHER_APPS.map((a) => `- **${a.name}** — ${a.body[I]} (${src(a.src)})`), '',
    L(`## 개인 에세이(Personal Essay) 문항 — ${COMMON_APP_PROMPTS_YEAR}`, `## Personal Essay prompts — ${COMMON_APP_PROMPTS_YEAR}`), '',
    L(`${COMMON_APP_WORD_RANGE}단어. 7개 중 하나를 골라 써요. 아래 영어 문장은 공식 문구 그대로예요. 매년 여름 [공식 페이지](${COMMON_APP_PROMPTS_SOURCE})에서 바뀌었는지 확인해요.`, `${COMMON_APP_WORD_RANGE} words. Choose one of seven. The prompts below are the official wording. Check the [official page](${COMMON_APP_PROMPTS_SOURCE}) each summer for changes.`), '',
    ...COMMON_APP_PROMPTS.map((p) => (EN ? `${p.n}. ${p.en}` : `${p.n}. ${p.en}\n   - 요약: ${p.ko}`)), '')
  return o.join('\n')
}

function courses(): string {
  const o: string[] = [L('# 수업 난이도(rigor)와 전공별 핵심 과목', '# Course rigor and core courses by major'), '', L(`확인일 ${COURSE_GUIDE_VERIFIED}.`, `Checked ${COURSE_GUIDE_VERIFIED}.`), '',
    L('## 대학이 공식적으로 말하는 것 [공식]', '## What colleges officially say [Official]'), '', ...rigorSources.map((r) => `- **${r.who}**: ${EN ? r.en : r.ko} ([${L('출처', 'source')}](${r.url}))`), '',
    L('## 전공별로 챙길 과목 [공식 근거]', '## Courses to cover by major [based on official statements]'), '', L('Yale은 학교에 개설된 과목 안에서만 기대한다고 밝혀요(위). 과목 요건은 학교·전공마다 다르니 목표 학교 페이지에서 확인해요.', 'Yale says it only expects what your school offers (above). Course requirements differ by college and major, so check each target college’s page.'), '',
    ...majorCores.map((m) => `- **${EN ? m.en : m.ko}**: ${m.needs.map((n) => n.label).join(', ')} — ${L('근거', 'based on')}: ${m.source} ([${L('출처', 'source')}](${m.url}))`), '',
    L('## 학년별 과목 흐름 예시 [가이드]', '## Sample course sequence by grade [Guide]'), '', L('공식 요건이 아니라 편집 가이드예요. 학교마다 개설 과목과 순서가 달라요. 칸은 일반 / 심화 / 최상위 순서예요.', 'This is an editorial guide, not an official requirement. Offerings and sequences differ by school. Columns are standard / advanced / most advanced.'), '']
  for (const s of SUBJECTS) {
    o.push(`### ${EN ? subjectLabel[s].en : subjectLabel[s].ko}`, '', L('| 학년 | 일반 | 심화 | 최상위 |', '| Grade | Standard | Advanced | Most advanced |'), '|---|---|---|---|',
      ...([9, 10, 11, 12] as const).map((g) => `| ${g} | ${gradeGuide[s][g].map(cellText).join(' | ')} |`), '')
  }
  return o.join('\n')
}

function timeline(): string {
  const season = { fall: L('가을', 'fall'), spring: L('봄', 'spring'), summer: L('여름', 'summer') } as const
  const o: string[] = [L('# 11~12학년에 꼭 할 일 [가이드]', '# Must-dos for grades 11–12 [Guide]'), '', L('공식 규칙이 아니라 편집 가이드예요. 미국 학년도 순서(가을에 시작)로 적었어요. 날짜와 서류는 학교별 공식 페이지에서 확인해요.', 'This is an editorial guide, not an official rule. It follows the US school year (starting in fall). Check dates and documents on each college’s official page.'),
    L(`"에세이 탭", "가상 Common App", "마감일 입력"은 미국 대입 로드맵(${SITE})의 기능 이름이에요. 그 사이트를 쓰지 않는 학생에게는 같은 일을 자기 노트나 달력에 하라고 말해요.`, `Names like the "Essays tab", "virtual Common App" and "enter your deadline" are features of US College Roadmap (${SITE}). For a student who doesn’t use that site, tell them to do the same thing in their own notes or calendar.`)]
  const sorted = [...MUST_DO].sort((a, b) => mustDoRank(a) - mustDoRank(b))
  let last = ''
  for (const m of sorted) {
    const head = L(`${m.grade}학년 ${season[m.season]}`, `Grade ${m.grade}, ${season[m.season]}`)
    if (head !== last) { o.push('', `## ${head}`, ''); last = head }
    o.push(`- **${m.title()}** — ${m.why()}`)
  }
  o.push('')
  // 사이트 화면용 문구에 있는 분류 용어는 판정으로 쓰지 않도록 안내
  o.push(L('참고: 위 목록에 나오는 reach/match/safety는 학생이 스스로 붙이는 분류 이름이에요. AI가 학생에게 판정해 주는 말로 쓰지 않아요.', 'Note: "reach/match/safety" in the list above are labels students apply themselves. The AI does not use them as a verdict on a student.'), '')
  return o.join('\n')
}

function aid(): string {
  const o: string[] = [L('# 비용·재정지원 규칙', '# Cost and financial aid rules'), '', L(`공식 자료: studentaid.gov, 연방 학자금 핸드북, College Board, 각 대학 (확인일 ${aidRules.verified_at}). 금액은 추정하지 말고 각 학교 Net Price Calculator와 재정지원 페이지를 쓰게 해요.`, `Official sources: studentaid.gov, the Federal Student Aid Handbook, College Board and individual colleges (checked ${aidRules.verified_at}). Don’t estimate amounts — have the student use each college’s Net Price Calculator and financial aid page.`), '']
  for (const r of aidRules.rules) o.push(`- ${EN ? r.statement_en : r.statement_ko} ([${L('출처', 'source')}](${r.source_url}))`)
  o.push('')
  return o.join('\n')
}

function majorRoadmaps(): string {
  const o: string[] = [L('# 전공별 학년 로드맵 [가이드]', '# Grade-by-grade roadmaps by major [Guide]'), '', L('공식 요건이 아니라 편집 가이드예요. 학생의 학교·상황에 맞게 고르고, 과목 요건과 선발 방식은 목표 학교 공식 페이지에서 확인해요.', 'This is an editorial guide, not an official requirement. Adapt it to the student’s school and situation, and check course requirements and admission methods on each target college’s official page.'), '']
  for (const m of Object.values(EN ? roadmapsEn : roadmapsKo) as { title: string; ap: string[]; strong: string; guide: { label: string; text: string }[]; roadmap: Record<string, { academic: string[]; activity: string[] }> }[]) {
    o.push(`## ${m.title}`, '', `- ${L('핵심', 'Key point')}: ${m.strong}`, L('- AP 과목:', '- AP courses:'), ...m.ap.map((a) => `  - ${a}`), ...m.guide.map((g) => `- ${g.label}: ${g.text}`), '')
    for (const g of ['9', '10', '11', '12']) {
      const r = m.roadmap[g]
      if (!r) continue
      o.push(L(`- ${g}학년 — 수업: ${r.academic.join(' / ')} · 활동: ${r.activity.join(' / ')}`, `- Grade ${g} — courses: ${r.academic.join(' / ')} · activities: ${r.activity.join(' / ')}`))
    }
    o.push('')
  }
  return o.join('\n')
}

function programsDoc(): string {
  const st = programs.statements as { college: string; statement_ko: string; statement_en: string; url: string }[]
  const o: string[] = [L('# 대회·여름 프로그램 — 대학이 공식적으로 말한 것', '# Competitions and summer programs — what colleges officially say'), '', L(`각 대학 입학처 공식 페이지 (확인일 ${programs.verified_at}). 프로그램 ${programs.programs.length}개의 자세한 정보(국제학생 참가 가능 여부, 비용, 시기)는 ${SITE}/guide/programs 에 있어요.`, `From each college’s official admissions pages (checked ${programs.verified_at}). Details on ${programs.programs.length} programs (international eligibility, cost, timing) are at ${SITE}/en/guide/programs.`), '',
    ...st.map((s) => `- **${s.college}**: ${EN ? s.statement_en : s.statement_ko} ([${L('출처', 'source')}](${s.url}))`), '']
  return o.join('\n')
}

function siteData(): string {
  const files: [string, string, string][] = [
    ['schools.index.json', '학교 369곳 기본 목록(이름, US News 순위, 주, 전체 합격률, 국제학생 need-blind 여부, 전공 직접 선발)', 'basic list of 369 colleges (name, US News rank, state, overall admit rate, need-blind for international students, direct-admit majors)'],
    ['english.json', '학교별 영어 시험 기준(TOEFL·IELTS·Duolingo 최저·권장 점수, 면제 조건)', 'English test requirements by college (TOEFL/IELTS/Duolingo minimum and recommended scores, waiver conditions)'],
    ['requirements.json', '학교별 고교 과목 요건과 인터뷰', 'high school course requirements and interviews by college'],
    ['app-fees.json', '학교별 지원비와 면제', 'application fees and waivers by college'],
    ['cost.json', '학교별 공식 1년 비용(COA)', 'official one-year cost of attendance (COA) by college'],
    ['usData.json', '미국 시민권·영주권자용 자료(주 내/외 학비, 소득별 순비용, 졸업률, CSS Profile 요구 여부) — College Scorecard', 'data for US citizens and permanent residents (in-state/out-of-state tuition, net price by income, graduation rate, whether CSS Profile is required) — College Scorecard'],
    ['scholarships.json', '학교별 성적 장학금(merit) 요약', 'merit scholarship summaries by college'],
    ['apCredit.json', '학교별 AP 학점 인정', 'AP credit policies by college'],
    ['ap.json', 'AP 과목 43개 안내와 점수 분포 — College Board', 'guide to 43 AP courses with score distributions — College Board'],
    ['programs.json', '대회·여름 프로그램 75개', '75 competitions and summer programs'],
    ['music-schools.json', '음악 학교 23곳(오디션·프리스크린)', '23 music schools (auditions, prescreening)'],
    ['aidRules.json', '재정지원 규칙 — studentaid.gov 등', 'financial aid rules — studentaid.gov and others'],
    ['major-roadmaps.json', '전공별 학년 로드맵(편집 가이드)', 'grade-by-grade roadmaps by major (editorial guide; Korean — the English version is in this kit)'],
    ['major-careers.json', '전공별 진로와 전망 — 미국 노동통계국(BLS)', 'careers and outlook by major — US Bureau of Labor Statistics (BLS)'],
    ['majorTrends.json', '전공 트렌드 — NCES·뉴욕 연준', 'major trends — NCES and the New York Fed'],
    ['essays-that-worked.json', '대학이 공개한 합격 에세이 111편의 요약(원문 링크 포함)', 'summaries of 111 essays that colleges have published (with links to the originals)'],
  ]
  const P = EN ? `${SITE}/en` : SITE
  return [L('# 사이트 공식 자료 주소', '# Where the site’s official data lives'), '', L(`미국 대입 로드맵(${SITE})은 공식 출처에서 확인한 자료를 아래 주소에 그대로 공개해요. 검색·웹 읽기가 되는 AI는 학교별 사실이 필요할 때 여기서 찾고, 각 항목에 붙은 공식 출처 링크와 확인 날짜를 같이 말해요.`, `US College Roadmap (${SITE}) publishes the data it has verified against official sources at the addresses below. An AI that can search or read the web should look here when it needs college-specific facts, and cite the official source link and check date attached to each item. Some text fields in these files are in Korean; numbers, names and source links are language-neutral.`),
    L('값이 비어 있으면(null) 공식 자료에서 확인하지 못한 것이니 지어내지 않아요.', 'An empty value (null) means it could not be confirmed from official sources — do not make one up.'), '',
    ...files.map(([f, ko, en]) => `- ${SITE}/ai/${f} — ${EN ? en : ko}`), '',
    L('사람이 보는 화면:', 'Pages for people:'), `- ${L('학교 목록과 학교별 페이지', 'College list and college pages')}: ${P}/schools`, `- ${L('지원 방식 가이드', 'Application plans guide')}: ${P}/guide/apply`, `- ${L('비용·재정지원', 'Cost and aid')}: ${P}/guide/cost`, `- ${L('영어 시험', 'English tests')}: ${P}/guide/english`, `- ${L('대회·서머', 'Competitions and summer programs')}: ${P}/guide/programs`, `- ${L('수업 난이도', 'Course rigor')}: ${P}/guide/courses`, ''].join('\n')
}

const REFS: { file: string; title: [string, string]; when: [string, string]; make: () => string }[] = [
  { file: '01-apply-plans.md', title: ['지원 방식과 상황별 규칙', 'Application plans and scenario rules'], when: ['ED·EA·REA·RD, 보류·대기·불합격 뒤에 할 수 있는 일, 5월 1일, 합격 취소를 물을 때', 'for questions about ED/EA/REA/RD, what you can do after a deferral, waitlist or denial, May 1, or rescinded admission'], make: applyPlans },
  { file: '02-common-app.md', title: ['Common App 채우는 법', 'Filling out the Common App'], when: ['원서 칸·글자 수·제출·추천인 초대·지원비·에세이 문항을 물을 때', 'for questions about form fields, character limits, submitting, inviting recommenders, fees or essay prompts'], make: commonApp },
  { file: '03-courses.md', title: ['수업 난이도와 전공별 과목', 'Course rigor and courses by major'], when: ['어떤 과목을 들을지, 전공에 필요한 과목을 물을 때', 'for questions about which courses to take or what a major expects'], make: courses },
  { file: '04-timeline.md', title: ['11~12학년에 꼭 할 일', 'Must-dos for grades 11–12'], when: ['지금 학년·시즌에 무엇을 해야 하는지 물을 때', 'for questions about what to do in the current grade and season'], make: timeline },
  { file: '05-aid-rules.md', title: ['비용·재정지원 규칙', 'Cost and financial aid rules'], when: ['FAFSA·CSS Profile·국제학생 재정지원·F-1 일자리를 물을 때', 'for questions about FAFSA, CSS Profile, aid for international students or F-1 work'], make: aid },
  { file: '06-major-roadmaps.md', title: ['전공별 학년 로드맵', 'Roadmaps by major'], when: ['전공에 맞는 과목·활동 계획을 세울 때', 'when planning courses and activities for a major'], make: majorRoadmaps },
  { file: '07-programs.md', title: ['대회·여름 프로그램에 대한 대학의 공식 입장', 'What colleges say about competitions and summer programs'], when: ['여름 프로그램·대회가 입시에 도움이 되는지 물을 때', 'for questions about whether summer programs or competitions help in admissions'], make: programsDoc },
  { file: '08-site-data.md', title: ['사이트 공식 자료 주소', 'Where the site’s official data lives'], when: ['학교별 숫자(영어 점수 기준, 비용, 지원비, 과목 요건 등)가 필요할 때', 'when college-specific numbers are needed (English score requirements, cost, fees, course requirements, etc.)'], make: siteData },
]

// 한국어: ai-consultant/ 바로 아래(주소가 바뀌지 않게 그대로). 영어: ai-consultant/en/ 아래, 스킬 이름은 -en
export function run(root: string, lang: 'ko' | 'en' = 'ko') {
  EN = lang === 'en'
  I = EN ? 1 : 0
  const SKILL = EN ? 'us-college-consultant-en' : 'us-college-consultant'
  const kit = EN ? join(root, 'ai-consultant', 'en') : join(root, 'ai-consultant')
  const skillDir = join(kit, SKILL)
  mkdirSync(kit, { recursive: true })
  const body = readFileSync(join(kit, 'PROMPT.md'), 'utf8').trimEnd()
  rmSync(skillDir, { recursive: true, force: true })
  mkdirSync(join(skillDir, 'references'), { recursive: true })

  const docs = REFS.map((r) => ({ ...r, text: r.make().trimEnd() + '\n' }))
  for (const d of docs) writeFileSync(join(skillDir, 'references', d.file), d.text)

  const refIndex = [L('## 참고 파일', '## Reference files'), '', L('자세한 내용은 아래 파일에 있어요. 질문이 그 주제에 닿으면 먼저 해당 파일을 읽고, 파일에 적힌 출처와 확인 날짜를 함께 말해요.', 'The details are in the files below. When a question touches one of these topics, read that file first and cite the sources and check dates written in it.'), '',
    ...docs.map((d) => `- [${d.title[I]}](references/${d.file}) — ${d.when[I]}`), ''].join('\n')
  const front = ['---', `name: ${SKILL}`,
    L('description: 미국 대학 학부 입시 상담 — 9~12학년 학생과 부모의 상황을 듣고 할 일을 정해 주는 컨설턴트. 스토리·활동(EC)·임팩트·추천서·에세이·지원 방식·재정지원을 공식 자료 근거로 조언. US college admissions counseling.',
      'description: US undergraduate admissions counseling for students in grades 9-12 and their parents. Listens to the situation and sets next steps on story, activities, impact, recommendations, essays, application plans and financial aid, grounded in official sources.'),
    '---', ''].join('\n')
  writeFileSync(join(skillDir, 'SKILL.md'), `${front}\n${body}\n\n${refIndex}`)

  // 빠른 시작 질문 — 사이트 화면(/guide/ai)과 같은 목록
  writeFileSync(join(kit, 'QUICK-START.md'), [L(`# 빠른 시작 질문 ${QUICK_PROMPTS.length}개`, `# ${QUICK_PROMPTS.length} quick-start questions`), '', L('컨설턴트 지침([PROMPT.md](PROMPT.md))을 넣은 대화에서 아래 질문을 복사해 써요. 대괄호 `[ ]` 안은 내 상황으로 바꿔요.', 'Copy these into a chat that has the counselor instructions ([PROMPT.md](PROMPT.md)). Replace the parts in `[ ]` with your own details.'), L('이름·학교 이름·연락처는 적지 않아도 돼요.', 'You don’t need to give your name, school name or contact details.'), '',
    ...QUICK_PROMPTS.map((q, i) => `${i + 1}. **${q.title[I]}**\n   > ${q.body[I]}`), ''].join('\n'))

  // 참고 파일을 하나로 합친 것 — 파일 수가 제한된 곳(ChatGPT 프로젝트 무료 5개 등)에 올리는 용도
  writeFileSync(join(kit, 'knowledge-all.md'), [L('# 미국 대학 입시 컨설턴트 — 참고 자료 모음', '# US college admissions counselor — reference pack'), '', L(`출처: 미국 대입 로드맵(${SITE})이 공식 페이지에서 확인해 둔 자료. 파일마다 확인 날짜가 적혀 있어요.`, `Source: data that US College Roadmap (${SITE}) has verified against official pages. Each section states its check date.`), '',
    ...docs.map((d) => `\n---\n\n${d.text.replace(/^# /, L('# [참고] ', '# [Reference] ')).replace(/^(#{2,5}) /gm, '#$1 ')}`)].join('\n'))

  // zip: 스킬 폴더가 zip 안의 최상위 폴더. 다시 만들어도 내용이 같으면 파일이 바뀌지 않게 시간을 고정
  const fixed = new Date('2026-01-01T00:00:00Z')
  const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? [join(dir, e.name), ...walk(join(dir, e.name))] : [join(dir, e.name)]))
  for (const f of [skillDir, ...walk(skillDir)]) utimesSync(f, fixed, fixed)
  const zip = join(kit, `${SKILL}.zip`)
  rmSync(zip, { force: true })
  execFileSync('zip', ['-X', '-r', '-q', zip, SKILL, '-x', '*.DS_Store'], { cwd: kit })
  console.log(`consultant kit (${lang}): SKILL.md + ${docs.length} references, knowledge-all.md, ${SKILL}.zip`)
}
