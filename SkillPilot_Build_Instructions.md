# SkillPilot — Build Instructions for Claude Code

> Paste this whole file as your first message to Claude Code, or save it as `CLAUDE.md` in an empty repo folder and say: **"Read CLAUDE.md and build SkillPilot end to end, phase by phase. Do not stop between phases unless something is blocked."**

---

## 0. Context (read first)

- **What we are building:** SkillPilot, an AI trainer for **new local employees of Pakistani small businesses (SMBs)**. A shop owner uploads or types the company's policies (returns, discounts, greeting, complaints, cash handling, etc.). SkillPilot turns them into **realistic workplace scenarios**, then **role-plays the customer/manager in Urdu** (text or voice). The employee replies, and the AI **scores the reply against the company's own policy** and explains **how to improve**. There is also an **English practice mode** to improve the employee's spoken and written English.
- **Event:** AWSome Build Hackathon (GIKI), theme "Karobar, Redefined", track **People & Teams** (hiring, onboarding, training).
- **Hard deadline:** code + demo video submitted by **09:00 PKT, 12 Dec 2026**. Optimise for a **working end-to-end demo on realistic inputs**, not for completeness.
- **Judging (keep in mind while building):** real problem 20%, smart/original + fits WhatsApp/Urdu/low-cost 20%, **working live demo 25%**, build quality + **human approval of risky actions** + **made-up, labelled data** 10%, presentation 15%, **real use of AWS** 10%.
- **Rules that affect code:**
  1. Use **only made-up data**. Every seeded record and every screen that shows seed data shows a small badge: **"Sample data — made up"**.
  2. **A human approves risky actions.** In SkillPilot: AI-generated scenarios must be **approved by the owner before employees see them**; the AI **never marks an employee "not ready / failed" on its own** — it suggests, the owner confirms.

---

## 1. Working rules for you (Claude Code)

1. Work in the phases below, **in order**. After each phase: run it, fix errors, `git commit` with a clear message, then continue.
2. **Local first, cloud last.** Everything must run locally with `docker compose up` before any AWS deploy.
3. **Do not over-engineer.** The design patterns below are required, but each one should be a small, readable file. No pattern for its own sake.
4. Use **TypeScript** on both frontend and backend.
5. Keep secrets out of git. Use `.env` locally (`.env.example` committed) and **AWS Secrets Manager** in the cloud.
6. All AI outputs must be **validated with Zod**. If validation fails, retry once with a "fix your JSON" message, then return a friendly error.
7. Every AI prompt lives in `backend/src/modules/ai/prompts/*.ts` so prompts are easy to tune.
8. If something is blocked (e.g., Bedrock model access not enabled, missing AWS credentials), **print exactly what the human must do**, then continue with the next unblocked task.
9. Before creating paid AWS resources, print a one-paragraph list of what will be created and the rough cost, then continue.
10. If running behind schedule, follow the **Cut List** in section 12.

---

## 1A. Skills to use (load each one before the step it covers)

The **aws-core** plugin and the **frontend-design** skill are installed. **Before starting each task below, load the listed skill with the Skill tool and follow its guidance.** Skill names may appear with an `aws-core:` prefix. If a skill isn't available in this session, say so once and carry on without it.

