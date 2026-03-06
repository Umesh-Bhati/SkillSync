---
description: How to run and test SkillSync locally before deploying to AWS
---

# Local Development Workflow

## Prerequisites
- Node.js 20+
- Backend `.env` file with `GROQ_API_KEY` set

## Steps

// turbo-all

1. Install backend dependencies:
```bash
cd /Users/umeshbhati/Desktop/dev/SkillSync/backend && npm install
```

2. Start the local backend server:
```bash
cd /Users/umeshbhati/Desktop/dev/SkillSync/backend && npm run dev
```
This starts Express on http://localhost:8080. The server wraps your Lambda handlers as Express routes.

3. Update frontend to point to local backend (`.env`):
Set `VITE_API_URL=http://localhost:8080` in `frontend/.env`

4. Start the frontend dev server (in another terminal):
```bash
cd /Users/umeshbhati/Desktop/dev/SkillSync/frontend && pnpm dev
```

5. Open http://localhost:5173/ats-resume and test the full flow.

## Quick test with curl:
```bash
curl -X POST http://localhost:8080/ats-resume \
  -F "resume=@/path/to/your/resume.pdf" \
  -F "jobDescription=Your job description text here"
```

## When ready to deploy:
1. Change `VITE_API_URL` back to the AWS URL in `frontend/.env`
2. Compile: `cd backend && npx tsc --outDir dist`
3. Build & deploy:
```bash
cd backend && sam build --template infrastructure/template.yaml
GROQ_KEY=$(grep "^GROQ_API_KEY=" .env | cut -d= -f2-) && \
sam deploy --stack-name skillsync-ai-agent --region ap-south-1 \
  --capabilities CAPABILITY_IAM --no-confirm-changeset \
  --no-fail-on-empty-changeset --resolve-s3 \
  --parameter-overrides "GroqApiKey=$GROQ_KEY"
```
