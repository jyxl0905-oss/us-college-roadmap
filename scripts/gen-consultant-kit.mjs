// AI 컨설턴트 스킬 묶음 만들기 — `node scripts/gen-consultant-kit.mjs`
// ai-consultant/PROMPT.md(손으로 쓴 본체 지침, 영어는 ai-consultant/en/PROMPT.md) + 사이트 검증 자료(src/data, src/guide) → 스킬 폴더·지식 파일·zip (한국어·영어)
// 사이트 빌드와는 별개. 사이트 자료를 고친 뒤 이 스크립트를 다시 돌리면 지식 파일이 따라 바뀜.
import { build } from 'esbuild'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const tmp = mkdtempSync(join(tmpdir(), 'consultant-kit-'))
// 콘텐츠 파일이 쓰는 i18n의 t(ko, en)를 언어별로 고정해 끼움 (브라우저 코드 없이 읽기 위해). 한국어·영어를 따로 묶어 두 번 실행
const i18nStub = (lang) => ({
  name: 'i18n-stub',
  setup(b) {
    b.onResolve({ filter: /\/i18n$/ }, () => ({ path: 'i18n-stub', namespace: 'stub' }))
    b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: lang === 'en' ? 'export const t = (ko, en) => en; export const getLang = () => "en"' : 'export const t = (ko) => ko; export const getLang = () => "ko"', loader: 'js' }))
  },
})
try {
  for (const lang of ['ko', 'en']) {
    const outfile = join(tmp, `kit-${lang}.mjs`)
    await build({ entryPoints: [join(root, 'scripts/consultant-kit/main.ts')], bundle: true, platform: 'node', format: 'esm', outfile, plugins: [i18nStub(lang)], logLevel: 'warning' })
    const { run } = await import(pathToFileURL(outfile).href)
    run(root, lang)
  }
} finally {
  rmSync(tmp, { recursive: true, force: true })
}