| When (phase / task) | Skill to load | What to use it for |
|---|---|---|
| Before **any** AWS command (start of Phase 3, and whenever credentials fail or expire) | `aws-core:signing-in-to-aws` | Make sure AWS CLI/SDK credentials work (`aws sts get-caller-identity`). Fix "no credentials", "expired token" and `AccessDeniedException` caused by missing credentials |
| **Phase 1**: before writing any frontend code. **Phase 10**: polish | `frontend-design` | Choose a clear visual direction (mobile-first, WhatsApp-like chat, Urdu Nastaliq typography, RTL), good colours and spacing, so it doesn't look like a template. Re-check every screen with it in Phase 10 |
| **Phase 1**: whenever backend code imports `@aws-sdk/*` (S3, Bedrock, Transcribe, Polly, Secrets Manager) | `aws-core:aws-sdk-js-v3-usage` | Correct SDK v3 client setup, credential chain (instance role in App Runner, no hard-coded keys), error handling, streaming (Transcribe Streaming), presigned S3 URLs |
| **Phase 3**: RAG embeddings. **Phase 4–5**: scenario generation, role-play, evaluation. Any Bedrock error | `aws-core:amazon-bedrock` | Converse API usage, picking a model ID or inference profile the account can access, Titan Text Embeddings V2, JSON-output prompting, prompt caching for the long system prompt + policy context, fixing `ThrottlingException` / `AccessDeniedException` / "model access not enabled" |
| **Phase 2–3**: schema + pgvector setup. **Phase 9**: creating RDS | `aws-core:aws-database` | Confirm RDS PostgreSQL + pgvector is the right fit, right-size the instance (`db.t4g.micro`), enable the `vector` extension, private networking, connection settings for App Runner |
| **Phase 3**: policy uploads. **Phase 6**: voice clips + Polly MP3s. **Phase 9**: frontend bucket | `aws-core:aws-storage` | S3 bucket setup (private, block public access, encryption), lifecycle rule to delete voice clips after 1 day, presigned URLs |
| **Phase 9**: App Runner instance role, ECR access role, S3/Bedrock/Transcribe/Polly/Secrets permissions | `aws-core:aws-iam` | Least-privilege policies scoped to our buckets, secrets and models; correct trust policies for the App Runner service and instance roles |
| **Phase 9**: storing `DATABASE_URL` and `SESSION_SECRET` | `aws-core:aws-secrets-manager` | Create secrets and reference them from App Runner env vars **without ever printing secret values** into the chat or logs |
| **Phase 9**: if App Runner is blocked or you need a fallback compute choice | `aws-core:aws-serverless` | Only as a fallback: decide between App Runner and Lambda + API Gateway. Default stays App Runner |
| **Phase 9**: CloudFront distribution (S3 origin with OAC + `/api/*` behaviour to App Runner), optional WAF | `aws-core:aws-networking` | CloudFront behaviours, cache policy (disabled for `/api/*`), forwarding cookies/headers, SPA fallback, optional WAF managed rules + rate limiting |
| **Phase 9–10**: when anything breaks after deploy (500s, timeouts, health check failing) | `aws-core:aws-observability` | Read App Runner logs in CloudWatch, add a simple alarm on 5xx, find the failing request quickly |
| **Phase 9–10**: when something fails and the cause isn't obvious | `aws-core:aws-investigation` | Trace a failed request across CloudFront → App Runner → RDS/Bedrock using the logs already recorded |
| **Phase 9**: before creating paid resources, and once at the end | `aws-core:aws-billing-and-cost-management` | Rough cost estimate for RDS, App Runner, CloudFront, Bedrock, Transcribe and Polly. Add a small budget alert (e.g. US$20) so the team isn't surprised |
| **Optional** (only if Amplify is chosen instead of S3 + CloudFront for the frontend) | `aws-core:aws-amplify` | Fastest path to host the React build from GitHub. Not the default plan; use only if CloudFront setup is blocked |
| **Phase 1**: right after `frontend-design`, before building any screen. **Phase 5–8**: each new page. **Phase 10**: final UI check | `ui-ux-pro-max` (third-party, see install below) | Generate SkillPilot's **design system** (style, colour palette, font pairing, UX rules, anti-patterns, pre-delivery checklist) for a mobile-first, React + Tailwind training app for Pakistani shop staff. Use its UX guidelines for the chat screen, mic button, score/rubric charts and owner dashboard. Run its pre-delivery checklist on every page in Phase 10 |

### Installing `ui-ux-pro-max` (third-party, open-source MIT skill)
Source: https://github.com/nextlevelbuilder/ui-ux-pro-max-skill. It is **not** part of aws-core, so install it once in Claude Code:

```
/plugin marketplace add nextlevelbuilder/ui-ux-pro-max-skill
/plugin install ui-ux-pro-max@ui-ux-pro-max-skill
```
Alternative (project-level): `npm install -g ui-ux-pro-max-cli`, then in the repo `uipro init --ai claude`.

- It activates automatically for UI/UX work in Claude Code. You can also call its search script directly (needs **Python 3**; if Python is missing, ask the human to install it rather than installing it yourself):
  ```
  python3 .claude/skills/ui-ux-pro-max/scripts/search.py "employee training app retail Pakistan chat mobile" --design-system -p "SkillPilot"
  ```
- Save the generated design system to `frontend/DESIGN.md` and follow it on every screen.
- **How it works with `frontend-design`:** use `ui-ux-pro-max` for the concrete design system (palette, fonts, UX rules, checklist) and `frontend-design` for the overall look and to stop the UI looking like a template. If they disagree, keep **readability on a cheap Android phone, Urdu RTL support and big tap targets** first.
- Font rule overrides any suggestion: Urdu script must use **Noto Nastaliq Urdu** (free, Google Fonts) with `dir="rtl"`.

**Performance tips for the skills:**
- Load a skill **once per phase**, not before every file edit.
- Load **amazon-bedrock** before writing the first prompt. Model ID, region and inference-profile mistakes are the most common time-wasters.
- Load **aws-iam** and **aws-secrets-manager** together at the start of Phase 9. Permission errors cause most deploy failures.
- If a skill's advice conflicts with this file on **scope** (e.g. it suggests CDK, Cognito or a bigger instance), **this file wins**: we're optimising for a working demo by 9 AM.

---

## 1B. Cost rule: free first

**Rule:** before using **any** paid service, check for a free substitute or a free tier / free trial, and use that when it doesn't break the demo. Print a one-line note each time you choose a substitute. Never create anything that keeps charging by the hour without saying so (NAT Gateways, interface VPC endpoints, WAF, large RDS instances). Load `aws-core:aws-billing-and-cost-management` once to check the account's **Free Tier / free credits** status (newer AWS accounts get free credits instead of the old 12-month Free Tier; check which one this account has).

