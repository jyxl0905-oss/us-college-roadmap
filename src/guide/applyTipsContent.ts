// 지원 방식 가이드 추가 콘텐츠 — "이럴 땐 어떻게 되나"(상황별 규칙)와 Common App 사용 팁
// 전부 공식 페이지 기준 (2026-12-13 확인): Common App 도움말·공식 PDF, NACAC Guide to Ethical Practice(2026-08), College Board BigFuture, 각 대학 입학처
// 학교 이름이 붙은 문장은 그 학교 공식 페이지 내용이고, 다른 학교는 다를 수 있음. [한국어, 영어] 쌍

type KE = [string, string]
export interface Src { label: string; url: string }

const NACAC: Src = { label: 'NACAC Guide to Ethical Practice (2026)', url: 'https://www.nacacnet.org/wp-content/uploads/NACAC-Guide-to-Ethical-Practice-in-College-Admission.pdf' }
const EDA: Src = { label: 'Common App ED Agreement (2026)', url: 'https://apply.jhu.edu/wp-content/uploads/2026/08/2026_EDagreement.pdf' }
const BF_EARLY: Src = { label: 'College Board BigFuture — ED·EA', url: 'https://bigfuture.collegeboard.org/plan-for-college/apply-to-college/facts-about-early-decision-and-early-action' }
const CA_ED2: Src = { label: 'Common App — ED 불합격 후 ED II', url: 'https://appsupport.commonapp.org/applicantsupport/s/article/I-was-not-admitted-to-my-Early-Decision-college-and-now-I-cannot-select-Early-Decision-for-another-college' }

// ───────── 이럴 땐 어떻게 되나 ─────────
export type Verdict = 'no' | 'yes' | 'varies'
export interface Scenario { id: string; group: 'early' | 'binding' | 'spring'; q: KE; verdict: Verdict; short: KE; points: KE[]; sources: Src[] }

export const SCENARIO_GROUPS: { key: Scenario['group']; title: KE }[] = [
  { key: 'early', title: ['조기 지원 결과가 나온 뒤', 'After early-round decisions'] },
  { key: 'binding', title: ['ED 약속과 여러 학교 지원', 'ED commitments and applying to several schools'] },
  { key: 'spring', title: ['봄(3~5월)과 그 이후', 'Spring (Mar–May) and after'] },
]

