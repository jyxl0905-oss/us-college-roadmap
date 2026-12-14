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
import roadmaps from '../../src/data/major-roadmaps.json'
import programs from '../../src/data/programs.json'

const SITE = 'https://www.uscollegeroadmap.com'
const SKILL = 'us-college-consultant'
const VERDICT = { no: '안 됨', yes: '됨', varies: '학교마다 다름' } as const
const src = (s: { label: string; url: string }) => `[${s.label}](${s.url})`

function applyPlans(): string {
  const o: string[] = ['# 지원 방식(ED·EA·REA·RD·Rolling)과 "이럴 땐 어떻게 되나"', '',
    '공식 자료: Common App, NACAC 윤리 기준, College Board BigFuture, 각 대학 입학처 (지원 방식 2026-11-21 확인 · 상황별 규칙 2026-12-13 확인).',
    '학교 이름이 붙은 문장은 그 학교 공식 페이지 내용이고, 다른 학교는 다를 수 있어요. 마감 날짜는 원서를 내기 전에 공식 페이지에서 다시 확인해요.', '',
    '## 지원 방식 6가지', '']
  for (const p of PLANS) {
    o.push(`### ${p.short} (${p.full}) — ${p.oneLine[0]}`,
      `- 합격하면 꼭 가야 하나: ${p.bindingText[0]}`, `- 다른 학교와 같이: ${p.others[0]}`, `- 마감: ${p.deadline[0]} · 결과: ${p.decision[0]}`,
      ...p.points.map((x) => `- ${x[0]}`), ...(p.caution ? [`- 주의: ${p.caution[0]}`] : []), '')
  }
  o.push('## 한 해 흐름', '', ...TIMELINE.map((x) => `- ${x.when[0]}: ${x.what[0]}`), '',
    '## 조기 지원 결과 세 가지', '', ...OUTCOMES.map((x) => `- **${x.title[0]}**: ${x.body[0]}`), '',
    '## REA·SCEA 학교별로 같이 쓸 수 있는 것', '', ...REA_RULES.map((r) => `- **${r.school} (${r.plan})**: ${r.allows[0]} — ${src({ label: '공식 페이지', url: r.url })}`), '')
  o.push('## 이럴 땐 어떻게 되나 — 13가지 상황', '')
  for (const g of SCENARIO_GROUPS) {
    o.push(`### ${g.title[0]}`, '')
    for (const s of SCENARIOS.filter((x) => x.group === g.key)) {
      o.push(`**Q. ${s.q[0]}**`, `- 답(${VERDICT[s.verdict]}): ${s.short[0]}`, ...s.points.map((x) => `- ${x[0]}`), `- 출처: ${s.sources.map(src).join(' · ')}`, '')
    }
  }
  o.push('## 출처', '', ...PLAN_SOURCES.map((s) => `- ${src(s)}`), '')
  return o.join('\n')
}

function commonApp(): string {
  const o: string[] = ['# Common App 채우는 법', '', '공식 자료: Common App 도움말·공식 PDF, 각 대학 입학처 (2026-12-13 확인). 매년 8월 1일 새 시즌에 바뀔 수 있어요.', '',
    '## 숫자로 보는 한도', '', ...CA_LIMITS.map((l) => `- **${l.label[0]}: ${l.n}** — ${l.note[0]} (${src(l.src)})`), '']
  for (const g of CA_TIP_GROUPS) o.push(`## ${g.title[0]}`, '', ...g.tips.map((x) => `- **${x.title[0]}** — ${x.body[0]} (${src(x.src)})`), '')
  o.push('## Common App을 쓰지 않거나 다른 원서도 받는 학교', '', ...OTHER_APPS.map((a) => `- **${a.name}** — ${a.body[0]} (${src(a.src)})`), '',
    `## 개인 에세이(Personal Essay) 문항 — ${COMMON_APP_PROMPTS_YEAR}`, '',
    `${COMMON_APP_WORD_RANGE}단어. 7개 중 하나를 골라 써요. 아래 영어 문장은 공식 문구 그대로예요. 매년 여름 [공식 페이지](${COMMON_APP_PROMPTS_SOURCE})에서 바뀌었는지 확인해요.`, '',
    ...COMMON_APP_PROMPTS.map((p) => `${p.n}. ${p.en}\n   - 요약: ${p.ko}`), '')
  return o.join('\n')
}

