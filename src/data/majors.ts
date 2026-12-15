import { getLang, t } from '../i18n'
// 희망 전공 카테고리 (UI 한국어 + 영어 병기, track: 이과=stem / 문과=liberal)
export type MajorTrack = 'stem' | 'liberal'

export interface MajorCategory {
  value: string
  label: string
  track: MajorTrack
}

export const majorCategories: MajorCategory[] = [
  { value: 'cs', label: '컴퓨터과학 (CS)', track: 'stem' },
  { value: 'ai', label: '인공지능 (AI)', track: 'stem' },
  { value: 'game_design', label: '게임 디자인 (Game Design)', track: 'stem' },
  { value: 'engineering', label: '공학 (Engineering)', track: 'stem' },
  { value: 'industrial_eng', label: '산업공학 (Industrial Engineering)', track: 'stem' },
  { value: 'biomedical_eng', label: '바이오메디컬공학 (Biomedical Engineering)', track: 'stem' },
  { value: 'chemical_eng', label: '화학공학 (Chemical Engineering)', track: 'stem' },
  { value: 'aerospace_eng', label: '항공우주공학 (Aerospace Engineering)', track: 'stem' },
  { value: 'nuclear_eng', label: '원자력공학 (Nuclear Engineering)', track: 'stem' },
  { value: 'robotics', label: '로보틱스 (Robotics)', track: 'stem' },
  { value: 'pilot', label: '항공운항·파일럿 (Aviation·Pilot)', track: 'stem' },
  { value: 'math_data', label: '수학·통계·데이터 (Math·Stats·Data)', track: 'stem' },
  { value: 'data_science', label: '데이터 사이언스 (Data Science)', track: 'stem' },
  { value: 'cybersecurity', label: '사이버보안 (Cybersecurity)', track: 'stem' },
  { value: 'applied_math', label: '응용수학 (Applied Math)', track: 'stem' },
  { value: 'statistics', label: '통계학 (Statistics)', track: 'stem' },
  { value: 'actuarial', label: '보험계리 (Actuarial Science·Math)', track: 'stem' },
  { value: 'natural_sci', label: '자연과학 (Natural Sciences)', track: 'stem' },
  { value: 'biology', label: '생명과학 (Biology)', track: 'stem' },
  { value: 'genetics', label: '유전학 (Genetics)', track: 'stem' },
  { value: 'molecular_bio', label: '분자생물학 (Molecular Biology)', track: 'stem' },
  { value: 'cell_molecular_bio', label: '분자세포생물학 (Cell/Cellular & Molecular Biology)', track: 'stem' },
  { value: 'microbiology', label: '미생물학 (Microbiology)', track: 'stem' },
  { value: 'zoology', label: '동물학 (Zoology)', track: 'stem' },
  { value: 'marine_biology', label: '해양생물학 (Marine Biology)', track: 'stem' },
  { value: 'animal_science', label: '동물과학 (Animal Science)', track: 'stem' },
  { value: 'animal_behavior', label: '동물행동학 (Animal Behavior)', track: 'stem' },
  { value: 'neuroscience', label: '신경과학 (Neuroscience)', track: 'stem' },
  { value: 'chemistry', label: '화학 (Chemistry)', track: 'stem' },
  { value: 'physics', label: '물리학 (Physics)', track: 'stem' },
  { value: 'astronomy', label: '천문학 (Astronomy)', track: 'stem' },
  { value: 'environmental', label: '환경과학 (Environmental Science)', track: 'stem' },
  { value: 'geology', label: '지질학 (Geology)', track: 'stem' },
  { value: 'earth_science', label: '지구과학 (Earth Science)', track: 'stem' },
  { value: 'premed', label: '보건·프리메드 (Health·Pre-med)', track: 'stem' },
  { value: 'nursing', label: '간호 (Nursing)', track: 'stem' },
  { value: 'public_health', label: '공중보건 (Public Health)', track: 'stem' },
  { value: 'kinesiology', label: '키네시올로지·운동과학 (Kinesiology)', track: 'stem' },
  { value: 'nutrition', label: '영양학 (Nutrition)', track: 'stem' },
  { value: 'pharmacy', label: '약학 (Pharmacy)', track: 'stem' },
  { value: 'pre_dental', label: '치의예 (Pre-Dental)', track: 'stem' },
  { value: 'pre_vet', label: '수의예과 (Pre-Vet)', track: 'stem' },
  { value: 'architecture', label: '건축 (Architecture)', track: 'stem' },
  { value: 'business', label: '비즈니스·경제 (Business·Economics)', track: 'liberal' },
  { value: 'finance', label: '금융 (Finance)', track: 'liberal' },
  { value: 'economics', label: '경제학 (Economics)', track: 'liberal' },
  { value: 'accounting', label: '회계 (Accounting)', track: 'liberal' },
  { value: 'sport_management', label: '스포츠 매니지먼트 (Sport Management)', track: 'liberal' },
  { value: 'social_sci', label: '사회과학 (Social Sciences)', track: 'liberal' },
  { value: 'prelaw', label: '법학·프리로 (Pre-Law)', track: 'liberal' },
  { value: 'political_sci', label: '정치외교학 (Political Science)', track: 'liberal' },
  { value: 'intl_relations', label: '국제관계학 (International Relations)', track: 'liberal' },
  { value: 'criminology', label: '범죄학 (Criminology)', track: 'liberal' },
  { value: 'sociology', label: '사회학 (Sociology)', track: 'liberal' },
  { value: 'psychology', label: '심리학 (Psychology)', track: 'liberal' },
  { value: 'cognitive_science', label: '인지과학 (Cognitive Science)', track: 'stem' },
  { value: 'sport_psychology', label: '스포츠 심리학 (Sport Psychology)', track: 'liberal' },
  { value: 'criminal_psych', label: '범죄심리학 (Criminal Psychology)', track: 'liberal' },
  { value: 'humanities', label: '인문 (Humanities)', track: 'liberal' },
  { value: 'history', label: '역사학 (History)', track: 'liberal' },
  { value: 'archaeology', label: '고고학 (Archaeology)', track: 'liberal' },
  { value: 'english', label: '영문학 (English)', track: 'liberal' },
  { value: 'linguistics', label: '언어학 (Linguistics)', track: 'liberal' },
  { value: 'philosophy', label: '철학 (Philosophy)', track: 'liberal' },
  { value: 'education', label: '교육학 (Education)', track: 'liberal' },
  { value: 'arts', label: '예술·디자인 (Art·Design)', track: 'liberal' },
  { value: 'culinary', label: '요리·조리학 (Culinary Arts)', track: 'liberal' },
  { value: 'hospitality', label: '호텔경영 (Hospitality Management)', track: 'liberal' },
  { value: 'graphic_design', label: '그래픽 디자인 (Graphic Design)', track: 'liberal' },
  { value: 'fashion_design', label: '패션 디자인 (Fashion Design)', track: 'liberal' },
  { value: 'media', label: '커뮤니케이션·미디어 (Communication·Media)', track: 'liberal' },
  { value: 'journalism', label: '저널리즘 (Journalism)', track: 'liberal' },
  { value: 'film', label: '영화 (Film)', track: 'liberal' },
  { value: 'music', label: '음악 (Music)', track: 'liberal' },
]

