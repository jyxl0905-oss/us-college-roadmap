import { t } from '../i18n'

// 1 → '첫 번째' / '#1'
const NTH = ['첫', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열']
export const nthLabel = (n: number) => t(NTH[n - 1] ? `${NTH[n - 1]} 번째` : `${n}번째`, `#${n}`)
