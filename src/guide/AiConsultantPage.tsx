import { useEffect, useState, type ReactNode } from 'react'
import { Bot, ChevronDown, ClipboardCopy, Check, Download, ShieldAlert, MessageSquareText, FolderOpen, type LucideIcon } from 'lucide-react'
import { t, getLang } from '../i18n'
import { goBack } from '../lib/router'
import promptKo from '../../ai-consultant/PROMPT.md?raw'
import promptEn from '../../ai-consultant/en/PROMPT.md?raw'
import { QUICK_PROMPTS } from './aiConsultantContent'

// AI 입시 컨설턴트 — ChatGPT·Gemini·Claude에 넣어 쓰는 지침(프롬프트·스킬)과 참고 자료 내려받기 (사용자 승인 2026-12-14). 한국어·영어 두 벌
// 사이트가 AI를 부르지 않음: 학생이 자기 AI에 직접 넣어 쓰는 파일. 플랫폼 설명은 각 회사 공식 도움말 기준(2026-12-14 확인). 나이 제한 표시는 사용자 요청으로 화면에서 뺌
// 묶음은 한국어·영어 두 벌(영어는 ai-consultant/en/). 화면 위 '파일 언어'에서 고른 쪽을 복사·내려받기
type KitLang = 'ko' | 'en'
const KIT: Record<KitLang, { prompt: string; zip: string; zipName: string; folder: string; knowledge: string; knowledgeName: string }> = {
  ko: { prompt: promptKo, zip: '/ai/us-college-consultant.zip', zipName: 'us-college-consultant.zip', folder: 'us-college-consultant', knowledge: '/ai/consultant-knowledge.md', knowledgeName: 'consultant-knowledge.md' },
  en: { prompt: promptEn, zip: '/ai/us-college-consultant-en.zip', zipName: 'us-college-consultant-en.zip', folder: 'us-college-consultant-en', knowledge: '/ai/consultant-knowledge-en.md', knowledgeName: 'consultant-knowledge-en.md' },
}
const GITHUB = 'https://github.com/jyxl0905-oss/us-college-roadmap/tree/main/ai-consultant'
const VERIFIED = '2026-12-14'

function CopyButton({ text, label, id }: { text: string; label: string; id: string }) {
  const [done, setDone] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1800) }
    catch { alert(t('복사하지 못했어요. 아래 GitHub 링크에서 직접 복사해 주세요.', 'Could not copy. Please copy it from the GitHub link below.')) }
  }
  return (
    <button data-copy={id} onClick={() => void copy()} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white active:bg-blue-700">
      {done ? <Check size={15} strokeWidth={2.4} /> : <ClipboardCopy size={15} strokeWidth={2} />}{done ? t('복사됐어요', 'Copied') : label}
    </button>
  )
}
const DownloadLink = ({ href, name, label }: { href: string; name: string; label: string }) => (
  <a href={href} download={name} className="inline-flex items-center gap-1.5 rounded-lg border-2 border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 active:bg-gray-50">
    <Download size={15} strokeWidth={2} />{label}
  </a>
)
const Steps = ({ title, items }: { title: string; items: ReactNode[] }) => (
  <div className="mt-3">
    <p className="text-xs font-semibold text-gray-500">{title}</p>
    <ol className="mt-1 flex list-decimal flex-col gap-1 pl-5 text-sm leading-relaxed text-gray-800">{items.map((x, i) => <li key={i}>{x}</li>)}</ol>
  </div>
)

interface Method { key: string; name: string; tag: string; what: string; install: ReactNode[]; use: ReactNode[]; note?: string; buttons: ReactNode }