export function majorsByTrack(track: MajorTrack): MajorCategory[] {
  return majorCategories.filter((m) => m.track === track)
}

// 영어 UI에서는 괄호 안 영어 이름만 표시 (예: '컴퓨터과학 (CS)' → 'CS')
export function majorDisplay(m: MajorCategory): string {
  if (getLang() === 'ko') return m.label
  const en = m.label.match(/\(([^)]+)\)/)?.[1]
  return en ?? m.label
}

export function majorLabel(value: string | null): string {
  if (!value) return '-'
  if (value === 'undecided') return t('미정 (Undecided)', 'Undecided')
  const m = majorCategories.find((m) => m.value === value)
  return m ? majorDisplay(m) : value
}

// 세분 전공 → 체크리스트·direct-admit 판정용 상위 계열 (콘텐츠는 상위 계열 것을 그대로 사용)
export const majorAlias: Record<string, string> = {
  data_science: 'math_data',
  cybersecurity: 'cs',
  ai: 'cs',
  game_design: 'cs',
  astronomy: 'physics',
  geology: 'natural_sci',
  earth_science: 'natural_sci',
  archaeology: 'social_sci',
  pre_vet: 'premed',
  history: 'humanities',
  english: 'humanities',
  sociology: 'social_sci',
  journalism: 'media',
  fashion_design: 'arts',
  hospitality: 'business',
  applied_math: 'math_data',
  statistics: 'math_data',
  biology: 'natural_sci',
  chemistry: 'natural_sci',
  physics: 'natural_sci',
  industrial_eng: 'engineering',
  finance: 'business',
  prelaw: 'social_sci',
  cognitive_science: 'psychology',
  environmental: 'natural_sci',
  actuarial: 'math_data',
  public_health: 'premed',
  linguistics: 'humanities',
  biomedical_eng: 'engineering',
  chemical_eng: 'engineering',
  aerospace_eng: 'engineering',
  neuroscience: 'natural_sci',
  economics: 'business',
  accounting: 'business',
  education: 'psychology',
  film: 'media',
  music: 'arts',
  kinesiology: 'premed',
  nutrition: 'premed',
  pharmacy: 'premed',
  pre_dental: 'premed',
  nuclear_eng: 'engineering',
  robotics: 'engineering',
  pilot: 'aerospace_eng',
  political_sci: 'social_sci',
  intl_relations: 'social_sci',
  criminology: 'social_sci',
  criminal_psych: 'psychology',
  philosophy: 'humanities',
  graphic_design: 'arts',
  sport_management: 'business',
  sport_psychology: 'psychology',
  genetics: 'biology',
  molecular_bio: 'biology',
  cell_molecular_bio: 'biology',
  microbiology: 'biology',
  zoology: 'biology',
  marine_biology: 'biology',
  animal_science: 'biology',
  animal_behavior: 'biology',
  culinary: 'business', // 미국 대학 조리·호스피탈리티 프로그램은 외식 경영 중심 → 체크리스트·로드맵은 비즈니스 것을 사용
}
// 별칭 체인 재귀 해석 (예: genetics → biology → natural_sci)
export const majorParent = (value: string | null): string | null => {
  if (!value) return value
  let v = value
  for (let i = 0; i < 5 && majorAlias[v]; i++) v = majorAlias[v]
  return v
}