| Paid item | Free / cheaper substitute to use | Notes |
|---|---|---|
| **AWS App Runner** (no free tier) | **EC2 `t3.micro` / `t2.micro`** (Free Tier eligible) running the backend Docker container | **Default for this build.** Put EC2 in the same VPC as RDS, so RDS stays private and no NAT Gateway is needed. Use App Runner only if the account has credits and EC2 setup is blocked |
| **App Runner VPC connector + NAT Gateway** | Not needed with EC2 | ⚠️ With an App Runner VPC connector, all outbound traffic (Bedrock, S3, Polly) goes through the VPC and needs a **NAT Gateway (paid by the hour)** or interface endpoints (also paid). This is a cost trap; avoid it |
| **Amazon RDS PostgreSQL** | RDS `db.t4g.micro` / `db.t3.micro`, 20 GB gp2/gp3, **single-AZ**, no Performance Insights, backups 1 day | Free Tier eligible or covered by credits. Local dev uses the free `pgvector/pgvector:pg16` Docker image. If RDS is not free on this account, **ask the human** before creating it, and offer the fallback: Postgres + pgvector in Docker on the same EC2 instance (free) |
| **AWS Secrets Manager** (≈US$0.40/secret/month after a 30-day trial) | **SSM Parameter Store `SecureString`** (standard tier is free) | Default: Parameter Store. EC2 reads parameters at start-up via its instance role. Load `aws-core:aws-secrets-manager` anyway for the "never print secrets" rules |
| **AWS WAF** (paid per web ACL + rule) | Skip; use `express-rate-limit` + `helmet` in the app (free) | Mention WAF as "production next step" on the architecture slide |
| **CloudFront** | Keep (generous always-free monthly allowance) | Origins: S3 (OAC) for the frontend, EC2 (HTTP origin, port 80/8080) for `/api/*` |
| **ACM / custom domain** | Skip; use the free CloudFront `*.cloudfront.net` HTTPS URL | |
| **Amazon ECR** | Free Tier storage is enough for one image. Free alternative: build the image directly on EC2 from the GitHub repo | |
| **Amazon Bedrock** (pay per token, no free tier) | Use the **cheapest model that does the job**: a small, fast model (e.g. a Claude Haiku-class model or Amazon Nova Lite/Micro) for role-play turns; a stronger model only for evaluation and scenario generation. Titan Text Embeddings V2 is very cheap | During development, set `AI_PROVIDER=mock` for UI work so you don't spend tokens on every page reload. Use prompt caching for the long policy context. Cap `maxTokens` (role-play 300, evaluation 1,200) |
| **Amazon Transcribe / Polly** (free tier minutes/characters on eligible accounts; otherwise per use) | **Browser Web Speech API** (`VOICE_PROVIDER=browser`): free speech-to-text and text-to-speech in Chrome | Use the AWS path for the demo if it's free or covered by credits; otherwise default to the browser path and show the AWS path as an option |
| **CloudWatch Logs** | Keep (free tier covers basic logs); set log retention to **3 days** | |
| **S3** | Keep (tiny usage); lifecycle rule deletes voice clips after 1 day | |
| Third-party paid APIs (OpenAI etc.) | **Don't use.** Bedrock only (AWS marks + one bill) | |

**After the demo:** print a short "tear-down" command list (stop EC2, delete or stop RDS, delete the CloudFront distribution if unused) so the team isn't charged later. **Do not run it** without the human asking.

---

## 2. Final architecture

```
                ┌──────────────────────── Amazon CloudFront (HTTPS, one domain) ────────────────────────┐
 Browser  ───▶  │  /*      → S3 bucket (React + Vite build, private, Origin Access Control)            │
 (phone-size    │  /api/*  → EC2 free tier (Node.js + Express in Docker) — App Runner is the paid alt │
  web app)      └──────────────────────────────────────────────────────────────────────────────────────┘
                                                   │
                     ┌─────────────────────────────┼──────────────────────────────────────┐
                     ▼                             ▼                                      ▼
           Amazon RDS PostgreSQL 16        Amazon Bedrock                         Amazon S3 (uploads)
           + pgvector                      • LLM via Converse API                 • policy documents
           • users, businesses,            • Titan Text Embeddings V2             • voice clips (short-lived)
             policies, chunks(vector),       (RAG over company policies)
             scenarios, sessions, scores
                                           Amazon Transcribe (speech → text)      Amazon Polly (text → speech)
                                           SSM Parameter Store (free), CloudWatch Logs, IAM
```

**Why one CloudFront domain for both frontend and `/api`:** we use HTTP-only session cookies. If the frontend and API are on different domains, the cookie becomes third-party and browsers may block it. Routing `/api/*` through the same CloudFront distribution keeps cookies first-party. **Do this; it is important.**

