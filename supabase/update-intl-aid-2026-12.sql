-- 국제학생 재정지원(CDS H6) 최신값 갱신 — 각 대학 공식 CDS 2025-26 (2026-12-13 확인, 사용자 승인)
-- 출처·검토: docs/intl-stats-apply-tips-review.md
update schools set intl_aid_count = 448, intl_aid_avg = 80607, intl_aid_year = '2025-26' where id = 10; -- Penn
update schools set intl_aid_count = 832, intl_aid_avg = 21343, intl_aid_year = '2025-26' where id = 31; -- UT Austin
update schools set intl_aid_count = 57, intl_aid_avg = 55941, intl_aid_year = '2025-26', aid_source_url = 'https://www.scu.edu/media/offices/institutional-research/ff/common-data-set/rba13-Common_Data_Set_2025-2026.pdf' where id = 61; -- Santa Clara
update schools set intl_aid_count = 9, intl_aid_avg = 1944, intl_aid_year = '2025-26' where id = 41; -- Ohio State
update schools set intl_aid_count = 522, intl_aid_avg = 10093, intl_aid_year = '2025-26' where id = 52; -- Florida State