export const SCENARIOS: Scenario[] = [
  {
    id: 'ed-denied', group: 'early', verdict: 'no',
    q: ['ED에 떨어지면, 같은 학교에 RD로 다시 지원할 수 있나요?', 'If I’m denied in ED, can I reapply to the same school in RD?'],
    short: ['안 돼요. 그해에는 그 학교 결과가 끝이에요.', 'No. That’s the school’s final decision for the year.'],
    points: [
      ['확인한 학교 모두 같았어요: Brown, Columbia, Dartmouth, Cornell, Johns Hopkins, Rice, Tufts, NYU, Bowdoin. 같은 해 RD 재지원을 허용하는 학교는 찾지 못했어요.', 'Every school we checked says the same: Brown, Columbia, Dartmouth, Cornell, Johns Hopkins, Rice, Tufts, NYU, Bowdoin. We found none that allows a same-year RD reapplication.'],
      ['Johns Hopkins는 ED1에서 떨어지면 ED2로도, RD로도 다시 지원할 수 없다고 밝혀요.', 'Johns Hopkins says students denied in ED I can’t reapply in ED II or RD.'],
      ['다른 학교에는 ED2·RD로 자유롭게 지원할 수 있어요. 남은 학교 목록을 다시 점검하세요.', 'You’re free to apply ED2 or RD to other schools — review your remaining list.'],
      ['다음 해에 다시 지원하는 건 가능한 학교가 많아요(예: Rice, Dartmouth).', 'Many schools let you apply again the following year (e.g., Rice, Dartmouth).'],
    ],
    sources: [
      { label: 'Brown — Early Decision', url: 'https://admission.brown.edu/first-year/early-decision' },
      { label: 'Columbia — Early Decision', url: 'https://undergrad.admissions.columbia.edu/early-decision' },
      { label: 'Johns Hopkins — FAQ', url: 'https://apply.jhu.edu/faq/' },
      { label: 'Rice — First-year applicants', url: 'https://admission.rice.edu/apply/first-year-domestic-applicants' },
      { label: 'Tufts — Early Decision', url: 'https://admissions.tufts.edu/apply/first-year-students/early-decision/' },
      { label: 'Bowdoin — Early Decision', url: 'https://www.bowdoin.edu/admissions/apply/early-decision/index.html' },
    ],
  },
  {
    id: 'ea-denied', group: 'early', verdict: 'no',
    q: ['EA·REA(구속력 없는 조기 지원)에 떨어지면 RD로 다시 지원할 수 있나요?', 'If I’m denied in EA or REA, can I reapply in RD?'],
    short: ['이것도 안 돼요. 다시 보고 싶은 지원자는 불합격이 아니라 보류로 처리해요.', 'Also no. Schools that want a second look defer you instead of denying.'],
    points: [
      ['MIT는 EA에서 불합격하면 Regular Action에 지원할 수 없다고 밝혀요(한 해에 원서 한 번).', 'MIT says students denied in Early Action can’t apply Regular Action (one application per year).'],
      ['Stanford(REA)와 Caltech(REA)도 불합격이 그해 최종 결과이고 RD 재지원이 안 된다고 밝혀요.', 'Stanford (REA) and Caltech (REA) also say a denial is final for the year with no RD reapplication.'],
      ['예외: Georgetown은 EA에서 불합격 처리를 하지 않고, 합격하지 못한 지원자를 모두 RD에서 다시 심사해요.', 'Exception: Georgetown doesn’t deny anyone in EA — everyone not admitted is reviewed again in RD.'],
    ],
    sources: [
      { label: 'MIT — First-year eligibility', url: 'https://mitadmissions.org/apply/firstyear/first-year-eligibility/' },
      { label: 'Stanford — Decision process', url: 'https://admission.stanford.edu/apply/first-year/decision_process.html' },
      { label: 'Caltech — Deadlines (REA FAQ)', url: 'https://www.admissions.caltech.edu/apply/first-year-applicants/deadlines' },
      { label: 'Georgetown — Early Action', url: 'https://uadmissions.georgetown.edu/early-action-program/' },
      { label: 'BigFuture — Can I apply again after early action?', url: 'https://bigfuture.collegeboard.org/help-center/can-i-apply-again-after-early-action' },
    ],
  },
  {
    id: 'deferred', group: 'early', verdict: 'varies',
    q: ['보류(defer)되면 뭘 해야 하나요?', 'What should I do if I’m deferred?'],
    short: ['보통은 자동으로 RD에서 다시 심사받아요. 다만 학교마다 해야 할 일이 달라요.', 'Usually you’re reviewed again in RD automatically — but what each school wants differs.'],
    points: [
      ['새로 지원할 필요는 없고, ED였다면 "합격하면 꼭 간다"는 약속도 풀려요(NACAC 윤리 기준, Cornell, Vanderbilt, Columbia).', 'No new application is needed, and a deferred ED application is no longer binding (NACAC, Cornell, Vanderbilt, Columbia).'],
      ['직접 신청해야 RD 심사에 남는 학교가 있어요: UVA(포털에서 defer form 제출), Caltech·Colorado College(RD 심사를 받겠다고 선택).', 'Some schools require action to stay in the pool: UVA (submit the defer form), Caltech and Colorado College (opt in to RD).'],
      ['업데이트를 반기는 학교: Columbia(중간 성적·새 성과), Johns Hopkins(새 점수·성적·관심 표현 글), Georgetown(새 점수·수상).', 'Schools that welcome updates: Columbia (mid-year grades, new achievements), Johns Hopkins (new scores, grades, statement of interest), Georgetown (new scores, honors).'],
      ['추가 자료를 보내지 말라는 학교: MIT(2월에 열리는 업데이트 양식만), UVA(defer form이 관심 표현 편지를 대신함), Michigan(정해진 양식 한 번만).', 'Schools that don’t want extras: MIT (only its February update form), UVA (the defer form replaces a letter of continued interest), Michigan (one optional form only).'],
      ['그래서 보류 통지 이메일과 지원자 포털의 안내를 먼저 읽고 그대로 하세요. 12학년 성적은 어디서나 중요해요.', 'So read the deferral notice and your applicant portal first and follow them. Senior-year grades matter everywhere.'],
    ],
    sources: [
      NACAC,
      { label: 'Cornell — Postponed from ED', url: 'https://faq.enrollment.cornell.edu/kb/article/455-what-should-i-expect-if-my-application-is-postponed-from-early-decision-to-regular-decision' },
      { label: 'UVA — Defer', url: 'https://admission.virginia.edu/defer' },
      { label: 'MIT — EA deferred FAQ', url: 'https://mitadmissions.org/pages/ea-deferred-faq/' },
      { label: 'Michigan — Postponed applicants FAQ', url: 'https://admissions.umich.edu/apply/first-year-applicants/selection-process/postponed-applicants-faq' },
      { label: 'Columbia — Early Decision', url: 'https://undergrad.admissions.columbia.edu/early-decision' },
    ],
  },
  {
    id: 'ed2-after', group: 'early', verdict: 'yes',
    q: ['ED1에서 떨어지거나 보류되면, 다른 학교에 ED2를 쓸 수 있나요?', 'After an ED1 denial or deferral, can I apply ED2 somewhere else?'],
    short: ['돼요. ED 한 곳, 그다음 ED2 한 곳을 차례로 쓸 수 있어요.', 'Yes. One ED, then one ED II, in sequence.'],
    points: [
      ['Common App 규칙: ED는 한 학교, ED II도 한 학교. 동시에 여러 곳은 안 돼요.', 'Common App rule: one college for ED and one for ED II — never several at once.'],
      ['ED1 결과가 나온 뒤 Common App에서 ED2가 선택되지 않으면, 두 번째 학교에 먼저 연락하라고 Common App이 안내해요.', 'If Common App won’t let you select ED II after your ED result, it says to contact the second college first.'],
      ['REA·SCEA에서 불합격·보류된 뒤에도 다른 학교 ED2에 지원할 수 있어요(Stanford, Harvard, Caltech).', 'After an REA/SCEA denial or deferral you may also apply ED2 elsewhere (Stanford, Harvard, Caltech).'],
      ['같은 학교 안에서 바꾸는 경우는 드물어요. UChicago는 EA에서 보류된 지원자가 1월 15일까지 ED2로 바꿀 수 있어요.', 'Switching within the same school is rare. UChicago lets deferred EA applicants change to ED II by January 15.'],
      ['ED2도 합격하면 꼭 가야 해요. 비용을 감당할 수 있는 학교인지 먼저 확인하세요.', 'ED2 is binding too — check that you can afford the school first.'],
    ],
    sources: [
      CA_ED2,
      { label: 'Stanford — Decision process', url: 'https://admission.stanford.edu/apply/first-year/decision_process.html' },
      { label: 'Harvard — REA FAQ', url: 'https://college.harvard.edu/resources/faq/if-i-apply-restrictive-early-action-harvard-may-i-apply-another-colleges-early' },
      { label: 'Emory — Deferred / plans', url: 'https://apply.emory.edu/apply/deferred.html' },
      { label: 'UChicago — Application', url: 'https://collegeadmissions.uchicago.edu/apply/application/' },
    ],
  },
  {
    id: 'switch-plan', group: 'early', verdict: 'varies',
    q: ['원서를 낸 뒤에 지원 방식을 바꿀 수 있나요? (EA→ED, ED→RD 등)', 'Can I change my plan after submitting? (EA→ED, ED→RD, …)'],
    short: ['결과가 나오기 전이면 되는 학교가 많아요. Common App이 아니라 학교에 직접 요청해요.', 'Often yes before a decision — but you ask the college, not Common App.'],
    points: [
      ['Common App 계정에서는 제출한 뒤 지원 방식을 바꿀 수 없어요. 학교 지원자 포털이나 입학처 이메일로 요청해요.', 'You can’t change the plan in your Common App account after submitting — use the college’s applicant portal or email admissions.'],
      ['학교마다 기한이 있어요. 예: Vanderbilt는 그 방식 마감 뒤 2주까지 포털에서, UChicago는 EA→ED1은 12월 1일·RD→ED2는 1월 15일까지.', 'Each school sets deadlines. E.g., Vanderbilt: in the portal up to 2 weeks after the plan’s deadline; UChicago: EA→ED I by Dec 1, RD→ED II by Jan 15.'],
      ['ED로 바꿀 때는 ED 동의서(학생·부모·카운슬러 서명)를 내야 해요.', 'Moving into ED requires the signed ED agreement (student, parent, counselor).'],
      ['ED→RD로 내리는 것도 되는 학교가 있어요(Johns Hopkins, Emory, Harvard는 REA↔RD).', 'Moving from ED to RD is possible at some schools (Johns Hopkins, Emory; Harvard for REA↔RD).'],
    ],
    sources: [
      { label: 'Common App (대학용 도움말) — 제출 후 지원 방식 변경', url: 'https://membersupport.commonapp.org/membersupport/s/article/One-of-our-applicants-wishes-to-switch-from-regular-decision-to-early-decision-How-can-the-applicant-access-the-ED-Agreement' },
      { label: 'UChicago — Changing your decision plan', url: 'https://collegeadmissions.uchicago.edu/apply/application/' },
      { label: 'Vanderbilt — Apply', url: 'https://admissions.vanderbilt.edu/apply/' },
      { label: 'Johns Hopkins — FAQ', url: 'https://apply.jhu.edu/faq/' },
      { label: 'Harvard — REA to RD', url: 'https://college.harvard.edu/resources/faq/i-applied-under-restrictive-early-action-i-would-be-considered-under-regular-decision' },
    ],
  },
  {
    id: 'ed-pending', group: 'binding', verdict: 'yes',
    q: ['ED를 넣고 기다리는 동안 다른 학교에도 지원해도 되나요?', 'Can I apply to other schools while my ED application is pending?'],
    short: ['돼요. ED만 한 곳이고, RD와 제한 없는 EA는 같이 낼 수 있어요.', 'Yes. Only ED is limited to one; RD and unrestricted EA are fine.'],
    points: [
      ['다만 ED 학교가 다른 조기 지원을 막는 경우가 있어요. Brown은 다른 학교의 ED·SCEA·REA와 같이 낼 수 없다고 밝혀요.', 'Some ED schools limit other early plans — Brown says you can’t also apply to another school’s ED, single-choice EA or REA.'],
      ['ED에 합격하면 다른 원서를 모두 바로 철회하고, 새 원서도 내지 않아야 해요(어느 나라 대학이든).', 'If admitted ED, withdraw all other applications promptly and file no new ones (in any country).'],
      ['재정지원을 신청했다면, ED 학교의 재정지원 결과를 받을 때까지는 철회하지 않아도 돼요.', 'If you applied for aid, you needn’t withdraw until you receive the ED school’s aid notification.'],
      ['ED 합격 뒤 등록 확정 기한은 짧아요(예: Cornell 1월 20일까지 확정, Michigan 1월 6일까지 등록금).', 'The deadline to confirm after an ED admit is short (e.g., Cornell: confirm by January 20; Michigan: deposit by January 6).'],
    ],
    sources: [
      EDA, BF_EARLY,
      { label: 'Cornell — ED outcomes', url: 'https://faq.enrollment.cornell.edu/kb/article/453-what-are-the-possible-decision-outcomes-for-an-early-decision-applicant/' },
      { label: 'Brown — Early Decision', url: 'https://admission.brown.edu/first-year/early-decision' },
      { label: 'Duke — Resources', url: 'https://admissions.duke.edu/resources/' },
      { label: 'Dartmouth — Applying early elsewhere', url: 'https://admissions.dartmouth.edu/glossary-question/if-i-apply-under-early-decision-program-can-i-apply-early-other-schools' },
    ],
  },
  {
    id: 'ed-cost', group: 'binding', verdict: 'varies',
    q: ['ED에 합격했는데 학비를 감당할 수 없으면요?', 'What if I’m admitted ED but can’t afford it?'],
    short: ['재정지원이 부족해서 다닐 수 없는 경우는 공식적으로 인정되는 사유예요.', 'Insufficient aid is the recognized reason for release.'],
    points: [
      ['NACAC 윤리 기준과 ED 동의서: 재정지원을 신청했는데 다닐 수 있는 수준의 지원을 받지 못하면 약속에서 풀려날 수 있어요.', 'NACAC and the ED agreement: aid applicants who aren’t offered an award that makes attendance possible may be released.'],
      ['순서는 재정지원 사무실과 먼저 상의 → 그래도 안 되면 입학처에 요청이에요(Columbia, Duke, NYU).', 'The process: talk to the financial aid office first, then ask admissions for release (Columbia, Duke, NYU).'],
      ['풀려나면 그해에 그 학교에서 다시 심사받을 수는 없어요(Michigan).', 'Once released, you can’t be considered again that cycle (Michigan).'],
      ['국제학생은 재정지원 신청 자체가 심사에 영향을 주는 학교(need-aware)가 많아요. ED 전에 학교 Net Price Calculator와 국제학생 재정지원 정책부터 확인하세요.', 'For international students, applying for aid often affects admission (need-aware). Check the Net Price Calculator and the school’s international aid policy before choosing ED.'],
    ],
    sources: [
      NACAC, EDA,
      { label: 'Columbia — Early Decision', url: 'https://undergrad.admissions.columbia.edu/early-decision' },
      { label: 'Duke — Resources', url: 'https://admissions.duke.edu/resources/' },
      { label: 'Michigan — ED decisions FAQ', url: 'https://admissions.umich.edu/apply/first-year-applicants/selection-process/ed-admission-decisions-faqs' },
    ],
  },
  {
    id: 'ed-break', group: 'binding', verdict: 'no',
    q: ['ED 약속을 그냥 어기거나, 두 학교에 ED를 내면요?', 'What if I just break ED, or apply ED to two schools?'],
    short: ['하면 안 돼요. 합격이 취소될 수 있어요.', 'Don’t. Offers can be withdrawn.'],
    points: [
      ['NACAC 윤리 기준은 ED 원서를 동시에 두 곳 이상 내는 것을 비윤리적 행위로 적고 있어요.', 'NACAC lists having more than one pending ED application as unethical.'],
      ['ED 동의서에는 학교가 내 이름과 ED 약속을 다른 대학과 공유할 수 있다는 내용이 있어요.', 'The ED agreement lets the college share your name and ED commitment with other institutions.'],
      ['Dartmouth: 구속력·제한 있는 조기 지원 두 곳에 합격하면 학교들이 합격을 취소할 수 있어요. Bowdoin: 합격과 재정지원을 취소할 수 있어요.', 'Dartmouth: if admitted to more than one binding/restricted program, the schools may rescind. Bowdoin: admission and aid may be withdrawn.'],
      ['MIT도 다른 학교에 구속력 있는 방식으로 합격하면 그 학교에 가야 한다고 밝혀요.', 'MIT also says that if you’re admitted somewhere binding, you must go there.'],
    ],
    sources: [
      NACAC, EDA,
      { label: 'Dartmouth — Applying early elsewhere', url: 'https://admissions.dartmouth.edu/glossary-question/if-i-apply-under-early-decision-program-can-i-apply-early-other-schools' },
      { label: 'Bowdoin — Early Decision', url: 'https://www.bowdoin.edu/admissions/apply/early-decision/index.html' },
      { label: 'MIT — Early vs. Regular', url: 'https://mitadmissions.org/apply/firstyear/early-vs-regular/' },
    ],
  },
  {
    id: 'ea-count', group: 'binding', verdict: 'yes',
    q: ['EA는 몇 군데까지 쓸 수 있나요?', 'How many EA applications can I submit?'],
    short: ['제한이 없어요. 제한은 REA·SCEA 같은 "제한 있는" 방식에서만 생겨요.', 'No limit. Limits come only from restrictive plans (REA/SCEA).'],
    points: [
      ['일반 EA는 구속력이 없고 여러 학교에 낼 수 있어요(NACAC, College Board).', 'Regular EA is non-binding and can be used at multiple colleges (NACAC, College Board).'],
      ['MIT는 자기 EA가 다른 지원을 제한하지 않는다고 밝혀요. 대신 다른 학교의 제한 규칙은 지켜야 해요.', 'MIT says its EA places no limits on where else you apply — but you must respect other schools’ restrictions.'],
      ['Georgetown EA는 다른 학교 EA는 되지만 구속력 있는 ED와는 같이 낼 수 없어요.', 'Georgetown EA allows other EA applications but no binding ED.'],
      ['Common App 전체로는 최대 20곳까지 지원할 수 있어요.', 'Across Common App you can apply to at most 20 colleges.'],
    ],
    sources: [
      NACAC, BF_EARLY,
      { label: 'MIT — Early vs. Regular', url: 'https://mitadmissions.org/apply/firstyear/early-vs-regular/' },
      { label: 'Georgetown — Early Action', url: 'https://uadmissions.georgetown.edu/early-action-program/' },
    ],
  },
  {
    id: 'waitlist', group: 'spring', verdict: 'varies',
    q: ['대기자 명단(waitlist)에 오르면요?', 'What if I’m waitlisted?'],
    short: ['합격도 불합격도 아니에요. 남겠다고 직접 답하고, 합격한 다른 학교에 5월 1일까지 등록해요.', 'Neither admit nor deny. Opt in, and commit to an admitted school by May 1.'],
    points: [
      ['명단에 남으려면 직접 답해야 해요(예: Stanford는 Waitlist Response Form). 자동으로 남지 않아요.', 'You must opt in to stay (e.g., Stanford’s Waitlist Response Form) — it isn’t automatic.'],
      ['대기 합격 연락은 보통 5월 1일 이후에 와요. 그래서 합격한 학교 한 곳에 먼저 등록(deposit)해 둬야 해요.', 'Waitlist offers usually come after May 1, so deposit at one school that admitted you.'],
      ['나중에 대기 학교에 합격해서 옮기면, 먼저 낸 등록금은 보통 돌려받지 못해요(College Board, Michigan).', 'If you later accept a waitlist offer, you usually forfeit the first deposit (College Board, Michigan).'],
      ['NACAC 기준: 대기 명단에 남는 데 돈을 받으면 안 되고, 5월 1일 이후 제안에는 최소 48시간 답할 시간을 줘야 해요.', 'NACAC: colleges shouldn’t charge to stay on a waitlist and should give at least 48 hours to answer offers made after May 1.'],
    ],
    sources: [
      { label: 'BigFuture — If you’re waitlisted', url: 'https://bigfuture.collegeboard.org/plan-for-college/apply-to-college/after-youve-applied/what-to-do-if-youre-waitlisted' },
      NACAC,
      { label: 'Stanford — Waitlist FAQ', url: 'https://admission.stanford.edu/faqs/waitlist.html' },
      { label: 'Michigan — Waitlisted applicants FAQ', url: 'https://admissions.umich.edu/apply/first-year-applicants/selection-process/waitlisted-applicants-faq' },
    ],
  },
  {
    id: 'may1', group: 'spring', verdict: 'no',
    q: ['고민되면 두 학교에 등록금(deposit)을 걸어 둬도 되나요?', 'Can I put down deposits at two schools while I decide?'],
    short: ['안 돼요. 5월 1일까지 한 학교만 골라요.', 'No. Choose one school by May 1.'],
    points: [
      ['5월 1일은 미국 대학 공통 등록 결정일이에요. EA·RD 합격자는 대부분 이날까지 고민할 수 있어요(ED는 예외).', 'May 1 is the national reply date; most EA and RD admits have until then (ED is the exception).'],
      ['NACAC 윤리 기준은 미국 대학 두 곳 이상에 등록금을 걸어 두는 것을 비윤리적이라고 적고 있어요.', 'NACAC says keeping an active enrollment deposit at more than one U.S. college is unethical.'],
      ['대기 명단에 남아 있는 것은 괜찮아요.', 'Staying on waitlists is fine.'],
    ],
    sources: [NACAC, { label: 'BigFuture — Last day to accept offers', url: 'https://bigfuture.collegeboard.org/help-center/what-last-day-accept-college-offers' }],
  },
  {
    id: 'next-year', group: 'spring', verdict: 'yes',
    q: ['올해 떨어진 학교에 내년에 다시 지원할 수 있나요?', 'Can I apply again next year to a school that denied me?'],
    short: ['대부분 돼요. 새 원서를 내야 하고, 대학에 다녔다면 편입으로 지원해요.', 'Usually yes — with a new application, and as a transfer if you’ve enrolled in college.'],
    points: [
      ['Cornell: 갭이어를 보내고 다른 대학에 풀타임으로 등록하지 않았다면 신입생으로, 등록했다면 편입(transfer)으로 다시 지원해요.', 'Cornell: reapply as a first-year if you took a gap year without enrolling full-time elsewhere; as a transfer if you did.'],
      ['Caltech·Rice는 불합격자가 다음 해에 다시 지원할 수 있다고 밝혀요.', 'Caltech and Rice say denied applicants may apply again the following cycle.'],
      ['Stanford는 학부 지원을 평생 3번(신입+편입 합쳐)까지만 받아요.', 'Stanford allows a lifetime total of three undergraduate applications (first-year and transfer combined).'],
    ],
    sources: [
      { label: 'Cornell — How do I reapply?', url: 'https://faq.enrollment.cornell.edu/kb/article/248-how-do-i-reapply' },
      { label: 'Caltech — For counselors', url: 'https://www.admissions.caltech.edu/apply/for-counselors' },
      { label: 'Rice — First-year applicants', url: 'https://admission.rice.edu/apply/first-year-domestic-applicants' },
      { label: 'Stanford — FAQ', url: 'https://admission.stanford.edu/faqs/waitlist.html' },
    ],
  },
  {
    id: 'rescind', group: 'spring', verdict: 'varies',
    q: ['합격한 뒤에 취소될 수도 있나요?', 'Can an offer be taken back after I’m admitted?'],
    short: ['모든 합격은 조건부예요. 12학년 성적을 끝까지 유지해야 해요.', 'Every offer is conditional — keep senior-year grades up to the end.'],
    points: [
      ['Princeton: 합격은 12학년을 잘 마치는 것이 조건이고, 1~6월 성적이 크게 떨어지면 취소될 수 있어요.', 'Princeton: admission is conditional on completing senior year; a significant drop between January and June can lead to withdrawal.'],
      ['UC: 최종 성적표를 받을 때까지 합격은 잠정적이고, 지원서 내용이 사실과 다르거나 12학년 성적이 크게 떨어지면 취소될 수 있어요.', 'UC: offers are provisional until the final transcript and may be revoked for inaccurate information or a significant senior-year drop.'],
      ['Columbia: ED 합격자는 수업 난이도와 성적을 유지해야 하고, 과목을 바꾸려면 먼저 승인을 받아야 해요.', 'Columbia: ED admits must keep their course rigor and performance; course changes need prior approval.'],
    ],
    sources: [
      { label: 'Princeton — FAQ', url: 'https://admission.princeton.edu/faqs?page=1' },
      { label: 'UC — Admissions decisions', url: 'https://admission.universityofcalifornia.edu/how-to-apply/applying-as-a-first-year/after-you-apply/admissions-decisions.html' },
      { label: 'Columbia — Early Decision', url: 'https://undergrad.admissions.columbia.edu/early-decision' },
    ],
  },
]

