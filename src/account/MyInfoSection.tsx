import type { ReactNode } from 'react'
import { PhoneFold } from '../ui/PhoneFold'
import type { ProfileRow } from '../lib/profile'
import { majorsByTrack, majorDisplay } from '../data/majors'
import { gpaBandLabels, mathCourseLabels } from '../onboarding/labels'
import { t } from '../i18n'
import { GradeChips } from './GradeCard'

interface Props {
  userId: string
  profile: ProfileRow
  onProfileChange: (p: ProfileRow) => void
  save: (next: ProfileRow) => Promise<boolean>
}

const box = 'mt-1.5 w-full rounded-lg border-2 border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-600 focus:outline-none'

function Field({ label, sub, children }: { label: string; sub?: string; children: ReactNode }) {
  return (
    <label className="block px-4 py-3.5">
      <span className="text-sm font-semibold text-gray-900">{label}</span>
      {sub && <span className="mt-0.5 block text-xs leading-relaxed text-gray-400">{sub}</span>}
      {children}
    </label>
  )
}

// 내 정보 — 예전에는 설문에서만 정할 수 있던 값들을 언제든 바로 바꾸는 칸 (고르는 즉시 저장)
export default function MyInfoSection({ userId, profile, onProfileChange, save }: Props) {
  const set = (patch: Partial<ProfileRow>) => void save({ ...profile, ...patch })
  const majorOptions = (
    <>
      <optgroup label={t('이과 (STEM)', 'STEM')}>{majorsByTrack('stem').map((m) => <option key={m.value} value={m.value}>{majorDisplay(m)}</option>)}</optgroup>
      <optgroup label={t('문과 (Humanities·Social)', 'Humanities / Social')}>{majorsByTrack('liberal').map((m) => <option key={m.value} value={m.value}>{majorDisplay(m)}</option>)}</optgroup>
    </>
  )
  const count = (key: 'ap_completed' | 'ap_current', label: string) => (
    <label className="block flex-1">
      <span className="text-xs text-gray-500">{label}</span>
      <select data-info={key} value={profile[key] ?? ''} onChange={(e) => set({ [key]: e.target.value === '' ? null : Number(e.target.value) })} className={box}>
        <option value="">{t('안 정함', 'Not set')}</option>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n} value={n}>{n === 7 ? '7+' : n}</option>)}
      </select>
    </label>
  )
  return (
    <section id="my-info" className="mt-6 scroll-mt-20 max-md:mt-2.5">
      <h2 className="mb-2 hidden px-1 text-xs font-semibold text-gray-500 md:block">{t('내 정보', 'My info')}</h2>
      {/* 폰: 접힌 줄로 시작 (다른 화면에서 '내 정보 고치기'로 넘어온 경우는 펼친 채로) */}
      <PhoneFold title={t('내 정보', 'My info')} note={t('학년·전공·성적·지원 신분', 'Grade, major, scores, applicant status')} defaultOpen={window.location.hash === '#my-info'}>
      <div className="divide-y divide-gray-100 overflow-hidden rounded-xl border-2 border-gray-200 bg-white">
        <div className="px-4 py-3.5">
          <p className="text-sm font-semibold text-gray-900">{t('학년', 'Grade')}</p>
          <p className="mb-2 mt-0.5 text-xs leading-relaxed text-gray-400">{t('미국 학년 기준이에요. 언제든 바꿀 수 있고, 적어 둔 기록은 그대로예요.', 'U.S. grade level. Change it anytime; your records stay the same.')}</p>
          <GradeChips userId={userId} profile={profile} onProfileChange={onProfileChange} />
        </div>
        <Field label={t('희망 전공 1순위', 'First-choice major')}>
          <select data-info="major_primary" value={profile.major_primary ?? 'undecided'} onChange={(e) => set({ major_primary: e.target.value, ...(profile.major_secondary === e.target.value ? { major_secondary: null } : {}) })} className={box}>
            <option value="undecided">{t('미정', 'Undecided')}</option>
            {majorOptions}
          </select>
        </Field>
        <Field label={t('희망 전공 2순위 (선택)', 'Second-choice major (optional)')}>
          <select data-info="major_secondary" value={profile.major_secondary ?? ''} onChange={(e) => e.target.value !== (profile.major_primary ?? '') && set({ major_secondary: e.target.value || null })} className={box}>
            <option value="">{t('없음', 'None')}</option>
            {majorOptions}
          </select>
        </Field>
        <Field label={t('GPA 구간', 'GPA range')} sub={t('4.0 만점 기준. 내 원서의 학업 탭에 성적을 적으면 리포트는 그 성적으로 계산해요.', '4.0 scale. Once you enter grades in Education, your report uses those instead.')}>
          <select data-info="gpa_band" value={profile.gpa_band ?? ''} onChange={(e) => set({ gpa_band: e.target.value || null })} className={box}>
            <option value="">{t('안 정함', 'Not set')}</option>
            {Object.entries(gpaBandLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Field>
        <Field label={t('지금 듣는 수학', 'Current math course')}>
          <select data-info="math_course" value={profile.math_course ?? ''} onChange={(e) => set({ math_course: e.target.value || null })} className={box}>
            <option value="">{t('안 정함', 'Not set')}</option>
            {Object.entries(mathCourseLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Field>
        <div className="px-4 py-3.5">
          <p className="text-sm font-semibold text-gray-900">{t('AP 과목 수', 'Number of APs')}</p>
          <div className="mt-1 flex gap-2">{count('ap_completed', t('다 들은 과목', 'Completed'))}{count('ap_current', t('지금 듣는 과목', 'In progress'))}</div>
        </div>
        <Field label={t('입시를 봐주는 카운슬러', 'College counselor')}>
          <select data-info="has_counselor" value={profile.has_counselor ?? ''} onChange={(e) => set({ has_counselor: e.target.value || null })} className={box}>
            <option value="">{t('안 정함', 'Not set')}</option>
            <option value="yes">{t('있어요', 'Yes')}</option>
            <option value="no">{t('없어요', 'No')}</option>
            <option value="unknown">{t('잘 모르겠어요', 'Not sure')}</option>
          </select>
        </Field>
        <Field label={t('학교 국제 인증 (WASC·Cognia 등)', 'School accreditation (WASC, Cognia…)')}>
          <select data-info="school_accredited" value={profile.school_in_us ? 'us' : profile.school_accredited ?? ''} onChange={(e) => set(e.target.value === 'us' ? { school_in_us: true, school_accredited: 'yes' } : { school_in_us: false, school_accredited: e.target.value || null })} className={box}>
            <option value="">{t('안 정함', 'Not set')}</option>
            <option value="yes">{t('받았어요', 'Accredited')}</option>
            <option value="no">{t('안 받았어요', 'Not accredited')}</option>
            <option value="unknown">{t('잘 모르겠어요', 'Not sure')}</option>
            <option value="us">{t('미국 현지 학교에 다녀요', 'I attend a school in the U.S.')}</option>
          </select>
        </Field>
      </div>
      </PhoneFold>
    </section>
  )
}