// direct-admit 판정용 — 로드맵·체크리스트는 상위 계열 것을 빌려 써도 되지만,
// direct-admit은 실제 지원 단위라 계열이 다른 전공(요리 등)은 별칭을 따라가면 틀린 학교가 잡힘
const directAdmitAliasExceptions = new Set(['culinary', 'pilot', 'hospitality', 'fashion_design', 'game_design', 'pre_vet'])
export const directAdmitParent = (value: string | null): string | null =>
  value && directAdmitAliasExceptions.has(value) ? value : majorParent(value)

// 목록 화면용 소그룹 — 트랙 안에서 비슷한 전공끼리 묶음 (모든 전공이 정확히 한 그룹에 속해야 함)
export interface MajorCluster { track: MajorTrack; ko: string; en: string; values: string[] }
export const majorClusters: MajorCluster[] = [
  { track: 'stem', ko: '공학·건축', en: 'Engineering & Architecture', values: ['engineering', 'industrial_eng', 'biomedical_eng', 'chemical_eng', 'aerospace_eng', 'nuclear_eng', 'robotics', 'pilot', 'architecture'] },
  { track: 'stem', ko: '컴퓨터·데이터', en: 'Computing & Data', values: ['cs', 'ai', 'data_science', 'cybersecurity', 'game_design', 'cognitive_science'] },
  { track: 'stem', ko: '수학', en: 'Math', values: ['math_data', 'applied_math', 'statistics', 'actuarial'] },
  { track: 'stem', ko: '자연과학', en: 'Natural Sciences', values: ['natural_sci', 'biology', 'genetics', 'molecular_bio', 'cell_molecular_bio', 'microbiology', 'zoology', 'marine_biology', 'animal_science', 'animal_behavior', 'neuroscience', 'chemistry', 'physics', 'astronomy', 'environmental', 'geology', 'earth_science'] },
  { track: 'stem', ko: '보건·의료', en: 'Health & Medicine', values: ['premed', 'nursing', 'public_health', 'kinesiology', 'nutrition', 'pharmacy', 'pre_dental', 'pre_vet'] },
  { track: 'liberal', ko: '비즈니스·경제', en: 'Business & Economics', values: ['business', 'finance', 'economics', 'accounting', 'sport_management'] },
  { track: 'liberal', ko: '사회·법·교육', en: 'Society, Law & Education', values: ['social_sci', 'prelaw', 'political_sci', 'intl_relations', 'criminology', 'sociology', 'education'] },
  { track: 'liberal', ko: '심리', en: 'Psychology', values: ['psychology', 'sport_psychology', 'criminal_psych'] },
  { track: 'liberal', ko: '인문·언어', en: 'Humanities & Language', values: ['humanities', 'history', 'archaeology', 'english', 'linguistics', 'philosophy'] },
  { track: 'liberal', ko: '예술·미디어', en: 'Arts & Media', values: ['arts', 'graphic_design', 'fashion_design', 'media', 'journalism', 'film', 'music'] },
  { track: 'liberal', ko: '요리·호스피탈리티', en: 'Culinary & Hospitality', values: ['culinary', 'hospitality'] },
]