**Backend → RDS:** EC2 and RDS sit in the same VPC; RDS is private and its security group only allows the EC2 security group on port 5432. No NAT Gateway needed (EC2 has a public IP for outbound calls to Bedrock/S3/Polly). See section 1B for why App Runner + VPC connector is avoided.

---

## 3. Tech stack (final)

| Layer | Technology |
|---|---|
| Frontend | React + Vite + TypeScript, Tailwind CSS, React Router, TanStack Query |
| Urdu text | `Noto Nastaliq Urdu` (Google Fonts) for Urdu script, `dir="rtl"` on Urdu blocks |
| Backend | Node.js 20 + Express + TypeScript |
| Validation | Zod (API inputs **and** AI outputs) |
| DB | PostgreSQL 16 + **pgvector**, accessed with `pg` + a thin repository layer (or Drizzle ORM — pick one, keep it simple) |
| Migrations | Plain SQL files in `backend/migrations` run by a tiny script, or Drizzle migrations |
| Auth | `express-session` + `connect-pg-simple`, HTTP-only, `Secure`, `SameSite=Lax` cookies; bcrypt passwords |
| AI | Amazon Bedrock **Converse API** via `@aws-sdk/client-bedrock-runtime` |
| Embeddings | Bedrock **Titan Text Embeddings V2** (`amazon.titan-embed-text-v2:0`, 1024 dims) — verify the ID with `aws bedrock list-foundation-models` |
| Speech → text | Amazon Transcribe **Streaming** (`@aws-sdk/client-transcribe-streaming`) |
| Text → speech | Amazon Polly (`@aws-sdk/client-polly`) |
| Files | Amazon S3 (`@aws-sdk/client-s3`), PDF text with `pdf-parse` |
| Audio conversion | `ffmpeg` installed in the backend Docker image (webm/opus → 16 kHz PCM) |
| Real-time | **Skip Socket.IO.** Plain REST is enough for turn-by-turn role-play. |
| Container | Docker (backend), docker-compose (local: backend + `pgvector/pgvector:pg16`) |
| Deploy | EC2 free tier running the backend container (App Runner as paid alternative), S3 + CloudFront (frontend), RDS PostgreSQL, SSM Parameter Store, CloudWatch |

### ⚠️ Language support facts (design around these)

