import { ArrowRight } from 'lucide-react'
import { t } from '../i18n'
import { navigate } from '../lib/router'

// 첫 화면 '이런 것도 할 수 있어요' — 로그인 없이 열리는 화면은 그 화면으로, 나머지는 체험 모드로 연결
export default function WhatsInside({ onStart }: { onStart: () => void }) {
  const login = t('로그인하면 열려요', 'After login')
  const rows: { title: string; body: string; go: () => void; tag?: string }[] = [
    { title: t('AI 학교 추천', 'AI school suggestions'), body: t('적어 둔 성적과 전공을 보고 살펴볼 만한 학교를 골라 줘요. 숫자는 공식 자료 그대로예요.', 'Suggests schools worth a look from your grades and major, with official numbers.'), go: onStart, tag: login },
    { title: t('AI 도우미', 'AI helper'), body: t('궁금한 걸 물어보면 사이트의 공식 자료 안에서 답하고 출처를 보여 줘요.', 'Answers questions from the official data on this site and shows the source.'), go: onStart, tag: login },
    { title: t('마감 캘린더', 'Deadline calendar'), body: t('목표 학교의 ED·EA·RD 시기를 달력 한 장에서 봐요.', 'ED, EA and RD timing for your target schools on one calendar.'), go: onStart, tag: login },
    { title: t('실제 합격 사례', 'Admitted students'), body: t('합격한 학생이 동의하고 직접 알려 준 이야기예요.', 'Shared by admitted students themselves, with consent.'), go: () => navigate('/guide/cases') },
    { title: t('국제학생을 많이 뽑은 학교', 'Schools that admit the most international students'), body: t('지원·합격·신입생·재학 인원 순서로, 대학 공식 자료만 모았어요.', 'Ranked by applicants, admits and enrollment, from official college data only.'), go: () => navigate('/schools/international') },
    { title: t('시즌 체크리스트·리포트', 'Seasonal checklist & report'), body: t('학년에 맞는 이번 시즌 할 일과 6축 밸런스. PDF·Word로 저장돼요.', 'This season’s to-dos for your grade and a 6-axis balance, saved as PDF or Word.'), go: () => navigate('/demo/reports/current') },
  ]
  return (
    <section data-whats-inside>
      <h2 className="text-[26px] font-bold leading-[1.25] tracking-[-0.035em] text-gray-900 md:text-[34px]">{t('이런 것도 할 수 있어요', 'What else is inside')}</h2>
      <div className="mt-5 grid border-t border-gray-200 md:grid-cols-2 md:gap-x-14">
        {rows.map((r) => (
          <button key={r.title} onClick={r.go} className="group flex items-center justify-between gap-4 border-b border-gray-100 py-4 text-left">
            <span className="min-w-0">
              <span className="flex flex-wrap items-baseline gap-x-2 text-base font-semibold text-gray-900">{r.title}{r.tag && <span className="text-xs font-medium text-gray-400">{r.tag}</span>}</span>
              <span className="mt-0.5 block text-sm leading-relaxed text-gray-500">{r.body}</span>
            </span>
            <ArrowRight size={17} className="shrink-0 text-gray-300 group-hover:text-blue-600" />
          </button>
        ))}
      </div>
    </section>
  )
}
