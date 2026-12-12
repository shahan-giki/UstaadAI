<div align="center">

<img src="docs/readme/banner.svg" width="100%" alt="UstaadAI: your shop's AI trainer, in Urdu" />

<br />

![TypeScript](https://img.shields.io/badge/TypeScript-strict-0369A1?style=flat-square&logo=typescript&logoColor=white&labelColor=0F172A)
![React](https://img.shields.io/badge/React-19-0369A1?style=flat-square&logo=react&logoColor=white&labelColor=0F172A)
![Node](https://img.shields.io/badge/Node-20%2B-0369A1?style=flat-square&logo=node.js&logoColor=white&labelColor=0F172A)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-pgvector-0369A1?style=flat-square&logo=postgresql&logoColor=white&labelColor=0F172A)
![Amazon Bedrock](https://img.shields.io/badge/Amazon%20Bedrock-ready-0369A1?style=flat-square&logo=amazonaws&logoColor=white&labelColor=0F172A)
![Languages](https://img.shields.io/badge/UI-English%20%C2%B7%20Roman%20Urdu%20%C2%B7%20%D8%A7%D8%B1%D8%AF%D9%88-0369A1?style=flat-square&labelColor=0F172A)

**[Problem](#the-problem) · [Solution](#the-solution) · [Demo](#the-demo) · [Trust](#why-you-can-trust-it) · [AWS](#built-for-aws) · [Quick start](#quick-start) · [Logins](#demo-logins) · [FAQ](#faq)**

</div>

> [!NOTE]
> All shop data in this repo is **made up** for the demo. Screens that show it carry the badge **"Sample data — made up"**.

<br />

## The problem

<img src="docs/readme/problem.svg" width="100%" alt="New staff learn on real customers. SMEs are 99% of Pakistan's businesses and 78% of its jobs." />

A new salesman at a clothing shop in Lahore learns by making mistakes **in front of real customers**: promising a cash refund the shop doesn't give, or a 15% discount when the limit is 5%. The owner has no time to train every new person.

<sub>Stat source: [The Express Tribune, Oct 2026](https://tribune.com.pk/story/2637261/smes-make-up-99-of-businesses-78-of-jobs).</sub>

<br />

## The solution

<img src="docs/readme/solution.svg" width="100%" alt="1. Owner writes shop rules in their own words. 2. AI drafts practice scenarios, owner approves them. 3. Staff role-play an Urdu AI customer and get a score." />

| | Without UstaadAI | With UstaadAI |
|---|---|---|
| **Rules** | Live in the owner's head | Written once, in the owner's own words |
| **Practice** | On real customers | On an AI customer first, by text, voice or video |
| **Feedback** | "Did they do well?" is a guess | Every score quotes the exact rule it used |
| **Language** | English, or no training at all | Urdu, Roman Urdu and English |

> [!IMPORTANT]
> **The human stays in charge.** The AI only *suggests* scenarios and *suggests* who is ready. The owner approves every scenario before staff see it, and only the owner can mark someone as ready.

<br />

## The demo

<img src="docs/readme/demo.svg" width="100%" alt="1. Angry customer wants a refund after 10 days. 2. Wrong reply: about 55, exact rule quoted. 3. Try again: score jumps to 85+. 4. Owner taps Confirm Ready." />

**Try it yourself** (about 2 minutes, after the [quick start](#quick-start)):

- [ ] **1. Owner writes the rules.** Log in as the owner → **Policies & Rulebook**. The sample Noor Fabrics rules are already there (refunds, discounts, WhatsApp orders...).
- [ ] **2. AI drafts scenarios.** Go to **Scenarios** → generate. New cards appear as **Needs your approval**. Approve two. *This is the human check.*
- [ ] **3. Staff practise.** Log out → Staff PIN → log in as Bilal. Open **Customer wants refund after 10 days**. The AI customer is upset, in Urdu.
- [ ] **4. Make a mistake on purpose.** Reply *"refund de deta hoon"* (promise a cash refund). Press **End & get feedback**.
- [ ] **5. See the feedback.** A mid score (around 55), the exact rule you broke (*"We do NOT give cash refunds."*), tips in Roman Urdu, and a better reply.
- [ ] **6. Try again properly.** Offer an exchange within 7 days. The score jumps to 85+.
- [ ] **7. English practice.** Answer a foreign customer in broken English. Grammar notes come back in Roman Urdu.
- [ ] **8. Owner decides.** Log back in as the owner → **Dashboard**. If the AI suggests Bilal is ready, the owner taps **Confirm Ready**.

<br />

## Why you can trust it

<img src="docs/readme/trust.svg" width="100%" alt="Every score quotes a real rule. Grounded in the shop's own policy. Owner approves every scenario. Only the owner can mark staff Ready." />

<details>
<summary><b>What happens inside one practice turn?</b></summary>
<br />

```mermaid
sequenceDiagram
    participant S as Staff
    participant App as UstaadAI
    participant DB as Shop rules (pgvector)
    participant AI as AI model
    S->>App: "Refund de deta hoon"
    App->>AI: Play the customer (in Urdu)
    AI-->>S: Customer replies
    S->>App: End & get feedback
    App->>DB: Find the rules that match this conversation
    DB-->>App: "We do NOT give cash refunds."
    App->>AI: Score the replies against those rules only
    AI-->>App: Score + quote + better reply
    App-->>S: 55/100, the rule it broke, and how to fix it
```

The AI is only allowed to judge against rules that were actually found in the shop's policy. If a rule isn't written down, the AI won't decide on it.

</details>

<details>
<summary><b>How AI answers are kept safe</b></summary>
<br />

- Every AI reply must match a **Zod schema**. If it doesn't, the app asks the model once to fix its JSON, then fails safely.
- Scores must quote **real rule text** found by vector search (RAG) in the shop's own policy.
- The AI can set `suggested_ready` only. `ready` is set by the owner alone.
- All prompts live in `backend/src/modules/ai/prompts/`.

</details>

<br />

## Built for AWS

<img src="docs/readme/aws.svg" width="100%" alt="Phone browser to API (Node and Express) to Amazon Bedrock and PostgreSQL with pgvector. Voice through Amazon Transcribe and Polly. Files in Amazon S3." />

| AWS service | What UstaadAI uses it for | Code |
|---|---|---|
| **Amazon Bedrock** | AI customer role-play, scoring, scenario drafts (Converse API) and rule embeddings (Titan Text Embeddings V2) | [`bedrock.provider.ts`](backend/src/modules/ai/bedrock.provider.ts) |
| **Amazon Transcribe** | Speech to text. No Urdu model, so Urdu speech is transcribed as `hi-IN` and the AI rewrites it in Urdu | [`speech.adapters.ts`](backend/src/modules/voice/speech.adapters.ts) |
| **Amazon Polly** | Text to speech with the Hindi neural voice *Kajal*, which sounds like spoken Urdu | [`speech.adapters.ts`](backend/src/modules/voice/speech.adapters.ts) |
| **Amazon S3** | Uploaded policy files and short-lived voice clips | [`storage.ts`](backend/src/shared/storage.ts) |
| **Amazon RDS** *(planned)* | PostgreSQL 16 + pgvector for shops, rules and scores | [`docker-compose.yml`](docker-compose.yml) |

> [!WARNING]
> **Status at submission:** the hackathon's event-managed AWS account blocks Bedrock, EC2, Lightsail, Polly and Transcribe through an organization policy. So the live demo runs on the built-in **mock AI** and **browser voice**. Every AWS adapter is in the code: set `AI_PROVIDER=bedrock` and `VOICE_PROVIDER=aws` on an account that allows them.

<details>
<summary><b>Full architecture</b></summary>
<br />

```mermaid
flowchart LR
    U["Phone browser<br/>React 19 · Vite · Tailwind"] -->|"/api, same origin"| API["API<br/>Node + Express 5 · TypeScript"]
    API --> DB[("PostgreSQL 16<br/>+ pgvector")]
    API --> LLM{"AI provider"}
    LLM -->|bedrock| BR["Amazon Bedrock<br/>Claude · Titan embeddings"]
    LLM -->|mock| MK["Mock AI<br/>offline, free"]
    API --> VOICE{"Voice"}
    VOICE -->|aws| TP["Amazon Transcribe<br/>+ Amazon Polly"]
    VOICE -->|browser| WS["Web Speech API<br/>free"]
    API --> S3["Amazon S3<br/>or local disk"]

    classDef navy fill:#0F172A,stroke:#0F172A,color:#FFFFFF
    classDef blue fill:#0369A1,stroke:#0369A1,color:#FFFFFF
    classDef light fill:#F8FAFC,stroke:#CBD5E1,color:#0F172A
    class U,API navy
    class BR,TP,S3 blue
    class DB,LLM,VOICE,MK,WS light
```

Inside the API, a small event bus links the steps: `session.completed` → evaluation → `session.evaluated` → reporting.

</details>

<details>
<summary><b>Design patterns used</b></summary>
<br />

| Pattern | Where | Why |
|---|---|---|
| **Adapter** | `BedrockProvider`, `MockProvider`, `TranscribeAdapter`, `PollyAdapter` | Swap AI and voice back ends without touching business logic |
| **Factory Method** | `scenario.factory.ts` | One builder per scenario type |
| **Strategy** | Evaluation strategies (retail, restaurant, pharmacy, English) | Each kind of shop is scored on what matters for it |
| **Template Method** | `training.workflow.ts` | Urdu role-play and English practice share one flow |
| **Repository** | `*.repository.ts` | SQL stays in one place per module |
| **Observer** | `session.completed` → evaluation → `session.evaluated` → reporting | Scoring and reporting run without coupling |
| **Dependency Injection** | `container.ts` | One composition root wires everything |

</details>

<br />

---

## Quick start

**You need:** [Node.js 20+](https://nodejs.org) and Git. No database, no AWS account and no Docker: the app uses a built-in database and a mock AI by default.

```bash
git clone https://github.com/shahan-giki/UstaadAI.git
cd UstaadAI
cp .env.example backend/.env

npm install --prefix backend
npm install --prefix frontend
```

Then pick one way to run it:

<details open>
<summary><b>Option A: development mode</b> (hot reload, two terminals)</summary>
<br />

```bash
npm --prefix backend run dev     # API on http://localhost:8080
npm --prefix frontend run dev    # Website on http://localhost:5173
```

Open **http://localhost:5173**.

</details>

<details>
<summary><b>Option B: production mode</b> (one port, closest to the real deployment)</summary>
<br />

```bash
npm --prefix frontend run build
npm --prefix backend run build
cd backend
NODE_ENV=production COOKIE_SECURE=false SESSION_SECRET=change-me-to-something-long FRONTEND_DIST=../frontend/dist node dist/main.js
```

Open **http://localhost:8080**.

</details>

<details>
<summary><b>Option C: Docker</b> (real PostgreSQL + pgvector)</summary>
<br />

```bash
cp .env.example .env
docker compose up --build
```

Open **http://localhost:8080**. The API serves the website from the same port, so login cookies work exactly as they would in the cloud.

</details>

On the first start, the app creates its tables and fills in the sample shop **Noor Fabrics (Sample)** automatically.

## Demo logins

| Role | How to log in | Details |
|---|---|---|
| **Owner** | Business owner tab | `owner@sample.pk` / `Owner@123` |
| **Bilal**, new salesman | Staff PIN tab | Shop code + PIN `2468` |
| **Sana**, cashier | Staff PIN tab | Shop code + PIN `1357` |

> [!TIP]
> The **shop code** is created when the sample shop is first set up. Log in as the owner and open **Settings** to see it.

## Features

<details>
<summary><b>For shop owners</b></summary>
<br />

- **Write rules in your own words**: type them or upload a PDF, in English or Roman Urdu.
- **AI-drafted scenarios**: 6 types (refunds, discounts, complaints, WhatsApp orders and more), each tied to a quoted rule.
- **Approve before staff see anything**: nothing reaches staff without your OK.
- **Staff directory with private PINs**: staff log in on the shop computer with a shop code and a 4-digit PIN.
- **Dashboard**: see who is improving, the weakest topics, and confirm who is ready.
- **Preview as staff**: see exactly what your staff will see.

</details>

<details>
<summary><b>For staff</b></summary>
<br />

- **Practise by text, voice or video** with an AI customer who speaks like real customers.
- **Feedback in Roman Urdu**: what went well, what to fix, and an example of a better reply.
- **Rulebook**: read the shop rules any time.
- **English practice**: talk to a foreign customer; mistakes are explained in Roman Urdu.
- **Madad helper**: ask questions about shop rules or how to practise. It cannot approve anything or mark anyone ready.

</details>

<details>
<summary><b>Language and accessibility</b></summary>
<br />

- Switch between **English**, **Roman Urdu** and **اردو** (Nastaliq font, right-to-left).
- Light and night mode.
- Works on phones; 44px touch targets; respects "reduce motion" settings.

</details>

## Project structure

<details>
<summary><b>Show folders</b></summary>
<br />

```
UstaadAI/
├── backend/                 Node + Express API (TypeScript)
│   ├── migrations/          SQL migrations (run automatically on start)
│   ├── src/
│   │   ├── modules/         auth · business · policy · scenario · training
│   │   │                    evaluation · reporting · employee · ai · voice
│   │   ├── shared/          db, logger, errors, event bus, storage
│   │   ├── seed/            made-up sample shop
│   │   └── container.ts     wires every module together
│   └── test/                vitest tests
├── frontend/                React 19 web app
│   └── src/
│       ├── pages/           owner/ · employee/ · Marketing · Login · Register
│       ├── components/      Shell, MicButton, VideoStage, HelpChat...
│       └── i18n/            English · Roman Urdu · Urdu text
├── docs/readme/             the images in this README
├── infra/lightsail/         single-server Docker deploy scripts
├── docker-compose.yml       local Postgres + app
└── UstaadAI_Build_Instructions.md   the original build spec
```

</details>

## Configuration

Copy `.env.example` to `backend/.env`. The defaults run fully offline.

| Variable | Default | What it does |
|---|---|---|
| `AI_PROVIDER` | `mock` | `mock` = free offline AI · `bedrock` = Amazon Bedrock |
| `VOICE_PROVIDER` | `browser` | `browser` = Web Speech · `aws` = Transcribe + Polly |
| `DATABASE_URL` | `pglite://./.data/pglite` | Built-in database, or a `postgres://` URL |
| `STORAGE` | `local` | `local` disk or `s3` |
| `SEED_ON_START` | `true` | Fill in the made-up sample shop on first start |
| `BEDROCK_MODEL_ID` | n/a | A `us.` inference profile id when using Bedrock |

<details>
<summary><b>Switching to real AI (Amazon Bedrock)</b></summary>
<br />

1. Sign in: `aws login --region us-east-1`, then check with `aws sts get-caller-identity`.
2. In Bedrock (`us-east-1`), enable a chat model and `amazon.titan-embed-text-v2:0`.
3. Find a model id: `aws bedrock list-inference-profiles --region us-east-1`.
4. In `backend/.env` set `AI_PROVIDER=bedrock` and `BEDROCK_MODEL_ID=<us. profile id>`.
5. Restart the API. The first start re-embeds the shop rules with Titan (mock and Titan vectors don't mix).

</details>

## Tests

```bash
npm --prefix backend test            # API tests (vitest)
npm --prefix backend run typecheck
npm --prefix frontend run typecheck
```

> [!TIP]
> On a slow machine, run the backend tests one file at a time: `npx vitest run --no-file-parallelism` (inside `backend/`).

## Deploying to AWS

<details>
<summary><b>Plan, cost and steps</b></summary>
<br />

**Target:** `us-east-1`, free tier first.

| Piece | Service | Rough cost if left running |
|---|---|---|
| API + website | EC2 `t3.micro` or Lightsail (Docker) | free tier, or about US$7–8/month |
| Database | RDS PostgreSQL `db.t4g.micro`, or Postgres in Docker on the same server | free tier, or about US$15/month |
| Files | S3 | cents |
| HTTPS + CDN | CloudFront | inside the free allowance |
| AI | Bedrock (Claude + Titan embeddings) | pay per use, demo only |

Not used on purpose: NAT Gateway, WAF, App Runner, Secrets Manager. They bill by the hour for no demo benefit.

**Single-server deploy** (Lightsail or EC2 with Ubuntu): `infra/lightsail/user-data.sh` installs Docker, clones the repo and starts `infra/lightsail/docker-compose.prod.yml` on port 80 with random secrets.

**Tear down** when the hackathon is over: `infra/lightsail/teardown.sh`.

> [!WARNING]
> Some event-managed AWS accounts block EC2, Lightsail and Bedrock through an organization policy. Run `aws sts get-caller-identity` and test one small call before planning a deploy.

</details>

## FAQ

<details>
<summary><b>Does it work without the internet or an AWS account?</b></summary>
<br />

Yes. With `AI_PROVIDER=mock` the app uses a built-in mock AI that gives rule-based, policy-grounded answers. Everything in the demo works offline except Google Fonts.

</details>

<details>
<summary><b>Why does Urdu voice use Hindi?</b></summary>
<br />

Amazon Transcribe has no Urdu. Spoken Urdu and Hindi sound almost the same, so the AWS voice path transcribes as `hi-IN`, then the AI rewrites the text into Urdu. Polly speaks with the Hindi neural voice *Kajal*.

</details>

<details>
<summary><b>Can the AI mark someone as ready?</b></summary>
<br />

No. The AI can only *suggest*. The owner must press **Confirm Ready**.

</details>

<details>
<summary><b>Where is the original build spec?</b></summary>
<br />

[`UstaadAI_Build_Instructions.md`](UstaadAI_Build_Instructions.md). Design rules are in [`frontend/DESIGN.md`](frontend/DESIGN.md).

</details>

<br />

<img src="docs/readme/closing.svg" width="100%" alt="Train before the first customer. Urdu-first, low-cost, owner in charge." />

<div align="center">
<sub>Made for the AWSome Build hackathon at GIKI · Karobar, Redefined · People &amp; Teams track</sub>
</div>
