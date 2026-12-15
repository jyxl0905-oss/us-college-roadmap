# 새로 나온 Common Data Set 반영 검토 (2026-12-15 확인)

국제학생 통계가 있는 학교 전체(299곳)의 공식 페이지에서 현재 사이트보다 새 CDS가 있는지 찾고, 파일의 표를 글자와 화면으로 대조했다. 확인하지 못한 값은 넣지 않고 이전 값을 그대로 두었다.

## 1. 국제학생 지원·합격·재학 인원 (19곳)
- 2026-27 자료: UCLA, Carnegie Mellon, Harvey Mudd, Lafayette, Marquette, Kansas, Towson
- 2025-26 자료: Rutgers(New Brunswick·Newark·Camden), Colorado School of Mines, Delaware, UMass Lowell, VCU, Texas State, Baruch, Embry-Riddle(Daytona·Prescott), NJIT
- 출처 링크는 `src/data/intlStats.json`의 `url`

## 2. 평가 요소 표(C7) 연도 갱신 (20곳)
중요도가 바뀐 곳: UCLA(활동·재능·인성·봉사·근로 경험 '중요'→'매우 중요'), VCU(에세이 '중요'→'고려'), Baruch(시험 점수 '고려'→'안 봄', 관심 표현 '안 봄'→'고려'), Embry-Riddle Prescott(인터뷰 '고려'→'안 봄', 관심 표현 '안 봄'→'고려'), Mines(에세이 '중요'로 새로 표시), Rutgers Newark(first-gen·거주 지역·주 거주 '고려'→'안 봄'). 나머지는 연도와 링크만 변경.

## 3. 학교 표(DB) — `supabase/update-cds-2026-12.sql`
- ED 지원·합격 인원: Northwestern, Columbia, William & Mary, Bates, Colorado College(2025-26) / Carnegie Mellon, Harvey Mudd, Lafayette(2026-27)
- 국제학생 재정지원 인원·평균(H6): 35곳. 인원 × 평균이 총액과 맞는지 계산해 확인
- SAT 중간 50%, 평균 GPA, 국제학생 합격률 일부

`intl_aid_year`는 H1에서 학교가 표시한 연도다. 2025-26 자료라도 '2024-2025 Final'로 표시한 학교는 2024-25로 적는다.

## 4. 넣지 않은 값
- Colorado School of Mines 국제학생 지원·합격 인원: 합계가 전체 인원과 맞지 않음. SAT 종합 점수도 과목 점수와 맞지 않음
- Rutgers 세 캠퍼스 '필요 충족 비율 평균', Newark 평균 지원금: 값이 비정상이거나 다른 캠퍼스와 같음
- Lehigh, Nevada–Reno 국제학생 평균 지원금: 인원 × 평균이 총액과 맞지 않음

## 5. 새 자료가 있지만 못 읽은 곳
- 엑셀 파일만 공개: Stony Brook 2026-27(예비본), Thomas Jefferson, Cornell·Vanderbilt·Illinois·Wisconsin·Maryland·Purdue·Virginia Tech 재정지원 칸
- 접속이 막히거나 로그인 필요: NYU, UC Merced, Williams, Wellesley, Buffalo, Ole Miss, Oklahoma State, Georgia Gwinnett, Fordham, UMBC
- 일부 구간만 공개: Oklahoma 2026-27, Charleston
- 표가 비어 있음: Santa Clara C7, Duke·George Washington·Bryn Mawr·Occidental의 ED 인원

전체 합격률(`overall_accept_rate`)은 College Scorecard 값이라 이번 갱신 대상이 아니다.
