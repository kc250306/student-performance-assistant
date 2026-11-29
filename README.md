# Student Performance Assistant

An AI-enabled learning assistant that turns a student's marks, attendance and topic scores into an explained, personalised plan: which subjects are strong, which topics need work, why the student is struggling, what to study next, and whether it is working. Built for the Onfees "AI-Enabled Student Performance" assignment.

**Stack:** Next.js 15 (React + TypeScript) for frontend and API · Supabase (Postgres) · Recharts · rule-based recommendation engine (optional Claude layer, off by default) · Vercel.

## What it does

| Module from the brief | Where |
| --- | --- |
| 1. Student academic data management | `/data` (CSV import and export, dataset summary), `/students` (search, filter, sort) |
| 2. Academic performance analysis | Student dashboard: subject averages, overall score, best and worst subject, attendance, exam-by-exam comparison, trends |
| 3. AI learning gap identification | Weak subjects and topics, risk indicators with the numbers that caused them, AI learning gaps with cited evidence |
| 4. Personalised recommendations | Claude-generated priorities, topics, actions, resources, practice, revision frequency, assessment, expected outcome |
| 5. AI study plan generator | Weekly Monday to Sunday plan sized to the student's available hours |
| 6. Learning progress tracking | Progress and attendance charts across 4 exams, topic first vs latest, improvement verdict |
| 7. Student and faculty dashboards | `/students/[id]` and `/faculty` (class KPIs, subject analysis, attention lists, AI review queue) |
| Bonus | Grounded AI chatbot, AI practice quizzes, class-average comparison, multilingual recommendations |

## How recommendations are generated

1. **Deterministic analysis** (`src/lib/analysis.ts`, no AI). Exam score = 70% internal % + 30% assignment %. Trends use a least-squares slope across exams (±2.5 points per exam = improving or declining). Weak topic = average or latest below 50%. Risk flags (low overall, critical subject, low attendance, decline, low practice, pending topics) each store the numbers behind them.
2. **Evidence packet** (`src/lib/ai/evidence.ts`). Only those computed facts plus class averages are sent to Claude. The synthetic profile label used to generate the sample data is never sent.
3. **Structured output** (`src/lib/ai/claude.ts`, `schema.ts`). Claude must return a fixed Zod schema: learning gaps, prioritised recommendations, weekly plan, progress verdict, data caveats. Every gap and recommendation includes an `evidence` list quoting numbers from the packet. Grounding rules forbid invented marks, topics or URLs.
4. **Fallback** (`src/lib/ai/rules.ts`). If the AI is not configured, the gateway errors, or its free credit runs out, a rule-based engine fills the same schema. The engine can also be picked manually to compare with Claude.
5. **Human review.** Every result starts as pending; faculty approve, approve with edits, or reject it.

Full write-up: the `/methodology` page in the app.

## Sample dataset

`scripts/generate-data.mjs` creates 50 students with a fixed seed (B.Sc. PCM + Computer Science, semester 3): 4 subjects × 4 topics × 4 internal exams (Aug to Nov 2026), giving 800 exam records, 3,200 topic scores, topic progress and practice activity. Profiles: high performers (8), average (10), need support (7), low attendance (6), improving (7), declining (6), mixed strengths (6).

Outputs: `src/data/dataset.json` (bundled fallback), `supabase/seed.sql`, `data/students.csv` (import template). The Data page exports current records from `/api/export`.

## Run locally

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # analysis and rule-engine checks
```

Without any environment variables the app uses the bundled dataset and the rule-based engine.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `AI_ENABLED` | Set to `1` to turn on the optional Claude layer through Vercel AI Gateway (needs a card on the Vercel team for its free credit). Off by default: the live app uses the rule-based engine |
| `AI_MODEL` | Model ID, default `anthropic/claude-sonnet-5.5` (AI Gateway naming) |
| `AI_EFFORT` | Claude effort level, default `medium` |
| `AI_GATEWAY_API_KEY` | Only needed outside Vercel; on Vercel the project's OIDC token authenticates to AI Gateway automatically |
| `ANTHROPIC_API_KEY` | Optional: call the Anthropic API directly instead of the gateway (then use `claude-sonnet-5-5` as `AI_MODEL`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key used by API routes (never sent to the browser) |

Set them in Vercel under Project Settings → Environment Variables, then redeploy.

## Supabase setup

1. Create a project at supabase.com.
2. SQL editor → run `supabase/schema.sql`, then `supabase/seed.sql`.
3. Add the two Supabase variables above to Vercel and redeploy. The home page shows "Data source: Supabase" once connected; AI results and faculty reviews are then stored in `ai_insights` and `recommendation_reviews`.

## Project layout

```
src/lib/analysis.ts      metrics, trends, weak topics, risk flags, class summary
src/lib/ai/              evidence packet, Claude calls, schema, rule-based engine
src/lib/data.ts          loads from Supabase or the bundled dataset
src/lib/store.ts         saves AI results and reviews (Supabase or in-memory)
src/app/                 pages and API routes (insights, reviews, chat, quiz, import)
supabase/                schema.sql, seed.sql
scripts/                 data generator and tests
```

## Demo video outline (about 5 minutes)

1. Home: the problem (same score, different needs) and the 5-step workflow.
2. Data page: the 50-student dataset, CSV columns, import.
3. Student dashboard for a mixed-strength student: KPIs, subject vs class, trends, risk flags, topic charts.
4. Generate recommendations with Claude: gaps with evidence, recommendations, weekly plan for 8 hours, progress verdict; switch language to Hindi.
5. Compare with a second student of similar overall score to show different advice.
6. Chatbot question and a practice quiz.
7. Faculty dashboard: class analysis, attention lists, approve a recommendation in the review queue.
8. Methodology page: how the AI is kept grounded.