- **Amazon Transcribe has no Urdu.** It supports Hindi (`hi-IN`). Spoken Urdu and Hindi are very close in everyday speech, so: **transcribe Urdu speech with `hi-IN`**, then let the LLM interpret the transcript (it may come back in Devanagari; that is fine — the LLM understands it and we display the LLM's clean Urdu version).
- **Amazon Polly has no Urdu voice.** Use a **Hindi neural voice** (check the available Hindi voices with `aws polly describe-voices --language-code hi-IN`, e.g. *Kajal*). For speech output, ask the LLM for a `speak_text` field written in **Devanagari script in everyday Hindustani (Urdu-friendly words, avoid Sanskritised Hindi)**, and a separate `display_text` in **Urdu script or Roman Urdu** for the screen. The voice will sound like natural spoken Urdu/Hindustani.
- **English practice mode:** Transcribe `en-US` (or `en-IN`) + Polly English voice.
- **Fallback (feature flag `VOICE_PROVIDER=browser`):** use the browser Web Speech API (`SpeechRecognition` with `lang="ur-PK"`, and `speechSynthesis`) if AWS voice is too slow or inaccurate during testing. Default is `aws`.
- **Test voice in Phase 6 with a real Urdu clip before relying on it in the demo.**

---

## 4. Folder structure

```
skillpilot/
  docker-compose.yml
  .env.example
  README.md                 # how to run locally + deploy + demo script
  frontend/
    src/
      api/                  # fetch client (credentials: 'include'), typed endpoints
      components/           # ChatBubble, MicButton, ScoreCard, SampleDataBadge, ...
      pages/
        Login.tsx
        owner/Dashboard.tsx
        owner/Policies.tsx
        owner/Scenarios.tsx        # review + approve AI-generated scenarios
        owner/Employees.tsx        # progress, confirm readiness
        employee/Home.tsx
        employee/Training.tsx      # role-play chat (text + voice)
        employee/Result.tsx        # score + feedback
        employee/EnglishPractice.tsx
      i18n/                 # ur, roman-ur, en UI strings
  backend/
    Dockerfile
    migrations/
    src/
      main.ts               # composition root (dependency injection wiring)
      config/
      shared/               # errors, logger, zod helpers, event bus
      modules/
        auth/
        business/
        employee/
        policy/             # upload, chunk, embed, search (RAG)
        scenario/           # factory + generation + approval
        training/           # session workflow (template method)
        ai/                 # adapters + prompts
        evaluation/         # strategies per industry
        reporting/
        voice/              # transcribe + polly adapters
      seed/                 # made-up sample data
```

Each module has: `*.routes.ts` (presentation) → `*.service.ts` (application) → `*.domain.ts` (rules/entities) → `*.repository.ts` (infrastructure).

---

## 5. Design patterns (small, practical implementations)

| Pattern | Where | Implementation |
|---|---|---|
| **Adapter** | `modules/ai` | `interface LlmProvider { chat(msgs, opts): Promise<string>; embed(text): Promise<number[]> }`. `BedrockProvider` (default) and `MockProvider` (for offline tests / fallback). Same for `SpeechToText` (`TranscribeAdapter`, `BrowserNoop`) and `TextToSpeech` (`PollyAdapter`). |
| **Factory Method** | `modules/scenario` | `ScenarioFactory.create(type)` returns `CustomerComplaintScenario`, `ReturnRefundScenario`, `DiscountRequestScenario`, `CashHandlingScenario`, `DifficultCustomerScenario`, `EnglishConversationScenario`. Each knows its persona, opening line style, and which policy topics to retrieve. |
| **Strategy** | `modules/evaluation` | `EvaluationStrategy` per industry: `RetailClothingStrategy`, `RestaurantStrategy`, `PharmacyStrategy` (stricter on safety/compliance), `GeneralStrategy`, plus `EnglishFluencyStrategy`. Each defines rubric weights. |
| **Template Method** | `modules/training` | `abstract class TrainingWorkflow { start(); handleTurn(); shouldEnd(); finish(); }` with fixed order: load scenario → retrieve policy context → AI turn → employee turn → … → evaluate → emit event. `UrduRoleplayWorkflow` and `EnglishPracticeWorkflow` override the steps that differ. |
| **Repository** | every module | All SQL lives in `*.repository.ts`. Services never write SQL. |
| **Observer** | `shared/eventBus.ts` | Tiny typed in-process event emitter. On `session.completed` → EvaluationService scores it → on `session.evaluated` → ReportingService updates employee progress. |
| **Dependency Injection** | `main.ts` | Manual constructor injection (no DI library). Build repositories → providers → services → routes in one composition root. |

---

## 6. Database schema (PostgreSQL + pgvector)

```sql
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  industry TEXT NOT NULL CHECK (industry IN ('retail_clothing','restaurant','pharmacy','general')),
  city TEXT,
  is_sample BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner','employee')),
  preferred_language TEXT NOT NULL DEFAULT 'roman_ur' CHECK (preferred_language IN ('ur','roman_ur','en')),
  job_title TEXT,
  readiness_status TEXT NOT NULL DEFAULT 'in_training'
    CHECK (readiness_status IN ('in_training','suggested_ready','ready','needs_more_training')),
  is_sample BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('typed','upload')),
  s3_key TEXT,
  raw_text TEXT NOT NULL,
  is_sample BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE policy_chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  policy_id UUID REFERENCES policies(id) ON DELETE CASCADE,
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  embedding vector(1024) NOT NULL
);
CREATE INDEX ON policy_chunks USING hnsw (embedding vector_cosine_ops);

CREATE TABLE scenarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  type TEXT NOT NULL,           -- factory type
  title TEXT NOT NULL,
  situation_ur TEXT NOT NULL,   -- shown to employee
  persona JSONB NOT NULL,       -- {name, mood, goal, difficulty}
  expected_behaviour JSONB NOT NULL, -- bullet list grounded in policy
  policy_refs UUID[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'pending_approval'
    CHECK (status IN ('pending_approval','approved','rejected')),
  approved_by UUID REFERENCES users(id),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE training_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scenario_id UUID REFERENCES scenarios(id),
  employee_id UUID REFERENCES users(id),
  mode TEXT NOT NULL CHECK (mode IN ('urdu_roleplay','english_practice')),
  input_mode TEXT NOT NULL DEFAULT 'text' CHECK (input_mode IN ('text','voice')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','completed','evaluated')),
  started_at TIMESTAMPTZ DEFAULT now(),
  ended_at TIMESTAMPTZ
);

CREATE TABLE session_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES training_sessions(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('ai','employee')),
  display_text TEXT NOT NULL,
  transcript_raw TEXT,          -- raw STT output if voice
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID UNIQUE REFERENCES training_sessions(id) ON DELETE CASCADE,
  overall_score INT NOT NULL CHECK (overall_score BETWEEN 0 AND 100),
  rubric JSONB NOT NULL,        -- [{criterion, score, comment}]
  strengths JSONB NOT NULL,
  improvements JSONB NOT NULL,
  better_reply_example TEXT NOT NULL,
  policy_violations JSONB NOT NULL DEFAULT '[]',
  english_feedback JSONB,       -- only for english_practice
  created_at TIMESTAMPTZ DEFAULT now()
);

-- session store table is created by connect-pg-simple (createTableIfMissing: true)
```

---

## 7. API (REST, all under `/api`)

**Auth**
- `POST /api/auth/login` `{email, password}` → sets cookie
- `POST /api/auth/logout`
- `GET  /api/auth/me`

**Owner**
- `GET  /api/business` · `PATCH /api/business`
- `POST /api/policies` (typed text) · `POST /api/policies/upload` (multipart PDF/TXT → S3 → extract → chunk → embed)
- `GET  /api/policies` · `DELETE /api/policies/:id`
- `POST /api/scenarios/generate` `{type?, count}` → AI creates scenarios with status `pending_approval`
- `GET  /api/scenarios?status=` · `PATCH /api/scenarios/:id` (edit) · `POST /api/scenarios/:id/approve` · `POST /api/scenarios/:id/reject`
- `GET  /api/employees` · `POST /api/employees` · `GET /api/employees/:id/progress`
- `POST /api/employees/:id/readiness` `{status: 'ready'|'needs_more_training'}` ← **owner confirms; AI only suggests**
- `GET  /api/reports/overview` (completion %, average scores, weakest policy topics)

**Employee**
- `GET  /api/training/scenarios` (approved only)
- `POST /api/training/sessions` `{scenarioId, mode, inputMode}` → returns AI opening line (+ audio URL if voice)
- `POST /api/training/sessions/:id/turn` `{text}` **or** multipart `{audio}` → returns `{employeeTranscript, aiReply:{display_text, speak_text}, audioUrl?, done}`
- `POST /api/training/sessions/:id/finish` → triggers evaluation (observer)
- `GET  /api/training/sessions/:id/result`
- `POST /api/english/sessions` · same turn/finish/result flow with `mode='english_practice'`

**Voice**
- `POST /api/voice/tts` `{text, lang}` → returns presigned S3 URL to MP3 (or streams audio)
- Audio limits: max 30 s per clip, max 5 MB.

**Security basics:** role middleware (`requireOwner`, `requireEmployee`), every query scoped by `business_id` from the session, rate-limit AI endpoints (`express-rate-limit`), `helmet`, CORS only if needed (same domain via CloudFront).

---

## 8. AI design (prompts + JSON contracts)

Use Bedrock **Converse API**. Model ID from env `BEDROCK_MODEL_ID` (use a Claude model that the account has access to; if the region requires an inference profile, use the `us.`-prefixed profile ID — check with `aws bedrock list-inference-profiles`). Temperature 0.7 for role-play, 0.2 for evaluation and scenario generation.

### 8.1 RAG over company policies
1. Ingest: text → split into ~500-token chunks with 50-token overlap → embed each with Titan V2 → insert into `policy_chunks`.
2. Retrieve: embed the query (scenario topic + last employee message) → `ORDER BY embedding <=> $1 LIMIT 5` filtered by `business_id`.
3. Always pass retrieved chunks inside `<company_policy>` tags, and tell the model: **"Only judge against these policies. If the policy does not cover something, say so; never invent a rule."**

### 8.2 Scenario generation (owner side) → Zod schema
```json
{ "scenarios": [ {
  "type": "return_refund",
  "title": "Customer wants refund after 10 days",
  "situation_ur": "Urdu-script description of the situation for the employee",
  "persona": { "name": "Ayesha", "mood": "angry", "goal": "full cash refund", "difficulty": "medium" },
  "expected_behaviour": ["Greet politely", "Check bill date", "Policy: exchange only after 7 days, no cash refund", "Offer exchange or store credit"],
  "policy_quotes": ["exact sentence(s) from company_policy that apply"]
} ] }
```
Saved with `status='pending_approval'`. Owner must approve before employees can see them.

### 8.3 Role-play turn (employee side) → Zod schema
System prompt essentials:
- You are playing **{persona.name}**, a customer in a {industry} shop in Pakistan. Stay in character. Mood: {mood}. Goal: {goal}.
- Speak naturally, short turns (1–3 sentences), realistic Pakistani customer behaviour.
- Language: **{preferred_language}** (`ur` = Urdu script, `roman_ur` = Roman Urdu, `en` = simple English).
- Do **not** coach the employee during the role-play. End the conversation (`done: true`) when the issue is resolved, the employee clearly fails, or after 6 employee turns.
```json
{ "display_text": "…", "speak_text": "… (Devanagari, everyday Hindustani, for TTS)", "done": false }
```

### 8.4 Evaluation (Strategy decides rubric weights) → Zod schema
Rubric (example weights for retail; strategies change weights/criteria):
- Policy correctness 35 · Politeness & tone 20 · Problem solved / customer handled 20 · Clarity 15 · Professional language 10
```json
{
  "overall_score": 72,
  "rubric": [ { "criterion": "Policy correctness", "score": 25, "max": 35, "comment": "…" } ],
  "strengths": ["…"],
  "improvements": ["Short, specific, actionable tip in employee's language"],
  "better_reply_example": "A model reply the employee could have said",
  "policy_violations": [ { "what": "Promised cash refund", "policy_quote": "…" } ],
  "readiness_suggestion": "suggested_ready | needs_more_training"
}
```
`readiness_suggestion` only updates `users.readiness_status` to `suggested_ready` — **never to `ready`**. The owner confirms in the dashboard.

### 8.5 English practice mode
- Same role-play engine, `EnglishConversationScenario` (e.g., foreign customer, phone order, polite complaint handling).
- `EnglishFluencyStrategy` returns: grammar corrections (original → corrected → why, explained in Roman Urdu), vocabulary suggestions, a pronunciation/fluency note when the input was voice, and a CEFR-style level guess (A1–C1) with one next-step tip.

---

## 9. Frontend screens (mobile-first, WhatsApp-like feel)

1. **Login** with two quick buttons: "Login as Owner (sample)" and "Login as Employee (sample)".
2. **Owner → Policies:** type a policy or upload PDF/TXT; list of policies with chunk count.
3. **Owner → Scenarios:** "Generate 5 scenarios" button → cards with status chips. **Approve / Edit / Reject** buttons. Pending ones are clearly marked "Needs your approval".
4. **Owner → Employees/Dashboard:** each employee's sessions, average score, weakest topics, AI suggestion badge ("AI suggests: Ready") with **Confirm Ready / Needs more training** buttons.
5. **Employee → Home:** approved scenarios as cards + "English Practice" card.
6. **Employee → Training chat:** WhatsApp-style bubbles, Urdu script rendered RTL with Nastaliq font, language toggle (Urdu / Roman Urdu), text box + **hold-to-talk mic button**, AI replies auto-play audio in voice mode, "End & get feedback" button.
7. **Employee → Result:** big score, rubric bars, strengths, improvements, "Better reply" example, policy violations with the exact policy quote, "Try again" button.
8. Every page that shows seeded content shows the **"Sample data — made up"** badge.

Use `MediaRecorder` (webm/opus) for recording; upload the blob to `/turn`.

---

## 10. Build phases (do them in order)

**Phase 1 — Skeleton (target 45 min)**
- Monorepo, Vite React TS + Tailwind, Express TS, docker-compose with `pgvector/pgvector:pg16`, migrations, `/api/health`, composition root, event bus, Zod error middleware, logger.

**Phase 2 — Auth + Business + Employees + Seed (45 min)**
- Sessions in Postgres, bcrypt, role middleware.
- Seed (all `is_sample=true`): business **"Noor Fabrics (Sample)", retail_clothing, Lahore**; owner `owner@sample.pk` / `Owner@123`; employees **Bilal (new salesman)** and **Sana (cashier)** with password `Staff@123`.
- Seed 1 policy document (write it in a mix of English and Roman Urdu, ~1 page): greeting, returns (exchange within 7 days with bill, no cash refund on sale items), discounts (max 5% without owner approval), complaints (apologise, never argue, call owner if > Rs 5,000), cash handling (count in front of customer, no udhaar without owner OK), WhatsApp orders (confirm address and COD amount).

**Phase 3 — Policies + RAG (1 h)**
- Typed + upload (S3 locally too, or local folder when `STORAGE=local`), extract, chunk, embed (Bedrock), search. Unit-test retrieval returns the returns-policy chunk for "refund after 10 days".

**Phase 4 — Scenario Factory + generation + approval (1 h)**
- Factory types, generation prompt, Zod validation, approve/reject/edit endpoints and Owner Scenarios page.

**Phase 5 — Training workflow (text) + Evaluation strategies + Observer (1.5 h)**
- Template Method workflow, role-play prompt, turn endpoint, finish → `session.completed` → evaluation → `session.evaluated` → reporting. Employee chat + Result pages.

**Phase 6 — Voice (1.5 h)**
- Transcribe Streaming adapter (ffmpeg → PCM 16 kHz mono → stream), Polly adapter (MP3 to S3, presigned URL), mic button, auto-play. Measure round-trip time; if > 8 s or accuracy poor, switch default to `VOICE_PROVIDER=browser` and keep the AWS path behind the flag.

**Phase 7 — English practice mode (45 min)**
- `EnglishPracticeWorkflow`, `EnglishFluencyStrategy`, page.

**Phase 8 — Owner dashboard + readiness confirmation (45 min)**

**Phase 9 — Deploy to AWS (1.5 h)** — region `us-east-1` unless told otherwise

> **Apply section 1B first.** Default free-first deploy: **EC2 (free tier) runs the backend container** in the same VPC as a **private RDS**; **SSM Parameter Store** holds secrets; CloudFront `/api/*` points to the EC2 origin; **no NAT Gateway, no WAF**. The App Runner steps below are the alternative, only if the account has credits and EC2 is blocked. Replace "App Runner" with "EC2" in the steps below, and "Secrets Manager" with "Parameter Store", when using the default path.

1. ECR repo → build & push backend image (`linux/amd64`).
2. RDS PostgreSQL 16 (`db.t4g.micro`, 20 GB, private), `CREATE EXTENSION vector;`, run migrations + seed.
3. Secrets Manager: `DATABASE_URL`, `SESSION_SECRET`.
4. IAM: App Runner **instance role** allowing `bedrock:InvokeModel`, `bedrock:Converse*`, `transcribe:StartStreamTranscription`, `polly:SynthesizeSpeech`, `s3:GetObject/PutObject` on the uploads bucket, `secretsmanager:GetSecretValue` on our secrets. No access keys in env.
5. App Runner service from ECR image, port 8080, health check `/api/health`, VPC connector to reach RDS, secrets as env vars, CloudWatch logs on.
6. S3 bucket for frontend (private) + S3 bucket for uploads (private, CORS not needed if all access is via backend).
7. CloudFront distribution: default origin S3 (OAC), behaviour `/api/*` → App Runner origin (caching disabled, all methods, forward cookies + all query strings + `Content-Type` header), SPA fallback to `index.html` on 403/404.
8. Build frontend with `VITE_API_BASE=/api`, upload to S3, invalidate CloudFront.
9. (Optional, only if time) AWS WAF web ACL on CloudFront with AWS managed common rule set + rate limit.
10. Print the final CloudFront URL and test the full demo flow on it.

Prefer AWS CLI scripts in `infra/deploy.sh` (idempotent where easy). Do not use CDK unless the CLI path is blocked.

**Phase 10 — Polish + README + demo script (45 min)**
- Loading states, error toasts, empty states, Urdu font, mobile layout check, README with architecture diagram (the ASCII above), run steps, and the demo script below.

---

## 11. Demo script (2 minutes, must work on the deployed URL)

1. **Owner** logs in → Policies shows "Noor Fabrics (Sample)" policy → clicks **Generate scenarios** → 5 scenario cards appear as **"Needs your approval"** → owner approves 2 (shows human-in-the-loop).
2. **Employee Bilal** logs in → picks "Customer wants refund after 10 days" → AI customer (angry) speaks in Urdu → Bilal answers **by voice** in Urdu, wrongly promising a cash refund.
3. **Result:** score ~55/100, policy violation shown with the exact quote ("exchange only, no cash refund after 7 days"), improvements in Roman Urdu, and a "better reply" example. Bilal taps **Try again**, answers correctly → score ~85.
4. **English Practice:** Bilal answers a foreign customer in broken English → grammar corrections explained in Roman Urdu.
5. **Owner dashboard:** "AI suggests: Ready" badge on Bilal → owner taps **Confirm Ready**.

---

## 12. Cut List (if behind schedule, cut in this order)

1. AWS WAF → skip.
2. Custom domain / ACM → skip (CloudFront default HTTPS is fine).
3. PDF upload → keep typed policies only.
4. English practice voice → text only.
5. Transcribe/Polly → switch to `VOICE_PROVIDER=browser` (keep code, mention AWS path in slides).
6. CloudFront → serve frontend from App Runner's Express (`express.static`) on the same domain (also keeps cookies first-party).
7. RDS → keep; it's core. (Absolute last resort: Postgres container on the same App Runner is not possible — instead use RDS public with strict SG.)

**Never cut:** Bedrock role-play, policy-grounded evaluation, owner approval of scenarios, owner confirmation of readiness, sample-data badges, a recorded backup demo video.

---

## 13. Environment variables (`.env.example`)

```
NODE_ENV=development
PORT=8080
DATABASE_URL=postgres://skillpilot:skillpilot@localhost:5432/skillpilot
SESSION_SECRET=change-me
AWS_REGION=us-east-1
BEDROCK_MODEL_ID=            # a Claude model or inference profile ID you have access to
BEDROCK_EMBED_MODEL_ID=amazon.titan-embed-text-v2:0
S3_UPLOADS_BUCKET=
STORAGE=local                # local | s3
VOICE_PROVIDER=aws           # aws | browser
POLLY_URDU_VOICE=Kajal       # a Hindi neural voice; verify with describe-voices
POLLY_EN_VOICE=Joanna
TRANSCRIBE_UR_LANG=hi-IN
TRANSCRIBE_EN_LANG=en-US
AI_PROVIDER=bedrock          # bedrock | mock
```

---

## 14. Definition of done

- [ ] `docker compose up` runs everything locally with seed data.
- [ ] Owner can add a policy, generate scenarios, and **approve** them.
- [ ] Employee can complete a role-play in Urdu by **text and voice**, and gets a policy-grounded score with improvement tips.
- [ ] English practice gives grammar feedback.
- [ ] Owner can **confirm** readiness (AI only suggests).
- [ ] Deployed on AWS: CloudFront URL works end to end; Bedrock, RDS, S3, EC2, CloudFront, Parameter Store, CloudWatch in real use (+ Transcribe/Polly if kept).
- [ ] No hourly-billed extras left running by mistake (NAT Gateway, WAF, extra instances); tear-down commands printed in README.
- [ ] All seed data labelled "Sample data — made up".
- [ ] README has run steps, architecture, AWS services list, and demo script.
