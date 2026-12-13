import { ExternalLink, FileText } from 'lucide-react'
import { t } from '../i18n'
import { COMMON_APP_PROMPTS_SOURCE, COMMON_APP_WORD_RANGE } from '../data/commonAppPrompts'
import { CA_LIMITS, CA_TIP_GROUPS, OTHER_APPS, type Src } from './applyTipsContent'

// Common App 사용 팁 — 최대 몇 곳까지 지원할 수 있는지, 칸별 한도, 제출·추천서·지원비에서 자주 놓치는 것 (Common App 공식 도움말·PDF 기준)
const Link = ({ s }: { s: Src }) => <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-[11px] text-blue-600 underline">{s.label}<ExternalLink size={9} /></a>

export default function CommonAppTab() {
  return (
    <>
      <h2 className="mt-4 flex items-center gap-1.5 text-sm font-bold text-gray-900"><FileText size={16} strokeWidth={2} />{t('Common App 쓸 때 알아 둘 것', 'Common App: what to know')}</h2>
      <p className="mt-1 text-[12.5px] leading-relaxed text-gray-600">
        {t('Common App은 원서 하나로 여러 미국 대학에 지원하는 사이트예요. 아래는 Common App 공식 도움말과 안내 자료에 나온 내용만 모은 거예요 (2026-27 시즌 기준).', 'Common App lets you apply to many U.S. colleges with one application. Everything below comes from Common App’s own help pages and guides (2026–27 season).')}
      </p>

      {/* 숫자로 보는 한도 */}
      <div className="mt-3 grid grid-cols-2 gap-2">
        {CA_LIMITS.map((x) => (
          <div key={x.n + x.label[1]} className="rounded-2xl border-2 border-gray-200 bg-white px-3.5 py-3">
            <p className="text-[11.5px] font-semibold text-gray-500">{t(x.label[0], x.label[1])}</p>
            <p className="text-2xl font-extrabold tabular-nums leading-tight text-gray-900">{t(`최대 ${x.n}`, `Up to ${x.n}`)}</p>
            <p className="mt-1 text-[11.5px] leading-snug text-gray-600">{t(x.note[0], x.note[1])}</p>
            <p className="mt-1"><Link s={x.src} /></p>
          </div>
        ))}
      </div>
      <p className="mt-2 rounded-xl bg-gray-100 px-3 py-2 text-[12px] leading-relaxed text-gray-700">
        {t(`공통 에세이(Personal Essay)는 7개 주제 중 하나를 골라 ${COMMON_APP_WORD_RANGE}단어로 써요. 필수인지 선택인지는 학교마다 달라요.`, `The personal essay: choose one of 7 prompts, ${COMMON_APP_WORD_RANGE} words. Whether it’s required is set by each college.`)}{' '}
        <Link s={{ label: 'Common App', url: COMMON_APP_PROMPTS_SOURCE }} />
      </p>

      {CA_TIP_GROUPS.map((g) => (
        <div key={g.key}>
          <h3 className="mt-5 text-sm font-bold text-gray-900">{t(g.title[0], g.title[1])}</h3>
          <div className="mt-2 flex flex-col gap-1.5">
            {g.tips.map((x) => (
              <div key={x.title[1]} className="rounded-xl border-2 border-gray-200 bg-white px-3.5 py-2.5">
                <p className="text-[13px] font-bold text-gray-900">{t(x.title[0], x.title[1])}</p>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-gray-700">{t(x.body[0], x.body[1])}</p>
                <p className="mt-1"><Link s={x.src} /></p>
              </div>
            ))}
          </div>
        </div>
      ))}

      <h3 className="mt-5 text-sm font-bold text-gray-900">{t('Common App이 아니거나, 다른 원서도 받는 학교', 'Schools with their own or additional applications')}</h3>
      <div className="mt-2 flex flex-col gap-1.5">
        {OTHER_APPS.map((x) => (
          <div key={x.name} className="rounded-xl border-2 border-gray-200 bg-white px-3.5 py-2.5">
            <p className="text-[13px] font-bold text-gray-900">{x.name}</p>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-gray-700">{t(x.body[0], x.body[1])}</p>
            <p className="mt-1"><Link s={x.src} /></p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11.5px] leading-relaxed text-gray-500">{t('학교마다 받는 원서 종류와 지원비는 해마다 바뀔 수 있어요. 지원 전에 각 학교 입학처 페이지에서 확인하세요.', 'Accepted applications and fees can change each year — confirm on each admissions site before applying.')}</p>
    </>
  )
}
