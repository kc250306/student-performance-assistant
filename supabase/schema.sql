-- Student Performance Assistant: Supabase schema
-- Run in the Supabase SQL editor, then run seed.sql.

create table if not exists students (
  id text primary key,
  name text not null,
  course text not null,
  semester int not null,
  profile text,                       -- label used only to generate sample data; never shown to the AI
  created_at timestamptz default now()
);

create table if not exists assessments (
  id bigint generated always as identity primary key,
  student_id text not null references students(id) on delete cascade,
  subject text not null,
  exam text not null,
  assessment_date date not null,
  internal_marks numeric not null,
  internal_max numeric not null default 50,
  assignment_marks numeric not null,
  assignment_max numeric not null default 20,
  attendance_pct numeric not null,
  unique (student_id, subject, exam)
);

create table if not exists topic_scores (
  id bigint generated always as identity primary key,
  student_id text not null references students(id) on delete cascade,
  subject text not null,
  topic text not null,
  exam text not null,
  assessment_date date not null,
  score numeric not null,
  unique (student_id, subject, topic, exam)
);

create table if not exists topic_progress (
  student_id text not null references students(id) on delete cascade,
  subject text not null,
  topic text not null,
  status text not null check (status in ('completed', 'pending')),
  primary key (student_id, subject, topic)
);

create table if not exists study_activity (
  student_id text not null references students(id) on delete cascade,
  subject text not null,
  practice_attempts int not null default 0,
  avg_practice_score numeric,
  last_activity date,
  primary key (student_id, subject)
);

-- Saved AI output (insights, recommendations, study plan) per student
create table if not exists ai_insights (
  id bigint generated always as identity primary key,
  student_id text not null references students(id) on delete cascade,
  source text not null,               -- 'claude' or 'rules'
  model text,
  language text default 'English',
  hours_per_week numeric,
  payload jsonb not null,
  created_at timestamptz default now()
);

-- Faculty review of AI recommendations
create table if not exists recommendation_reviews (
  id bigint generated always as identity primary key,
  student_id text not null references students(id) on delete cascade,
  insight_id bigint references ai_insights(id) on delete set null,
  status text not null check (status in ('approved', 'edited', 'rejected')),
  faculty_note text,
  reviewer text,
  created_at timestamptz default now()
);

create index if not exists idx_assessments_student on assessments(student_id);
create index if not exists idx_topic_scores_student on topic_scores(student_id);
create index if not exists idx_ai_insights_student on ai_insights(student_id, created_at desc);
create index if not exists idx_reviews_student on recommendation_reviews(student_id, created_at desc);

-- The app talks to Supabase only from the server with the service role key,
-- so Row Level Security is enabled with no public policies.
alter table students enable row level security;
alter table assessments enable row level security;
alter table topic_scores enable row level security;
alter table topic_progress enable row level security;
alter table study_activity enable row level security;
alter table ai_insights enable row level security;
alter table recommendation_reviews enable row level security;