// ───────── Common App 팁 ─────────
export interface Tip { title: KE; body: KE; src: Src }
export interface TipGroup { key: string; title: KE; tips: Tip[] }

const CA = 'https://appsupport.commonapp.org/applicantsupport/s/article/'
const CA_FY: Src = { label: 'Common App — First-year students', url: 'https://www.commonapp.org/apply/first-year-students' }
const CA_INTL: Src = { label: 'Common App for international students (PDF, 2026-09)', url: 'https://www.commonapp.org/static/67884e7e31b6083ad9952a7f8a913ec0/Common-App-for-International_0.pdf' }

// 숫자로 보는 한도 — 화면 맨 위에 크게
export const CA_LIMITS: { n: string; label: KE; note: KE; src: Src }[] = [
  { n: '20', label: ['지원할 수 있는 학교 수', 'Colleges you can apply to'], note: ['목록에 추가하는 것도 최대 20곳. 제출한 학교는 목록에서 뺄 수 없어요.', 'You can add at most 20, and a college you’ve submitted to can’t be removed.'], src: { label: 'Common App', url: CA + 'How-many-colleges-can-I-add-to-my-Dashboard' } },
  { n: '10', label: ['활동(Activities)', 'Activities'], note: ['직책 50자 · 단체명 100자 · 설명 150자(영문 글자 수)', 'Position 50 characters · organization 100 · description 150'], src: { label: 'Common App (PDF)', url: 'https://www.commonapp.org/static/f45949473bb80a91c80aface729d83df/Approaching-Activities.pdf' } },
  { n: '5', label: ['수상(Honors)', 'Honors'], note: ['고등학교 때 받은 학업 관련 수상', 'Academic honors received in high school'], src: { label: 'Common App (PDF)', url: 'https://www.commonapp.org/static/72c7fb82f0c0c0b7832c341d2d5cb486/Gather-Materials-First-Year_3.pdf' } },
  { n: '300', label: ['Additional information 단어 수', 'Additional information words'], note: ['2025년 8월부터 650→300단어. Challenges and circumstances는 250단어.', 'Cut from 650 to 300 in Aug 2025. Challenges and circumstances: 250 words.'], src: { label: 'Common App blog', url: 'https://www.commonapp.org/blog/announcing-2025-2026-common-app-essay-prompts' } },
]

