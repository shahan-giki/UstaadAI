# SkillPilot

AI trainer for new staff at a Pakistani shop. The owner writes the shop's own rules. SkillPilot turns them into workplace scenarios, role-plays the customer in Urdu (text or voice), and scores the reply against those rules. The owner approves every scenario before staff see it, and the owner confirms when someone is ready. The AI only suggests.

All seeded records are invented. Screens that show them carry the badge **Sample data — made up**.

Hackathon: AWSome Build (GIKI), track People & Teams. Demo deadline 09:00 PKT, 12 Dec 2026.

## Status

Phases 1–8 are in the repo and run locally with mock AI (no AWS tokens): auth, policies and RAG, scenario approval, Urdu role-play, evaluation, voice with a browser fallback, English practice, and the owner dashboard.

Still open:

- **AWS deploy (phase 9).** AWS CLI v2 is installed on the build laptop, but nobody has signed in yet (`aws login --region us-east-1`), so nothing in the cloud exists. The steps are at the bottom of this file.
- **Demo video.** Record the script below on a phone-sized window.

## Architecture

```
Browser (phone-width web app)
        |
        v
CloudFront (one HTTPS domain — cookies stay first-party)
  /*      -> S3 (Vite build, private, Origin Access Control)
  /api/*  -> EC2 free tier (Node + Express in Docker)
                |
                +-- RDS PostgreSQL 16 + pgvector (private, same VPC)
                +-- Amazon Bedrock (role-play, evaluation, Titan embeddings)
                +-- S3 (policy files, short-lived voice clips)
                +-- Transcribe / Polly, behind VOICE_PROVIDER
                +-- SSM Parameter Store, CloudWatch
```

Locally there is no cloud. `AI_PROVIDER=mock` and `VOICE_PROVIDER=browser`. The database is either in-process PGlite or Postgres from Docker.

## Run locally (no Docker)

Needs Node 20+.

```bash
cp .env.example .env
npm install --prefix backend
npm install --prefix frontend
npm --prefix backend run dev          # http://localhost:8080  (PGlite, migrations, seed)
npm --prefix frontend run dev         # http://localhost:5173  (proxies /api)
```

Open http://localhost:5173.

| Who | Email | Password |
|---|---|---|
| Owner (sample) | owner@sample.pk | Owner@123 |
| Bilal, salesman | bilal@sample.pk | Staff@123 |
| Sana, cashier | sana@sample.pk | Staff@123 |

The login screen also has one-tap buttons for the owner and for Bilal.

`AI_PROVIDER=mock` returns fixed, policy-grounded replies so the UI can be demoed without Bedrock.

### Bedrock on this laptop

Voice stays in the browser. Files stay on disk. The only AWS calls are Bedrock chat and Titan embeddings.

1. `aws sts get-caller-identity` must succeed (run `aws configure` or `aws login` first).
2. In Bedrock, region `us-east-1`, enable one chat model and `amazon.titan-embed-text-v2:0`.
3. `aws bedrock list-inference-profiles --region us-east-1` and put a `us.` profile id in `BEDROCK_MODEL_ID`. Leave `BEDROCK_FAST_MODEL_ID` empty.
4. Set `AI_PROVIDER=bedrock` and `VOICE_PROVIDER=browser`, then restart the API.

The first boot after that switch re-embeds the shop policy with Titan. Mock vectors and Titan vectors are not interchangeable. Later boots skip the re-embed. Generation, each chat turn, and the score are the Bedrock calls. The microphone never leaves the browser.

## Run with Docker

```bash
cp .env.example .env
docker compose up --build
```

Open http://localhost:8080. The image builds the React app and the API serves it from the same port (`FRONTEND_DIST=/app/public`), so the session cookie stays first-party, exactly as behind CloudFront. Postgres with pgvector is on localhost:5432.

The same single-port setup works without Docker:

```bash
npm --prefix frontend run build && npm --prefix backend run build
cd backend && NODE_ENV=production COOKIE_SECURE=false SESSION_SECRET=<long-random> FRONTEND_DIST=../frontend/dist node dist/main.js
```

## Demo script (about 2 minutes)