export default function AiConsultantPage() {
  const [open, setOpen] = useState<string | null>(null)
  const [quickOpen, setQuickOpen] = useState(false)
  const [kitLang, setKitLang] = useState<KitLang>(getLang() === 'en' ? 'en' : 'ko')
  const kit = KIT[kitLang]
  const qi = kitLang === 'en' ? 1 : 0 // 빠른 시작 질문도 파일 언어를 따라감(AI에 붙여 넣는 글이라서)

  useEffect(() => {
    document.title = t('AI 입시 컨설턴트 — ChatGPT·Gemini·Claude용 무료 프롬프트·스킬 | 미국 대입 로드맵', 'AI admissions counselor — free prompt & skill for ChatGPT, Gemini, Claude | US College Roadmap')
    return () => { document.title = t('미국 대입 로드맵 — 미국 대학 입시 무료 관리 툴', 'US College Roadmap — free US college admissions planner') }
  }, [])

  const copyPrompt = <CopyButton id="prompt" text={kit.prompt} label={t('지침 복사하기', 'Copy the instructions')} />
  const getKnowledge = <DownloadLink href={kit.knowledge} name={kit.knowledgeName} label={t('참고 자료 파일', 'Reference file')} />
  const getZip = <DownloadLink href={kit.zip} name={kit.zipName} label={t('스킬 파일(zip)', 'Skill file (zip)')} />
  const example = kitLang === 'en' ? '“I’m in 10th grade and interested in CS. Where do I start?”' : '"나는 10학년이고 CS에 관심 있어. 뭐부터 하면 돼?"'

  const methods: Method[] = [
    {
      key: 'paste', name: t('붙여 넣기', 'Copy and paste'), tag: t('어느 AI에서든 · 가장 쉬워요', 'Any AI · easiest'),
      what: t('지침을 복사해서 AI와의 새 대화에 붙여 넣는 방법이에요. 설치가 필요 없고 ChatGPT, Gemini, Claude 등 어디서나 돼요.', 'Copy the instructions and paste them into a new chat. Nothing to install, and it works in ChatGPT, Gemini, Claude and others.'),
      install: [
        t('아래 [지침 복사하기]를 눌러요.', 'Tap [Copy the instructions] below.'),
        t('쓰는 AI에서 새 대화를 열고 첫 메시지로 붙여 넣어 보내요.', 'Open a new chat in your AI and send it as the first message.'),
        t('더 정확한 답을 원하면 [참고 자료 파일]을 내려받아 같은 대화에 올려요(선택).', 'For more accurate answers, download the [Reference file] and upload it to the same chat (optional).'),
      ],
      use: [
        <>{t('이어서 내 상황을 적어요. 예: ', 'Then describe your situation. E.g., ')}{example}</>,
        t('새 대화를 열 때마다 지침을 다시 붙여 넣어야 해요.', 'Paste the instructions again whenever you start a new chat.'),
      ],
      buttons: <>{copyPrompt}{getKnowledge}</>,
    },
    {
      key: 'chatgpt', name: 'ChatGPT', tag: t('프로젝트에 넣어 두기', 'Save it in a Project'),
      what: t('ChatGPT의 프로젝트(Project)에 지침과 참고 자료를 넣어 두면, 그 프로젝트 안의 대화는 매번 붙여 넣지 않아도 컨설턴트처럼 답해요.', 'Put the instructions and reference file in a ChatGPT Project, and every chat in that project answers like the counselor without pasting again.'),
      install: [
        t('ChatGPT 왼쪽 메뉴에서 새 프로젝트를 만들어요.', 'Create a new project from the ChatGPT sidebar.'),
        t('프로젝트 설정의 Instructions 칸에 [지침 복사하기]로 복사한 내용을 붙여 넣어요.', 'In the project settings, paste the copied instructions into the Instructions field.'),
        t('[참고 자료 파일]을 내려받아 프로젝트 파일에 올려요. 무료 요금제는 프로젝트당 파일 5개까지라 한 파일로 합쳐 두었어요.', 'Download the [Reference file] and add it to the project files. Free plans allow 5 files per project, so everything is merged into one file.'),
      ],
      use: [<>{t('그 프로젝트 안에서 새 대화를 열고 물어봐요. 예: ', 'Open a new chat inside that project and ask. E.g., ')}{example}</>],
      note: t('맞춤 GPT(Custom GPT)는 2026년 12월 11일에 개인 계정에서 종료돼서 프로젝트로 안내해요.', 'Custom GPTs were retired for personal accounts on Dec 11, 2026, so we use Projects instead.'),
      buttons: <>{copyPrompt}{getKnowledge}</>,
    },
    {
      key: 'gemini', name: 'Gemini', tag: t('스킬로 넣기', 'Add as a skill'),
      what: t('Gemini의 스킬(skill)로 올려 두면 필요할 때 불러 쓸 수 있어요. 예전의 Gem이 스킬로 바뀌었어요.', 'Upload it as a Gemini skill and call it when you need it. Skills replaced the old Gems.'),
      install: [
        t('[스킬 파일(zip)]을 내려받아 압축을 풀어요.', 'Download the [Skill file (zip)] and unzip it.'),
        t('Gemini 웹(gemini.google.com)이나 Mac 앱에서 스킬 만들기 → 파일 올리기를 골라요.', 'In Gemini on the web (gemini.google.com) or the Mac app, choose to create a skill → upload.'),
        t(`압축을 푼 ${kit.folder} 폴더를 올려요.`, `Upload the unzipped ${kit.folder} folder.`),
      ],
      use: [<>{t('대화에서 스킬을 고르고 물어봐요. 예: ', 'Pick the skill in a chat and ask. E.g., ')}{example}</>],
      note: t('스킬 파일 올리기는 Gemini 웹과 Mac 앱에서만 돼요.', 'Skill upload works only on Gemini web and the Mac app.'),
      buttons: <>{getZip}</>,
    },
    {
      key: 'claude', name: 'Claude', tag: t('스킬로 넣기', 'Add as a skill'),
      what: t('Claude의 스킬(skill)로 올려 두면 입시 이야기를 할 때 Claude가 알아서 이 지침과 참고 자료를 써요.', 'Upload it as a Claude skill and Claude uses these instructions and reference files whenever you talk about admissions.'),
      install: [
        t('[스킬 파일(zip)]을 내려받아요. 압축은 풀지 않아요.', 'Download the [Skill file (zip)]. Don’t unzip it.'),
        t('Claude에서 Plugins(예전 화면은 Customize → Skills)로 가서 Add → Upload로 zip 파일을 올려요.', 'In Claude, open Plugins (older layout: Customize → Skills), then Add → Upload and choose the zip.'),
        t('설정(Settings)의 Capabilities에서 코드 실행·파일 만들기 기능이 켜져 있어야 해요.', 'Code execution / file creation must be turned on under Settings → Capabilities.'),
      ],
      use: [<>{t('새 대화에서 그냥 물어봐요. 예: ', 'Just ask in a new chat. E.g., ')}{example}</>],
      buttons: <>{getZip}</>,
    },
  ]

  const facts: [LucideIcon, string, string][] = [
    [MessageSquareText, t('무엇을 해 주나요', 'What it does'), t('학년·전공·성적·활동을 듣고 지금 먼저 할 일 1~3가지를 정해 줘요. 스토리 만들기, 활동(EC)과 임팩트, 추천서, 에세이, 지원 방식(ED·EA·RD), 재정지원을 다뤄요.', 'It listens to your grade, major, grades and activities and picks the 1–3 things to do first. It covers your story, activities and impact, recommendations, essays, application plans (ED/EA/RD) and financial aid.')],
    [ShieldAlert, t('하지 않는 것', 'What it won’t do'), t('합격 가능성을 말하지 않고, 에세이·활동 설명·추천서를 대신 써 주지 않아요. Common App은 AI가 만든 내용을 자기 글처럼 내는 것을 부정행위로 봐요.', 'It doesn’t predict your chances and doesn’t write essays, activity descriptions or recommendations for you. Common App treats submitting AI output as your own work as fraud.')],
  ]

  return (
    <div className="min-h-dvh bg-gray-50">
      <div className="mx-auto max-w-md px-5 py-6 pb-16 lg:max-w-3xl">
        <div className="flex items-center gap-3">
          <button onClick={() => goBack('/')} aria-label={t('뒤로', 'Back')} className="rounded-lg p-2 text-gray-500 active:bg-gray-100">←</button>
          <h1 className="text-xl font-bold text-gray-900">{t('AI 입시 컨설턴트', 'AI admissions counselor')}</h1>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-gray-600">
          {t('ChatGPT, Gemini, Claude 같은 AI가 미국 대학 입시 컨설턴트처럼 상담하게 만드는 지침이에요. 이 사이트가 공식 페이지에서 확인해 둔 자료를 함께 넣었어요. 무료예요.', 'Instructions that make ChatGPT, Gemini or Claude counsel you like a US college admissions counselor, bundled with the official-source data this site has verified. Free.')}
        </p>
        <div data-kit-lang className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-gray-500">{t('파일 언어', 'File language')}</span>
          <div className="inline-flex rounded-lg border-2 border-gray-200 bg-white p-0.5">
            {(['ko', 'en'] as const).map((l) => (
              <button key={l} data-kit-lang-btn={l} onClick={() => setKitLang(l)} aria-pressed={kitLang === l} className={`rounded-md px-3 py-1.5 text-sm font-semibold ${kitLang === l ? 'bg-blue-600 text-white' : 'text-gray-600 active:bg-gray-50'}`}>
                {l === 'ko' ? '한국어' : 'English'}
              </button>
            ))}
          </div>
          <span className="text-xs text-gray-500">{t('지침과 참고 자료가 고른 언어로 나와요. AI는 내가 쓰는 언어로 답해요.', 'The instructions and reference files come in the language you pick. The AI answers in the language you write in.')}</span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 lg:grid-cols-2">
          {facts.map(([Icon, title, body]) => (
            <div key={title} className="rounded-xl border-2 border-gray-200 bg-white px-4 py-3.5">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-gray-900"><Icon size={16} strokeWidth={2} className="text-blue-600" />{title}</p>
              <p className="mt-1 text-sm leading-relaxed text-gray-600">{body}</p>
            </div>
          ))}
        </div>

        <h2 className="mt-7 font-semibold text-gray-900">{t('쓰는 방법 고르기', 'Choose how to use it')}</h2>
        <p className="mt-1 text-xs text-gray-500">{t('하나를 누르면 설명과 설치하는 법, 쓰는 법이 나와요.', 'Tap one to see what it is, how to set it up and how to use it.')}</p>
        <div className="mt-3 flex flex-col gap-2.5">
          {methods.map((m) => {
            const on = open === m.key
            return (
              <div key={m.key} data-method={m.key} className={`rounded-xl border-2 bg-white ${on ? 'border-blue-600' : 'border-gray-200'}`}>
                <button onClick={() => setOpen(on ? null : m.key)} aria-expanded={on} className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left">
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600"><Bot size={18} strokeWidth={2} /></span>
                    <span className="min-w-0">
                      <span className="block text-[15px] font-bold text-gray-900">{m.name}</span>
                      <span className="block text-xs text-gray-500">{m.tag}</span>
                    </span>
                  </span>
                  <ChevronDown size={18} className={`shrink-0 text-gray-400 transition-transform ${on ? 'rotate-180' : ''}`} />
                </button>
                {on && (
                  <div className="border-t border-gray-100 px-4 pb-4 pt-3">
                    <p className="text-sm leading-relaxed text-gray-700">{m.what}</p>
                    <Steps title={t('설치하는 법', 'Set up')} items={m.install} />
                    <Steps title={t('쓰는 법', 'Use')} items={m.use} />
                    {m.note && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">{m.note}</p>}
                    <div className="mt-3 flex flex-wrap gap-2">{m.buttons}</div>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <h2 className="mt-7 font-semibold text-gray-900">{t('빠른 시작 질문', 'Quick-start questions')}</h2>
        <p className="mt-1 text-xs text-gray-500">{t('지침을 넣은 대화에서 복사해 써요. 대괄호 [ ] 안은 내 상황으로 바꿔요.', 'Copy these into a chat that has the instructions. Replace the [ ] parts with your own details.')}</p>
        <div className="mt-3 flex flex-col gap-2">
          {(quickOpen ? QUICK_PROMPTS : QUICK_PROMPTS.slice(0, 3)).map((q, i) => (
            <div key={i} data-quick={i} className="rounded-xl border-2 border-gray-200 bg-white px-4 py-3">
              <p className="text-sm font-semibold text-gray-900">{i + 1}. {q.title[qi]}</p>
              <p className="mt-1 text-sm leading-relaxed text-gray-600">{q.body[qi]}</p>
              <div className="mt-2"><CopyButton id={`quick-${i}`} text={q.body[qi]} label={t('질문 복사', 'Copy')} /></div>
            </div>
          ))}
          {!quickOpen && (
            <button data-quick-more onClick={() => setQuickOpen(true)} className="rounded-xl border-2 border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 active:bg-gray-50">
              {t(`질문 ${QUICK_PROMPTS.length}개 모두 보기`, `Show all ${QUICK_PROMPTS.length} questions`)}
            </button>
          )}
        </div>

        <h2 className="mt-7 font-semibold text-gray-900">{t('쓰기 전에 알아 둘 것', 'Before you use it')}</h2>
        <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-sm leading-relaxed text-gray-700">
          <li>{t('AI는 틀릴 수 있어요. 마감일·금액·점수 기준은 원서를 내기 전에 대학 공식 페이지에서 다시 확인해요.', 'AI can be wrong. Re-check deadlines, costs and score requirements on official college pages before you apply.')}</li>
          <li>{t('이름, 학교 이름, 연락처, 여권·계좌 번호 같은 개인정보는 AI에 넣지 마세요. 상담에 필요 없어요.', 'Don’t give the AI your name, school name, contact details, passport or account numbers. Counseling doesn’t need them.')}</li>
          <li>{t('이 사이트의 AI 도우미와는 다른 기능이에요. 여기서 받은 파일은 내가 쓰는 AI 서비스에 직접 넣는 것이고, 그 대화는 이 사이트로 오지 않아요.', 'This is separate from this site’s AI helper. You put these files into your own AI service, and those chats never come to this site.')}</li>
          <li>{t('어떤 조언도 합격을 보장하지 않아요.', 'No advice guarantees admission.')}</li>
        </ul>

        <p className="mt-4 text-[11px] leading-relaxed text-gray-400">
          {t(`설치 방법은 각 회사 공식 도움말 기준이에요(${VERIFIED} 확인). 화면이 바뀌었으면 붙여 넣기 방법은 어디서나 돼요. 실제 앱에 올려 보는 확인은 아직 하지 못했어요.`, `Setup steps follow each company’s official help pages (checked ${VERIFIED}). If a screen has changed, copy and paste works everywhere. We have not yet test-uploaded to the actual apps.`)}
        </p>

        <a href={GITHUB} target="_blank" rel="noreferrer" className="mt-5 flex items-center justify-between gap-3 rounded-xl border-2 border-gray-200 bg-white px-4 py-3.5 text-sm font-semibold text-gray-800 active:bg-gray-50">
          <span className="flex items-center gap-2"><FolderOpen size={17} strokeWidth={2} />{t('GitHub에서 전체 파일과 출처 보기', 'See all files and sources on GitHub')}</span>
          <span className="text-gray-400">↗</span>
        </a>
      </div>
    </div>
  )
}