function courses(): string {
  const o: string[] = ['# 수업 난이도(rigor)와 전공별 핵심 과목', '', `확인일 ${COURSE_GUIDE_VERIFIED}.`, '',
    '## 대학이 공식적으로 말하는 것 [공식]', '', ...rigorSources.map((r) => `- **${r.who}**: ${r.ko} ([출처](${r.url}))`), '',
    '## 전공별로 챙길 과목 [공식 근거]', '', 'Yale은 학교에 개설된 과목 안에서만 기대한다고 밝혀요(위). 과목 요건은 학교·전공마다 다르니 목표 학교 페이지에서 확인해요.', '',
    ...majorCores.map((m) => `- **${m.ko}**: ${m.needs.map((n) => n.label).join(', ')} — 근거: ${m.source} ([출처](${m.url}))`), '',
    '## 학년별 과목 흐름 예시 [가이드]', '', '공식 요건이 아니라 편집 가이드예요. 학교마다 개설 과목과 순서가 달라요. 칸은 일반 / 심화 / 최상위 순서예요.', '']
  for (const s of SUBJECTS) {
    o.push(`### ${subjectLabel[s].ko}`, '', '| 학년 | 일반 | 심화 | 최상위 |', '|---|---|---|---|',
      ...([9, 10, 11, 12] as const).map((g) => `| ${g} | ${gradeGuide[s][g].map(cellText).join(' | ')} |`), '')
  }
  return o.join('\n')
}

function timeline(): string {
  const season = { fall: '가을', spring: '봄', summer: '여름' } as const
  const o: string[] = ['# 11~12학년에 꼭 할 일 [가이드]', '', '공식 규칙이 아니라 편집 가이드예요. 미국 학년도 순서(가을에 시작)로 적었어요. 날짜와 서류는 학교별 공식 페이지에서 확인해요.', `"에세이 탭", "가상 Common App", "마감일 입력"은 미국 대입 로드맵(${SITE})의 기능 이름이에요. 그 사이트를 쓰지 않는 학생에게는 같은 일을 자기 노트나 달력에 하라고 말해요.`]
  const sorted = [...MUST_DO].sort((a, b) => mustDoRank(a) - mustDoRank(b))
  let last = ''
  for (const m of sorted) {
    const head = `${m.grade}학년 ${season[m.season]}`
    if (head !== last) { o.push('', `## ${head}`, ''); last = head }
    o.push(`- **${m.title()}** — ${m.why()}`)
  }
  o.push('')
  // 사이트 화면용 문구에 있는 분류 용어는 판정으로 쓰지 않도록 안내
  o.push('참고: 위 목록에 나오는 reach/match/safety는 학생이 스스로 붙이는 분류 이름이에요. AI가 학생에게 판정해 주는 말로 쓰지 않아요.', '')
  return o.join('\n')
}

function aid(): string {
  const o: string[] = ['# 비용·재정지원 규칙', '', `공식 자료: studentaid.gov, 연방 학자금 핸드북, College Board, 각 대학 (확인일 ${aidRules.verified_at}). 금액은 추정하지 말고 각 학교 Net Price Calculator와 재정지원 페이지를 쓰게 해요.`, '']
  for (const r of aidRules.rules) o.push(`- ${r.statement_ko} ([출처](${r.source_url}))`)
  o.push('')
  return o.join('\n')
}

function majorRoadmaps(): string {
  const o: string[] = ['# 전공별 학년 로드맵 [가이드]', '', '공식 요건이 아니라 편집 가이드예요. 학생의 학교·상황에 맞게 고르고, 과목 요건과 선발 방식은 목표 학교 공식 페이지에서 확인해요.', '']
  for (const m of Object.values(roadmaps) as { title: string; ap: string[]; strong: string; guide: { label: string; text: string }[]; roadmap: Record<string, { academic: string[]; activity: string[] }> }[]) {
    o.push(`## ${m.title}`, '', `- 핵심: ${m.strong}`, '- AP 과목:', ...m.ap.map((a) => `  - ${a}`), ...m.guide.map((g) => `- ${g.label}: ${g.text}`), '')
    for (const g of ['9', '10', '11', '12']) {
      const r = m.roadmap[g]
      if (!r) continue
      o.push(`- ${g}학년 — 수업: ${r.academic.join(' / ')} · 활동: ${r.activity.join(' / ')}`)
    }
    o.push('')
  }
  return o.join('\n')
}