1. Log in as owner. Policies already shows the made-up Noor Fabrics rules. Generate scenarios. Cards appear as **Needs your approval**. Approve two. That is the human check.
2. Log out. Log in as Bilal. Open **Customer wants refund after 10 days**. The AI customer is angry, in Urdu. Answer in Urdu and wrongly promise a cash refund.
3. End and get feedback. Expect a mid score, the policy quote (exchange within 7 days, no cash refund), tips in Roman Urdu, and a better reply. Try again and answer correctly (exchange or store credit, no cash).
4. English practice: answer a foreign customer in broken English. Grammar notes come back in Roman Urdu.
5. Owner dashboard: if the AI badge says ready, tap **Confirm Ready**. The AI never sets "ready" by itself.

Roman Urdu, help, and video are on the same screens:

- On Bilal's home, **Roman Urdu** shows the situation in English letters. **اردو** switches it to Urdu script. The same switch sits in the chat header.
- **Madad** (top of the owner and employee screens, and in the chat header) answers shop-policy questions and how to practise. It cannot approve a scenario or mark anyone ready.
- **Video** on the practice home opens a camera session. The customer line plays on a video tile. Tap **Record**, say the reply, then **Rok dein**. The words are scored the same way as a typed answer. The clip stays in the browser.

Voice uses the browser mic unless `VOICE_PROVIDER=aws`. Amazon Transcribe has no Urdu, so the AWS path transcribes with Hindi (`hi-IN`) and the model rewrites it. Polly uses a Hindi neural voice (default `Kajal`) with Devanagari `speak_text` and Urdu `display_text`.

## Design

`frontend/DESIGN.md` is the locked palette, type, and checklist. Urdu uses Noto Nastaliq Urdu. UI skills live in `.cursor/skills/ui-ux-pro-max`. Engineering skills (Matt Pocock) live in `.agents/skills/`.

## Tests

```bash
npm --prefix backend test
npm --prefix backend run typecheck
npm --prefix frontend run typecheck
```

## AWS deploy (not done yet)

Do this only after `aws sts get-caller-identity` works in `us-east-1`.

What would be created, and the rough cost if it is left running after the demo:

- EC2 `t3.micro` or `t2.micro` for the API (free tier if the account still has it; otherwise about US$8/month)
- RDS PostgreSQL `db.t4g.micro`, 20 GB, single-AZ, 1-day backups (free tier or credits; otherwise about US$15/month). If RDS is not free, stop and ask before creating it. Fallback: Postgres in Docker on the same EC2
- S3 for the frontend build and for uploads (cents)
- CloudFront (inside the always-free allowance at this size)
- SSM Parameter Store for `DATABASE_URL` and `SESSION_SECRET` (free)
- Bedrock tokens only while someone clicks through the demo (Haiku-class or Nova Lite for turns, a stronger model only for scenarios and scoring, Titan embeddings)
- CloudWatch logs kept 3 days

Not created, on purpose: NAT Gateway, WAF, App Runner, a custom domain, Secrets Manager. Those bill by the hour or add an account charge for no demo benefit.

Before any of that, a person has to:

1. Install the AWS CLI v2 (`winget install Amazon.AWSCLI` on Windows; done on the build laptop).
2. Sign in: `aws login --region us-east-1` (opens a browser), or `aws configure` with an access key.
3. Run `aws sts get-caller-identity` and confirm the account.
4. In Bedrock, us-east-1, enable a small chat model and `amazon.titan-embed-text-v2:0`.
5. Put the model id in `BEDROCK_MODEL_ID`. Check `aws bedrock list-inference-profiles` if the region wants a `us.` profile id.

Region is `us-east-1`. Free path: EC2 in the same VPC as a private RDS, so no NAT Gateway. CloudFront serves the site and proxies `/api/*` to EC2 so the session cookie stays first-party.

### Tear-down (do not run until the demo is over)

```bash
# Stop compute first so the hourly bill stops.
aws ec2 stop-instances --instance-ids <ec2-id> --region us-east-1
aws rds stop-db-instance --db-instance-identifier skillpilot --region us-east-1

# Delete when the demo is finished and you do not need the data.
aws cloudfront delete-distribution --id <distribution-id> --if-match <etag>
aws s3 rb s3://<frontend-bucket> --force
aws s3 rb s3://<uploads-bucket> --force
aws rds delete-db-instance --db-instance-identifier skillpilot --skip-final-snapshot --region us-east-1
aws ec2 terminate-instances --instance-ids <ec2-id> --region us-east-1
```

Replace the ids with the ones from the deploy. Stopping is enough overnight. Deleting is for when the hackathon is over.