export const CA_TIP_GROUPS: TipGroup[] = [
  {
    key: 'submit', title: ['제출할 때', 'Submitting'],
    tips: [
      { title: ['학교마다 따로 제출해요', 'You submit to each college separately'], body: ['한 학교 제출은 3단계예요: ① 원서 PDF 확인 → ② 지원비 결제(있는 학교만) → ③ 서명하고 Submit. 결제만 하고 서명·Submit을 안 누르면 제출된 게 아니에요.', 'Each submission has 3 steps: review the PDF → pay the fee (if any) → sign and Submit. Paying without signing and clicking Submit doesn’t count.'], src: { label: 'Common App', url: CA + 'Why-is-my-application-not-submitted-even-though-I-paid-the-application-fee' } },
      { title: ['학교별 에세이(Writing Supplement)는 따로 내는 학교가 있어요', 'Some writing supplements are submitted separately'], body: ['이런 학교는 Common App 원서를 낸 다음에야 Writing Supplement를 확인하고 낼 수 있어요. 둘 다 냈는지 꼭 확인하세요.', 'At these colleges you can review and submit the Writing Supplement only after submitting the Common App — check that both went in.'], src: { label: 'Common App', url: CA + 'Why-isn-t-my-Writing-Supplement-showing-in-the-PDF-preview-of-my-Common-App' } },
      { title: ['마감은 "내가 있는 곳 시간"으로 밤 11:59', 'Deadline: 11:59 pm in your own time zone'], body: ['한국에 있으면 한국 시간으로 마감일 밤 11:59까지예요(대학이 있는 곳 시간이 아님). 화면에 찍히는 제출 시각은 미국 동부 시간이라 날짜가 달라 보일 수 있어요.', 'If you’re in Korea, it’s 11:59 pm Korea time on the deadline date — not the college’s time zone. Timestamps are recorded in U.S. Eastern Time, so the date shown can look different.'], src: { label: 'Common App', url: CA + 'When-is-the-deadline-for-my-application-submission' } },
      { title: ['낸 원서는 고칠 수 없어요', 'A submitted application can’t be changed'], body: ['한 학교에 제출한 원서는 수정이 안 되고, 고칠 게 있으면 그 학교 입학처에 직접 연락해야 해요. 아직 안 낸 학교용으로는 공통 부분을 계속 고칠 수 있어요.', 'Once submitted to a college, that application can’t be edited — contact its admissions office. You can keep editing the common sections for colleges you haven’t submitted to.'], src: { label: 'Common App', url: CA + 'Can-I-make-a-change-to-a-submitted-application' } },
      { title: ['에세이는 첫 제출 뒤에도 횟수 제한 없이 고칠 수 있어요', 'Unlimited essay edits after your first submission'], body: ['다만 이미 낸 학교에는 고친 내용이 가지 않아요. 조기 지원에 낸 에세이를 RD 전에 다듬는 건 가능해요.', 'But changes don’t reach colleges you’ve already submitted to. You can polish the essay between early and regular rounds.'], src: { label: 'Common App', url: CA + 'Is-there-a-limit-to-the-number-of-edits-I-can-make-to-my-personal-essay-once-I-ve-submitted-an-application' } },
    ],
  },
  {
    key: 'recs', title: ['추천서·ED 서명', 'Recommenders and ED signatures'],
    tips: [
      { title: ['추천인은 학교를 고른 뒤 초대해요', 'Invite recommenders after adding a college'], body: ['My Colleges에서 학교를 고르고 Recommenders and FERPA로 가요. FERPA 질문에 먼저 답해야 하고, 추천인은 학교에 배정해야 초대 이메일을 받아요. 학교가 Naviance 같은 시스템을 쓰면 거기서 진행해요.', 'In My Colleges pick a college, then open Recommenders and FERPA. Answer the FERPA release first; recommenders get an email only once assigned to a college. If your school uses Naviance or similar, you invite them there.'], src: CA_FY },
      { title: ['FERPA 선택은 나중에 못 바꿔요', 'Your FERPA choice locks'], body: ['첫 추천인이 서류를 내거나 내가 첫 원서를 내면 그 뒤로는 바꿀 수 없고, 모든 학교에 똑같이 적용돼요.', 'It locks once the first recommender submits a form or you submit your first application, and it applies to every college.'], src: { label: 'Common App', url: CA + 'How-can-I-change-my-FERPA-decision' } },
      { title: ['추천서보다 내 원서를 먼저 내도 돼요', 'You can submit before your recommenders do'], body: ['시스템상 추천서는 내가 원서를 낸 뒤에도 제출할 수 있어요. 마감 뒤에 도착해도 받아주는지는 학교마다 달라서 학교에 확인해야 해요.', 'Recommendations can be submitted after your application. Whether a college accepts them after its deadline varies — ask the college.'], src: { label: 'Common App', url: CA + 'Can-I-submit-my-application-before-my-recommenders-submit-their-forms' } },
      { title: ['카운슬러가 없어도 지원할 수 있어요', 'No counselor? You can still apply'], body: ['카운슬러가 없으면 내 성적 기록을 볼 수 있는 학교 담당자를 카운슬러 자리에 초대하면 돼요.', 'If you don’t have a counselor, invite any school official who has access to your academic records.'], src: CA_INTL },
      { title: ['ED는 세 사람이 서명해요', 'ED needs three signatures'], body: ['학생·카운슬러·부모(보호자)가 ED 동의서에 서명해요. 한 학교의 지원 방식을 ED로 골라야 동의서가 나타나요.', 'The student, counselor and a parent/guardian sign the ED agreement, which appears after you choose ED for one college.'], src: { label: 'Common App', url: CA + 'What-are-the-Early-Decision-requirements' } },
    ],
  },
  {
    key: 'fee', title: ['지원비', 'Application fees'],
    tips: [
      { title: ['지원비는 학교마다 따로 내요', 'Fees are per college'], body: ['금액은 학교가 정하고, 안 받는 학교도 있어요. 20곳을 다 쓰면 지원비만 해도 큰돈이라 미리 계산해 보세요.', 'Each college sets its own fee and some charge none. Twenty applications add up — budget ahead.'], src: CA_INTL },
      { title: ['국제학생 지원비 면제는 학교마다 달라요', 'Fee waivers for international students vary'], body: ['Common App 지원비 면제는 국제학생도 받을 수 있지만 학교마다 정책이 달라요. 2026-27 시즌부터 학교별로 "모든 학생 / 미국 학생만 / 해당 없음"이 표시돼요. 카운슬러(학교 담당자)가 확인해 줘야 해요.', 'International students may be eligible, but each college decides. From 2026–27 each college shows whether it accepts the waiver for all students, U.S. students only, or none. Your counselor must confirm it.'], src: { label: 'Common App', url: CA + 'What-do-I-need-to-know-about-the-Common-App-fee-waiver' } },
    ],
  },
  {
    key: 'etc', title: ['알아 두면 좋은 것', 'Good to know'],
    tips: [
      { title: ['계정은 미리 만들어도 돼요 (매년 8월 1일 새 시즌)', 'You can start early (new season every Aug 1)'], body: ['8월 1일에 새 시즌으로 바뀌어도 계정·공통 답변·학교 목록은 남아요. 학교별 질문 답, Writing Supplement, 추천인 초대, FERPA 답은 지워져요.', 'When the season rolls over on Aug 1, your account, common answers and college list carry over. Answers to college-specific questions, writing supplements, recommender invites and the FERPA release don’t.'], src: { label: 'Common App', url: CA + 'What-do-I-need-to-know-about-Account-Rollover' } },
      { title: ['Courses & Grades는 일부 학교만 요구해요', 'Courses & Grades is required by only some colleges'], body: ['고등학교 과목·성적을 직접 입력하는 칸인데, 요구하는 학교 목록에 내 학교가 없으면 안 써도 돼요.', 'This section asks you to enter your courses and grades; skip it if none of your colleges is on the list that requires it.'], src: { label: 'Common App', url: CA + 'Do-all-members-of-The-Common-Application-use-Courses-Grades-in-their-admissions-process' } },
      { title: ['시험 점수 입력은 선택이에요', 'Self-reporting test scores is optional'], body: ['SAT·ACT 점수를 원서에 적는 건 선택이에요. 점수를 요구하는 학교에는 공식 성적표를 따로 보내야 해요.', 'Entering SAT/ACT scores is optional; colleges that require scores still need official reports.'], src: { label: 'Common App (PDF)', url: 'https://www.commonapp.org/static/72c7fb82f0c0c0b7832c341d2d5cb486/Gather-Materials-First-Year_3.pdf' } },
      { title: ['활동 칸이 조금 바뀌었어요 (2026-27)', 'Activities changed slightly (2026–27)'], body: ['이름이 "Activities and experiences"로 바뀌고 직책(position/leadership) 칸이 선택 입력이 됐어요. 글자 수 제한은 그대로예요.', 'Renamed “Activities and experiences”; the position/leadership field is now optional. Character limits are unchanged.'], src: { label: 'Common App — What’s New 2026–27', url: 'https://www.commonapp.org/files/webinar_decks/Whats-New-with-Common-App-First-Year-2026-2027.pdf' } },
    ],
  },
]

