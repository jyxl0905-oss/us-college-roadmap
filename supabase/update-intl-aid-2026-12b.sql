-- 국제학생 재정지원(CDS H6) 추가·갱신 — 2026-12-13, 각 대학 공식 CDS에서 새로 확인한 학교
-- 각 줄 위 주석: 학교명: 이전 값(인원/평균/연도) -> 새 값. aid_source_url은 비어 있을 때만 채움
-- University of Wisconsin--Milwaukee: 159/3743/None -> 152/4117/2024-25
update schools set intl_aid_count=152, intl_aid_avg=4117, intl_aid_year='2024-25', aid_source_url=coalesce(aid_source_url,'https://uwm.edu/institutional-research/wp-content/uploads/sites/268/2026/10/CDS-PDF-2025-2026-Excel_Template_publish_redacted.xlsx') where id=283;
-- Western Carolina University: None/None/None -> 81/6100/2024-25
update schools set intl_aid_count=81, intl_aid_avg=6100, intl_aid_year='2024-25', aid_source_url=coalesce(aid_source_url,'https://www.wcu.edu/_files/CDS-2025-2026-WCU.pdf') where id=366;
-- The University of Texas--Rio Grande Valley: None/None/None -> 66/6258/2022-23
update schools set intl_aid_count=66, intl_aid_avg=6258, intl_aid_year='2022-23', aid_source_url=coalesce(aid_source_url,'https://www.utrgv.edu/sair/_files/documents/data-and-reports/cds_2023-2024_utrgv-2.xlsx') where id=265;
-- University of Maine: None/None/None -> 136/25787/2025-26
update schools set intl_aid_count=136, intl_aid_avg=25787, intl_aid_year='2025-26', aid_source_url=coalesce(aid_source_url,'https://umaine.edu/oira/resource/umaine-and-umaine-machias-combined-cds-2025-2026/') where id=271;
-- University of Memphis: None/None/None -> 165/18732/2024-25
update schools set intl_aid_count=165, intl_aid_avg=18732, intl_aid_year='2024-25', aid_source_url=coalesce(aid_source_url,'https://www.memphis.edu/oir/oirweb/WebReports/ProfilesAndFactbooks/cds2025-2026.pdf') where id=282;
-- Ohio University: None/None/None -> 87/9584/2025-26
update schools set intl_aid_count=87, intl_aid_avg=9584, intl_aid_year='2025-26', aid_source_url=coalesce(aid_source_url,'https://catmailohio.sharepoint.com/:x:/s/PRO-IeaWebdocs2/IQC__vQsqLFdQ732wvQ8Z4M2Af3jwIEccxlwEDYLMr8U6r8') where id=234;
-- Appalachian State University: None/None/None -> 53/15754/2024-25
update schools set intl_aid_count=53, intl_aid_avg=15754, intl_aid_year='2024-25', aid_source_url=coalesce(aid_source_url,'https://drive.google.com/file/d/15XVbySATTiqtLrCE8d4D-q9MP_D0b2D7') where id=307;
-- Bentley University: None/None/None -> 402/22352/2024-25
update schools set intl_aid_count=402, intl_aid_avg=22352, intl_aid_year='2024-25', aid_source_url=coalesce(aid_source_url,'https://acrobat.adobe.com/id/urn:aaid:sc:VA6C2:b508bfdc-4859-467c-8031-43e018c9215b') where id=308;
-- York College of Pennsylvania: None/None/None -> 24/10087/2025-26
update schools set intl_aid_count=24, intl_aid_avg=10087, intl_aid_year='2025-26', aid_source_url=coalesce(aid_source_url,'https://www.ycp.edu/sites/default/files/2026-08/Common%20Data%20Set%202025-2026.pdf') where id=369;
-- 9 rows