function programsDoc(): string {
  const st = programs.statements as { college: string; statement_ko: string; url: string }[]
  const o: string[] = ['# 대회·여름 프로그램 — 대학이 공식적으로 말한 것', '', `각 대학 입학처 공식 페이지 (확인일 ${programs.verified_at}). 프로그램 ${programs.programs.length}개의 자세한 정보(국제학생 참가 가능 여부, 비용, 시기)는 ${SITE}/guide/programs 에 있어요.`, '',
    ...st.map((s) => `- **${s.college}**: ${s.statement_ko} ([출처](${s.url}))`), '']
  return o.join('\n')
}

function siteData(): string {
  const files: [string, string][] = [
    ['schools.index.json', '학교 369곳 기본 목록(이름, US News 순위, 주, 전체 합격률, 국제학생 need-blind 여부, 전공 직접 선발)'],
    ['english.json', '학교별 영어 시험 기준(TOEFL·IELTS·Duolingo 최저·권장 점수, 면제 조건)'],
    ['requirements.json', '학교별 고교 과목 요건과 인터뷰'],
    ['app-fees.json', '학교별 지원비와 면제'],
    ['cost.json', '학교별 공식 1년 비용(COA)'],
    ['usData.json', '미국 시민권·영주권자용 자료(주 내/외 학비, 소득별 순비용, 졸업률, CSS Profile 요구 여부) — College Scorecard'],
    ['scholarships.json', '학교별 성적 장학금(merit) 요약'],
    ['apCredit.json', '학교별 AP 학점 인정'],
    ['ap.json', 'AP 과목 43개 안내와 점수 분포 — College Board'],
    ['programs.json', '대회·여름 프로그램 75개'],
    ['music-schools.json', '음악 학교 23곳(오디션·프리스크린)'],
    ['aidRules.json', '재정지원 규칙 — studentaid.gov 등'],
    ['major-roadmaps.json', '전공별 학년 로드맵(편집 가이드)'],
    ['major-careers.json', '전공별 진로와 전망 — 미국 노동통계국(BLS)'],
    ['majorTrends.json', '전공 트렌드 — NCES·뉴욕 연준'],
    ['essays-that-worked.json', '대학이 공개한 합격 에세이 111편의 요약(원문 링크 포함)'],
  ]
  return ['# 사이트 공식 자료 주소', '', `미국 대입 로드맵(${SITE})은 공식 출처에서 확인한 자료를 아래 주소에 그대로 공개해요. 검색·웹 읽기가 되는 AI는 학교별 사실이 필요할 때 여기서 찾고, 각 항목에 붙은 공식 출처 링크와 확인 날짜를 같이 말해요.`,
    '값이 비어 있으면(null) 공식 자료에서 확인하지 못한 것이니 지어내지 않아요.', '',
    ...files.map(([f, d]) => `- ${SITE}/ai/${f} — ${d}`), '',
    '사람이 보는 화면:', `- 학교 목록과 학교별 페이지: ${SITE}/schools`, `- 지원 방식 가이드: ${SITE}/guide/apply`, `- 비용·재정지원: ${SITE}/guide/cost`, `- 영어 시험: ${SITE}/guide/english`, `- 대회·서머: ${SITE}/guide/programs`, `- 수업 난이도: ${SITE}/guide/courses`, ''].join('\n')
}

const REFS: { file: string; title: string; when: string; make: () => string }[] = [
  { file: '01-apply-plans.md', title: '지원 방식과 상황별 규칙', when: 'ED·EA·REA·RD, 보류·대기·불합격 뒤에 할 수 있는 일, 5월 1일, 합격 취소를 물을 때', make: applyPlans },
  { file: '02-common-app.md', title: 'Common App 채우는 법', when: '원서 칸·글자 수·제출·추천인 초대·지원비·에세이 문항을 물을 때', make: commonApp },
  { file: '03-courses.md', title: '수업 난이도와 전공별 과목', when: '어떤 과목을 들을지, 전공에 필요한 과목을 물을 때', make: courses },
  { file: '04-timeline.md', title: '11~12학년에 꼭 할 일', when: '지금 학년·시즌에 무엇을 해야 하는지 물을 때', make: timeline },
  { file: '05-aid-rules.md', title: '비용·재정지원 규칙', when: 'FAFSA·CSS Profile·국제학생 재정지원·F-1 일자리를 물을 때', make: aid },
  { file: '06-major-roadmaps.md', title: '전공별 학년 로드맵', when: '전공에 맞는 과목·활동 계획을 세울 때', make: majorRoadmaps },
  { file: '07-programs.md', title: '대회·여름 프로그램에 대한 대학의 공식 입장', when: '여름 프로그램·대회가 입시에 도움이 되는지 물을 때', make: programsDoc },
  { file: '08-site-data.md', title: '사이트 공식 자료 주소', when: '학교별 숫자(영어 점수 기준, 비용, 지원비, 과목 요건 등)가 필요할 때', make: siteData },
]

