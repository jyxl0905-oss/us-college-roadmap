import { t } from '../i18n'
import { Users } from 'lucide-react'
import { domStatsFor, funnelRate, shareOfAll } from '../lib/domStats'

// 🇺🇸 미국 학생 숫자 — 주 거주자/다른 주 지원·합격·입학, need 기반 장학금과 성적(메리트) 장학금을 받은 학생 수를 따로
// 전부 각 대학 공식 Common Data Set(C1·H2·H2A) 숫자 그대로. 없는 칸은 표시하지 않고, 데이터가 전혀 없으면 렌더하지 않음
export default function DomStatsBlock({ schoolId, schoolState, myState }: { schoolId: number; schoolState?: string | null; myState?: string | null }) {
  const st = domStatsFor(schoolId)
  if (!st) return null
  const n = (v: number) => v.toLocaleString('en-US')
  const money = (v: number) => `$${v.toLocaleString('en-US')}`
  const pctText = (p: number) => (p < 10 ? p.toFixed(1) : String(Math.round(p)))
  // 내가 사는 주를 알 때만 '내 경우' 표시 (미국 밖 거주는 학교마다 기준이 달라 표시하지 않음)
  const mine: 'in' | 'out' | null = myState && schoolState ? (myState === schoolState ? 'in' : 'out') : null
  const groups = st.in && st.out
    ? ([
        ['in', t('이 주에 사는 학생', 'In-state'), 'In-state', st.in],
        ['out', t('다른 주 학생', 'Out-of-state'), 'Out-of-state', st.out],
      ] as const)
    : null
  const needShare = shareOfAll(st, st.e)
  const meritShare = shareOfAll(st, st.n)
  const hasAid = st.e != null

  return (
    <div className="rounded-xl border-2 border-gray-200 bg-white px-4 py-3.5">
      <p className="flex flex-wrap items-center gap-1.5 font-semibold text-gray-900">
        <Users size={18} strokeWidth={2} className="text-blue-600" />{t('미국 학생 숫자', 'U.S. students in numbers')}
        <span className="ml-1 text-xs font-normal text-gray-400">CDS {st.y}</span>
      </p>

      {/* 신입생 지원 → 합격 → 입학: 주 거주자 / 다른 주 */}
      {groups && (
        <div className="mt-3">
          <p className="text-xs font-semibold text-gray-500">{t('신입생 지원 → 합격 → 입학', 'First-year applied → admitted → enrolled')}</p>
          <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
            {groups.map(([key, label, en, f]) => {
              const rate = funnelRate(f)
              return (
                <div key={key} className={`rounded-lg px-3 py-2.5 ${mine === key ? 'bg-blue-50 ring-1 ring-blue-200' : 'bg-gray-50'}`}>
                  <p className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-gray-700">
                    {label}<span className="font-normal text-gray-400">{label !== en && en}</span>
                    {mine === key && <span className="rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">{t('내 경우', 'You')}</span>}
                  </p>
                  {rate !== null && (
                    <p className="mt-1 text-xl font-extrabold tabular-nums leading-none text-gray-900">{pctText(rate)}%<span className="ml-1 text-xs font-medium text-gray-500">{t('합격률', 'admitted')}</span></p>
                  )}
                  <p className="mt-1.5 text-xs tabular-nums text-gray-600">
                    {t('지원', 'Applied')} <strong className="text-gray-900">{n(f[0])}</strong> → {t('합격', 'admitted')} <strong className="text-gray-900">{n(f[1])}</strong> → {t('입학', 'enrolled')} <strong className="text-gray-900">{n(f[2])}</strong>
                  </p>
                </div>
              )
            })}
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-gray-400">
            {st.ni
              ? t('이 학교는 국제학생 칸을 따로 적지 않아서, 국제학생이 다른 주 숫자에 섞여 있을 수 있어요.', 'This school leaves the international column blank, so international applicants may be counted under out-of-state.')
              : t('국제학생은 따로 집계돼서 이 숫자에 들어 있지 않아요.', 'International applicants are counted separately and are not included here.')}
          </p>
        </div>
      )}

      {/* 재정지원(need 기반)과 성적 장학금(메리트)을 따로 */}
      {hasAid && (
        <div className="mt-3">
          <p className="text-xs font-semibold text-gray-500">{t('재정지원·장학금을 받은 학생', 'Students receiving aid and scholarships')}</p>
          <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
            <div className="rounded-lg bg-green-50 px-3 py-2.5">
              <p className="text-xs font-semibold text-green-900">{t('가정 형편 기준 장학금', 'Need-based grants')}<span className="ml-1 font-normal text-green-800/70">need-based</span></p>
              <p className="mt-1 text-xl font-extrabold tabular-nums leading-none text-green-800">
                {needShare !== null ? <>{t('약 ', '~')}{pctText(needShare)}%</> : <>{n(st.e!)}<span className="text-xs font-medium">{t('명', '')}</span></>}
              </p>
              <p className="mt-1.5 text-xs text-green-900">
                {needShare !== null && st.a != null && <>{t(`${n(st.a)}명 중 ${n(st.e!)}명`, `${n(st.e!)} of ${n(st.a)}`)}</>}
                {st.k != null && <>{needShare !== null && ' · '}{t('평균 ', 'avg ')}<strong>{money(st.k)}</strong></>}
              </p>
              {needShare !== null && (
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-green-200" role="img" aria-label={t(`학부생 중 약 ${pctText(needShare)}%가 need 기반 장학금을 받음`, `About ${pctText(needShare)}% of undergraduates receive need-based grants`)}>
                  <div className="h-full rounded-full bg-green-600" style={{ width: `${Math.max(2, needShare)}%` }} />
                </div>
              )}
            </div>
            {st.n != null && (
              <div className="rounded-lg bg-amber-50 px-3 py-2.5">
                <p className="text-xs font-semibold text-amber-900">{t('성적 장학금', 'Merit scholarships')}<span className="ml-1 font-normal text-amber-800/70">merit · non-need</span></p>
                <p className="mt-1 text-xl font-extrabold tabular-nums leading-none text-amber-800">
                  {st.n === 0 ? <>0<span className="text-xs font-medium">{t('명', '')}</span></> : meritShare !== null ? <>{t('약 ', '~')}{pctText(meritShare)}%</> : <>{n(st.n)}<span className="text-xs font-medium">{t('명', '')}</span></>}
                </p>
                <p className="mt-1.5 text-xs text-amber-900">
                  {st.n > 0 && meritShare !== null && st.a != null && <>{t(`${n(st.a)}명 중 ${n(st.n)}명`, `${n(st.n)} of ${n(st.a)}`)}</>}
                  {st.n > 0 && st.o != null && <>{meritShare !== null && ' · '}{t('평균 ', 'avg ')}<strong>{money(st.o)}</strong></>}
                  {st.n === 0 && t('공식 자료(CDS)에 0명으로 적혀 있어요.', 'The CDS reports 0.')}
                </p>
                {st.n > 0 && meritShare !== null && (
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-amber-200" role="img" aria-label={t(`학부생 중 약 ${pctText(meritShare)}%가 성적 장학금을 받음`, `About ${pctText(meritShare)}% of undergraduates receive merit scholarships`)}>
                    <div className="h-full rounded-full bg-amber-500" style={{ width: `${Math.max(2, meritShare)}%` }} />
                  </div>
                )}
              </div>
            )}
          </div>
          {(st.j != null || st.i != null || st.h != null) && (
            <ul className="mt-2 flex flex-col gap-0.5 text-xs text-gray-600">
              {st.j != null && <li>· {t('재정지원을 받은 학생의 평균 지원액(장학금+대출+근로): ', 'Average aid package (grants + loans + work): ')}<strong className="text-gray-900">{money(st.j)}</strong></li>}
              {st.i != null && <li>· {t('필요하다고 인정된 금액 중 학교가 채워 준 비율: 평균 ', 'Share of demonstrated need met: average ')}<strong className="text-gray-900">{st.i % 1 === 0 ? st.i : st.i.toFixed(1)}%</strong></li>}
              {st.h != null && st.d != null && <li>· {t('필요한 금액을 전부 채워 받은 학생: ', 'Students whose need was fully met: ')}<strong className="text-gray-900">{n(st.h)}{t('명', '')}</strong>{t(` (재정지원을 받은 ${n(st.d)}명 중)`, ` of ${n(st.d)} aided`)}</li>}
            </ul>
          )}
        </div>
      )}

      <p className="mt-2.5 text-[11px] leading-relaxed text-gray-400">
        {t('각 대학이 공개한 Common Data Set 숫자 그대로예요. ', 'Numbers are taken as published in each college’s Common Data Set. ')}
        {hasAid && t('재정지원 숫자는 풀타임 학부생 전체 기준이에요(국제학생도 포함된 숫자). 성적 장학금은 ‘재정 필요가 없는 학생 중 학교 성적 장학금을 받은 학생’만 센 거라, 두 가지를 다 받은 학생은 가정 형편 기준 쪽에만 들어 있어요. 학교에 따라 직전 학년도 확정 숫자일 수 있어요. ', 'Aid figures cover all full-time undergraduates (international students included). Merit counts only students without financial need who received a school merit award, so students receiving both appear only under need-based. Some schools report the prior year’s final figures. ')}
        <a href={st.url} target="_blank" rel="noreferrer" className="text-blue-600 underline">{t('공식 자료 ↗', 'Official source ↗')}</a>
      </p>
    </div>
  )
}
