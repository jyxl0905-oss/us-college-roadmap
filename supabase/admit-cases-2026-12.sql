-- 합격 사례 (학생이 운영자에게 직접 알려 주고, 게시에 동의한 내용만)
-- 사례 내용은 공개 리포에 적지 않고 DB에만 둠: 학생이 빼 달라고 하면 행을 지우는 것으로 끝나도록
-- 이름·고등학교 이름·연락처는 저장하지 않음. data 형식은 src/cases/admitCases.ts 의 CaseData
create table if not exists public.admit_cases (
  id bigint generated always as identity primary key,
  published boolean not null default false, -- true인 것만 사이트에 보임
  sort_order int not null default 0,
  data jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.admit_cases enable row level security;
revoke all on public.admit_cases from anon, authenticated;
grant select on public.admit_cases to anon, authenticated;
create policy "published admit cases are readable by everyone" on public.admit_cases for select using (published);

-- 자세한 칸(성적·활동 등)은 로그인한 사람만: 비로그인(anon)은 detail 열을 아예 조회할 수 없음
alter table public.admit_cases add column if not exists detail jsonb;
alter table public.admit_cases add column if not exists has_detail boolean generated always as (detail is not null) stored;
revoke all on public.admit_cases from anon;
grant select (id, published, sort_order, data, has_detail) on public.admit_cases to anon;