export function run(root: string) {
  const kit = join(root, 'ai-consultant')
  const skillDir = join(kit, SKILL)
  const body = readFileSync(join(kit, 'PROMPT.md'), 'utf8').trimEnd()
  rmSync(skillDir, { recursive: true, force: true })
  mkdirSync(join(skillDir, 'references'), { recursive: true })

  const docs = REFS.map((r) => ({ ...r, text: r.make().trimEnd() + '\n' }))
  for (const d of docs) writeFileSync(join(skillDir, 'references', d.file), d.text)

  const refIndex = ['## 참고 파일', '', '자세한 내용은 아래 파일에 있어요. 질문이 그 주제에 닿으면 먼저 해당 파일을 읽고, 파일에 적힌 출처와 확인 날짜를 함께 말해요.', '',
    ...docs.map((d) => `- [${d.title}](references/${d.file}) — ${d.when}`), ''].join('\n')
  const front = ['---', `name: ${SKILL}`,
    'description: 미국 대학 학부 입시 상담 — 9~12학년 학생과 부모의 상황을 듣고 할 일을 정해 주는 컨설턴트. 스토리·활동(EC)·임팩트·추천서·에세이·지원 방식·재정지원을 공식 자료 근거로 조언. US college admissions counseling.',
    '---', ''].join('\n')
  writeFileSync(join(skillDir, 'SKILL.md'), `${front}\n${body}\n\n${refIndex}`)

  // 빠른 시작 질문 — 사이트 화면(/guide/ai)과 같은 목록
  writeFileSync(join(kit, 'QUICK-START.md'), ['# 빠른 시작 질문 12개', '', '컨설턴트 지침([PROMPT.md](PROMPT.md))을 넣은 대화에서 아래 질문을 복사해 써요. 대괄호 `[ ]` 안은 내 상황으로 바꿔요.', '이름·학교 이름·연락처는 적지 않아도 돼요.', '',
    ...QUICK_PROMPTS.map((q, i) => `${i + 1}. **${q.title[0]}**\n   > ${q.body[0]}`), ''].join('\n'))

  // 참고 파일을 하나로 합친 것 — 파일 수가 제한된 곳(ChatGPT 프로젝트 무료 5개 등)에 올리는 용도
  writeFileSync(join(kit, 'knowledge-all.md'), ['# 미국 대학 입시 컨설턴트 — 참고 자료 모음', '', `출처: 미국 대입 로드맵(${SITE})이 공식 페이지에서 확인해 둔 자료. 파일마다 확인 날짜가 적혀 있어요.`, '',
    ...docs.map((d) => `\n---\n\n${d.text.replace(/^# /, '# [참고] ').replace(/^(#{2,5}) /gm, '#$1 ')}`)].join('\n'))

  // zip: 스킬 폴더가 zip 안의 최상위 폴더. 다시 만들어도 내용이 같으면 파일이 바뀌지 않게 시간을 고정
  const fixed = new Date('2026-01-01T00:00:00Z')
  const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? [join(dir, e.name), ...walk(join(dir, e.name))] : [join(dir, e.name)]))
  for (const f of [skillDir, ...walk(skillDir)]) utimesSync(f, fixed, fixed)
  const zip = join(kit, `${SKILL}.zip`)
  rmSync(zip, { force: true })
  execFileSync('zip', ['-X', '-r', '-q', zip, SKILL, '-x', '*.DS_Store'], { cwd: kit })
  console.log(`consultant kit: SKILL.md + ${docs.length} references, knowledge-all.md, ${SKILL}.zip`)
}
