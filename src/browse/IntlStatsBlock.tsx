import type { School } from '../lib/types'
import { t } from '../i18n'
import { Globe2 } from 'lucide-react'
import { intlStatsFor, intlAdmitRate, intlAidShare } from '../lib/intlStats'
import { domStatsFor } from '../lib/domStats'

// 🌍 국제학생 숫자 — 지원·합격·입학 인원, 재학 중인 국제학생 수, 재정지원을 받은 비율
// 전부 각 대학 공식 Common Data Set(C1·B2·H6) 숫자 그대로. 없는 칸은 표시하지 않고, 데이터가 전혀 없으면 렌더하지 않음
export default function IntlStatsBlock({ school: s, onSeeAll }: { school: School; onSeeAll?: () => void }) {
  const st = intlStatsFor(s.id)
  const hasAid = s.intl_aid_count != null
  if (!st && !hasAid) return null

  const n = (v: number) => v.toLocaleString('en-US')
  const money = (v: number) => `$${v.toLocaleString('en-US')}`
  const rate = intlAdmitRate(st)
  const share = intlAidShare(s, st)
  const funnel = st && st.app != null
    ? ([
        [t('지원', 'Applied'), st.app],
        ...(st.adm != null ? [[t('합격', 'Admitted'), st.adm]] : []),
        ...(st.enr != null ? [[t('입학', 'Enrolled'), st.enr]] : []),
      ] as [string, number][])
    : null
  const max = funnel ? Math.max(...funnel.map((x) => x[1])) : 0
  // C1 입학 인원과 B2 신입생 수가 거의 같으면 한 번만 보여주고, 15% 넘게 다르면(집계 기준이 다른 학교) 둘 다 보여주고 이유를 적음
  const differs = !!st && st.fy != null && st.enr != null && Math.abs(st.fy - st.enr) / Math.max(st.fy, st.enr, 1) > 0.15
  const showFy = !!st && st.fy != null && (st.enr == null || differs)
  const pctText = (p: number) => (p < 10 ? p.toFixed(1) : String(Math.round(p)))

  return (
    <div className="rounded-xl border-2 border-gray-200 bg-white px-4 py-3.5">
      <p className="flex flex-wrap items-center gap-1.5 font-semibold text-gray-900">
        <Globe2 size={18} strokeWidth={2} className="text-blue-600" />{t('국제학생 숫자', 'International students in numbers')}
        {st && <span className="ml-1 text-xs font-normal text-gray-400">CDS {st.y}</span>}
      </p>

      {/* 신입생 지원 → 합격 → 입학 */}
      {funnel && (
        <div className="mt-3">
          <p className="text-xs font-semibold text-gray-500">{t('신입생 지원 → 합격 → 입학 (국제학생만)', 'First-year applied → admitted → enrolled (international only)')}</p>
          <div className="mt-1.5 flex flex-col gap-1.5">
            {funnel.map(([label, v], i) => (
              <div key={label} className="flex items-center gap-2 text-sm">
                <span className="w-9 shrink-0 text-xs text-gray-500">{label}</span>
                <span className="h-3.5 min-w-[3px] rounded-full bg-blue-600" style={{ width: `${Math.max(1, (v / max) * 62)}%`, opacity: 1 - i * 0.25 }} />
                <span className="shrink-0 font-semibold tabular-nums text-gray-900">{n(v)}{t('명', '')}</span>
                {i === 1 && rate !== null && <span className="shrink-0 rounded-full bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold text-blue-700">{t(`합격률 ${pctText(rate)}%`, `${pctText(rate)}% admitted`)}</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 재학 중인 국제학생 */}
      {st && (st.ug != null || showFy) && (
        <div className={`mt-3 grid gap-2 ${st.ug != null && showFy ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {showFy && st.fy != null && (
            <div className="rounded-lg bg-gray-50 px-3 py-2">
              <p className="text-[11px] text-gray-500">{t('국제학생 신입생', 'Intl. first-years')}</p>
              <p className="text-lg font-bold tabular-nums text-gray-900">{n(st.fy)}<span className="text-xs font-medium text-gray-500">{t('명', '')}</span></p>
            </div>
          )}
          {st.ug != null && (
            <div className="rounded-lg bg-gray-50 px-3 py-2">
              <p className="text-[11px] text-gray-500">{t('학부 전체 국제학생', 'Intl. undergraduates')}</p>
              <p className="text-lg font-bold tabular-nums text-gray-900">{n(st.ug)}<span className="text-xs font-medium text-gray-500">{t('명', '')}</span></p>
            </div>
          )}
        </div>
      )}

      {/* 재정지원을 받은 비율 */}
      {share ? (
        <div className="mt-3 rounded-lg bg-green-50 px-3 py-2.5">
          <p className="text-xs font-semibold text-green-900">{t('학교 재정지원·장학금을 받은 국제학생', 'International students receiving aid from the school')}</p>
          <div className="mt-1 flex items-end gap-2">
            <span className="text-2xl font-extrabold tabular-nums leading-none text-green-800">{t('약 ', '~')}{pctText(share.pct)}%</span>
            <span className="pb-0.5 text-xs text-green-900">{t(`${n(share.total)}명 중 ${n(share.aided)}명`, `${n(share.aided)} of ${n(share.total)}`)}{s.intl_aid_avg != null && <> · {t('평균 ', 'avg ')}<strong>{money(s.intl_aid_avg)}</strong></>}</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-green-200" role="img" aria-label={t(`국제학생 중 약 ${pctText(share.pct)}%가 재정지원을 받음`, `About ${pctText(share.pct)}% of international students receive aid`)}>
            <div className="h-full rounded-full bg-green-600" style={{ width: `${Math.max(2, share.pct)}%` }} />
          </div>
        </div>
      ) : s.intl_aid_count != null && s.intl_aid_count > 0 ? (
        <p className="mt-3 text-sm text-gray-700">
          {t('학교 재정지원·장학금을 받은 국제학생 ', 'International students receiving aid from the school: ')}<strong>{n(s.intl_aid_count)}{t('명', '')}</strong>
          {s.intl_aid_avg != null && <> · {t('평균 ', 'avg ')}<strong>{money(s.intl_aid_avg)}</strong></>}
          {s.intl_aid_year && <span className="text-xs text-gray-400"> (CDS {s.intl_aid_year})</span>}
        </p>
      ) : s.intl_aid_count === 0 ? (
        <p className="mt-3 text-sm text-gray-500">{t('공식 자료(CDS) 기준으로 학교 재정지원을 받은 국제학생이 0명이에요.', 'The CDS reports 0 international students receiving aid from the school.')}</p>
      ) : null}

      {/* need 기반 / 성적 장학금을 나눈 숫자는 전체 학생 기준으로만 공개됨 → 시민권·영주권자용 보기로 연결 */}
      {onSeeAll && hasAid && domStatsFor(s.id)?.e != null && (
        <p className="mt-2 text-xs text-gray-600">
          {t('가정 형편 기준 장학금과 성적 장학금을 나눈 숫자는 국제학생만 따로 공개되지 않아요. ', 'Schools do not publish a need-based vs. merit split for international students alone. ')}
          <button onClick={onSeeAll} className="font-semibold text-blue-600 underline">{t('전체 학생 기준으로 나눠 보기 →', 'See the split for all students →')}</button>
        </p>
      )}

      <p className="mt-2.5 text-[11px] leading-relaxed text-gray-400">
        {t('각 대학이 공개한 Common Data Set 숫자 그대로예요. 지원·합격 인원은 학교가 공개한 경우에만 나와요. ', 'Numbers are taken as published in each college’s Common Data Set. Applied/admitted counts appear only when the school publishes them. ')}
        {differs && t('위의 입학 인원(C1 표)과 국제학생 신입생 수(B2 표)는 학교가 서로 다른 기준으로 집계해서 숫자가 달라요. ', 'The enrolled count (table C1) and the international first-year count (table B2) are tallied on different bases by the school, so they differ. ')}
        {share && t(`재정지원 비율은 지원받은 인원(${s.intl_aid_year ?? ''}, need 기반과 메리트 장학금 포함)을 학부 국제학생 수(${st?.y ?? ''})로 나눈 값이라 대략적인 숫자예요. `, `The aid share divides students aided (${s.intl_aid_year ?? ''}, need-based and merit) by international undergraduates (${st?.y ?? ''}), so it is approximate. `)}
        {st?.url && <a href={st.url} target="_blank" rel="noreferrer" className="text-blue-600 underline">{t('공식 자료 ↗', 'Official source ↗')}</a>}
      </p>
    </div>
  )
}
