import type { AdmitCase, KE } from './admitCases'

// 개발 화면 확인용 자리 표시 — 실제 학생이 아니며 프로덕션에는 들어가지 않음
const x = (ko: string, en: string): KE => [`(자리 표시) ${ko}`, `(placeholder) ${en}`]
export const devCases: AdmitCase[] = [
  { id: 1, data: {
    entry_year: 2000, status: 'intl', hs_type: x('학교 유형', 'school type'), major: 'cs',
    results: [{ school_id: 20, round: 'ED', result: 'accepted', enrolled: true }, { school_id: 38, round: 'EA', result: 'accepted' }, { school_id: 18, round: 'RD', result: 'rejected' }, { school_id: 31, round: 'RD', result: 'waitlisted' }],
  }, has_detail: true, detail: {
    gpa_uw: '0.00', gpa_w: '0.00', gpa_by_grade: [{ grade: 10, w: '0.00' }, { grade: 11, w: '0.00' }], ap_count: 3, ap_names: ['(placeholder) AP one', '(placeholder) AP two'],
    gpa: x('성적 칸', 'grades'), tests: '(placeholder) SAT', english: '(placeholder) TOEFL', courses: x('들은 과목이 들어가는 칸이에요. 길어지면 두 줄로 넘어가요', 'courses go here and wrap onto a second line when long'),
    activities: [x('활동 하나', 'activity one'), x('활동 둘, 조금 더 긴 설명이 붙은 경우', 'activity two with a somewhat longer description')], honors: [x('수상 하나', 'honor one')],
    essay: x('에세이 주제 한 줄', 'essay topic in one line'), tip: x('학생이 말한 도움 된 점이 들어가는 칸이에요', 'what the student said helped'),
  } },
  { id: 2, data: { no: 2, entry_year: 2000, major: 'cell_molecular_bio', results: [{ school_id: 20, round: 'ED', result: 'accepted', major_rank: { rank: 999, of: 999, publisher: '(placeholder)', edition: 2000, url: 'https://example.com', note: ['학부·대학원 합산', 'undergraduate and graduate combined'] } }] }, has_detail: false },
]