// Common App을 쓰지 않거나 다른 원서도 받는 학교 — 각 대학 공식 페이지
export const OTHER_APPS: { name: string; body: KE; src: Src }[] = [
  { name: 'University of California (UC)', body: ['자체 원서만 받아요. 10월 1일~11월 30일에 제출하고, 원서 하나로 9개 캠퍼스에 지원해요(캠퍼스당 $80, 국제학생 $95). 에세이는 8개 질문 중 4개 × 350단어, 활동은 20개까지. 추천서는 받지 않고 SAT·ACT도 보지 않아요.', 'Own application only. File Oct 1–Nov 30; one application covers the 9 campuses ($80 per campus, $95 for international applicants). Answer 4 of 8 questions × 350 words; up to 20 activities. No recommendation letters; SAT/ACT not considered.'], src: { label: 'UC Admissions', url: 'https://admission.universityofcalifornia.edu/apply-now.html' } },
  { name: 'MIT', body: ['자체 지원 포털을 써요. EA 11월 1일, Regular Action 1월 4일 마감.', 'Uses its own application portal. Early Action Nov 1, Regular Action Jan 4.'], src: { label: 'MIT Admissions', url: 'https://mitadmissions.org/apply/firstyear/deadlines-requirements/' } },
  { name: 'Georgetown', body: ['2027년 가을 입학 지원부터 Common App도 받아요. 자체 원서와 둘 중 하나만 내면 되고, 어느 쪽이든 유불리는 없다고 밝혔어요.', 'Accepts the Common App starting with fall 2027 applicants, alongside its own application — pick one; it says neither has an advantage.'], src: { label: 'Georgetown (2026-07)', url: 'https://www.georgetown.edu/news/georgetown-begins-accepting-the-common-application-for-undergraduate-admissions/' } },
  { name: 'UT Austin', body: ['Common App과 ApplyTexas 둘 다 받고, 하나만 내면 돼요. 국제학생 지원비는 $90이고 국제학생 지원비 면제는 없어요.', 'Accepts both the Common App and ApplyTexas — submit only one. The international fee is $90 with no fee waivers for international students.'], src: { label: 'UT Austin FAQ', url: 'https://admissions.utexas.edu/apply/frequently-asked-questions/' } },
]
