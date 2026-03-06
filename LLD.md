# SkillSync — Low Level Design (LLD)

> **Version**: 1.0
> **Date**: March 2026
> **Stack**: React 19 + Vite · Node.js 20 · AWS Lambda + SAM · DynamoDB · S3 · Step Functions · Groq / Anthropic

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Project Directory Structure](#2-project-directory-structure)
3. [Frontend Architecture](#3-frontend-architecture)
4. [Backend Architecture](#4-backend-architecture)
5. [Database Schema](#5-database-schema)
6. [API Contract](#6-api-contract)
7. [Agent Design](#7-agent-design)
8. [Infrastructure](#8-infrastructure)
9. [Data Flow Diagrams](#9-data-flow-diagrams)
10. [Third-Party Integrations](#10-third-party-integrations)
11. [Design Patterns](#11-design-patterns)
12. [Freemium Model](#12-freemium-model)
13. [Known Gaps & TODOs](#13-known-gaps--todos)

---

## 1. System Overview

SkillSync is an AI-powered job application platform. A user uploads their resume, pastes a job description, and the system:

1. **Parses** the resume into structured data
2. **Generates** an ATS-optimized resume tailored to the JD
3. **Applies** a visual template (Modern / Classic / Creative / Executive)
4. **Searches** matching jobs across multiple job boards
5. **Tailors** a resume + cover letter per job
6. **Auto-applies** to jobs via form automation
7. **Conducts** mock interviews with AI-generated questions and answer evaluation

```
┌─────────────────────────────────────────────────────────────────┐
│                         Browser (React)                         │
│   Landing → ATS Resume Builder → Dashboard → Jobs → Interviews  │
└──────────────────────────┬──────────────────────────────────────┘
                           │ HTTPS (REST)
                           ▼
┌──────────────────────────────────────────────────────────────────┐
│                    AWS API Gateway (REST)                         │
└───┬──────────┬──────────┬──────────┬──────────┬─────────────────┘
    │          │          │          │          │
    ▼          ▼          ▼          ▼          ▼
 Lambda     Lambda     Lambda     Lambda     Lambda
 /ats-     /resume/   /jobs/*   /interview  /workflow
 resume    upload                  /*        /start
    │          │          │          │          │
    └──────────┴──────────┴──────────┴──────────┘
                           │
              ┌────────────┼────────────┐
              ▼            ▼            ▼
          DynamoDB        S3          Groq /
          (5 tables)  (resumes)    Anthropic
                                    (LLM)
```

---

## 2. Project Directory Structure

```
SkillSync/
├── frontend/
│   ├── src/
│   │   ├── main.tsx                        # React entry point
│   │   ├── App.tsx                         # Router + route definitions
│   │   ├── api/
│   │   │   └── skillsync.ts                # Centralized API client (all fetch calls)
│   │   ├── pages/
│   │   │   ├── TrendingAILandingPage.tsx   # Public landing page
│   │   │   ├── AtsResumePage.tsx           # Core: upload → generate → edit → download PDF
│   │   │   ├── LoginPage.tsx
│   │   │   ├── RegisterPage.tsx
│   │   │   ├── DashboardPage.tsx
│   │   │   ├── JobSearchPage.tsx
│   │   │   ├── JobDetailPage.tsx
│   │   │   ├── ApplicationsPage.tsx
│   │   │   ├── InterviewsPage.tsx
│   │   │   ├── InterviewSessionPage.tsx
│   │   │   └── ProfilePage.tsx
│   │   └── components/
│   │       ├── DashboardLayout.tsx         # Sidebar layout wrapper
│   │       ├── Header.tsx
│   │       ├── Footer.tsx
│   │       ├── FileUploadInput.tsx
│   │       ├── AnimatedCircularBar.tsx
│   │       ├── RoadmapRecommendation.tsx
│   │       ├── PlanBanner.tsx
│   │       ├── landing-page/
│   │       │   ├── FeedbackBoard.tsx
│   │       │   ├── FeedbackForm.tsx
│   │       │   ├── PaymentModel.tsx
│   │       │   └── PricingCard.tsx
│   │       └── resumeTemplates/
│   │           ├── ModernTemplate.tsx      # Tech / Engineering
│   │           ├── ClassicTemplate.tsx     # Finance / Law / Consulting
│   │           ├── CreativeTemplate.tsx    # Design / Marketing / UX
│   │           ├── ExecutiveTemplate.tsx   # Leadership / Senior roles
│   │           └── index.ts               # Barrel export
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── tsconfig.json
│
├── backend/
│   ├── src/
│   │   ├── localServer.ts                 # Express dev server (wraps Lambda handlers)
│   │   ├── agents/
│   │   │   ├── baseAgent.ts               # Core agentic loop (tool_use pattern)
│   │   │   ├── resumeAgent.ts             # Parses resume → extracts structured profile
│   │   │   ├── jobCrawlerAgent.ts         # Searches job boards + ranks by skill match
│   │   │   ├── resumeTailorAgent.ts       # Rewrites resume for a specific job
│   │   │   ├── applicationAgent.ts        # Auto-fills + submits job applications
│   │   │   └── mockInterviewAgent.ts      # Generates questions + evaluates answers
│   │   ├── lambdas/
│   │   │   ├── atsResumeHandler.ts        # POST /ats-resume
│   │   │   ├── resumeHandler.ts           # POST /resume/upload, GET /resume/profile
│   │   │   ├── jobsHandler.ts             # All /jobs/* endpoints
│   │   │   ├── interviewHandler.ts        # All /interview/* endpoints
│   │   │   ├── workflowHandler.ts         # POST /workflow/start, GET /workflow/status
│   │   │   └── billingHandler.ts          # GET /billing/plan
│   │   ├── services/
│   │   │   ├── llmProviderService.ts      # Groq (free) vs Anthropic (pro) abstraction
│   │   │   ├── dynamoService.ts           # All DynamoDB CRUD operations
│   │   │   ├── s3Service.ts               # S3 upload/download/presigned URLs
│   │   │   ├── sesService.ts              # Email via AWS SES
│   │   │   ├── resumeParserService.ts     # PDF → text (pdf-parse), DOCX → text (mammoth)
│   │   │   ├── jobSearchService.ts        # Serper + Adzuna API wrappers
│   │   │   ├── jobMatchService.ts         # Skill overlap scoring
│   │   │   ├── jobSkillExtractor.ts       # Extract skill requirements from JD
│   │   │   ├── planService.ts             # Free/Pro tier limits + usage tracking
│   │   │   ├── documentService.ts         # Generate PDF resumes
│   │   │   └── embeddings.ts              # Vector embeddings (semantic similarity)
│   │   └── middlewares/
│   │       ├── planGuard.ts               # Enforce usage limits before handler runs
│   │       ├── multerMiddleware.ts         # File upload (max 10 MB)
│   │       └── tokenRateLimit.ts          # Token-based rate limiting
│   ├── infrastructure/
│   │   ├── template.yaml                  # SAM: Lambda, API GW, DynamoDB, S3, IAM
│   │   └── step-functions/
│   │       └── jobApplicationWorkflow.asl.json  # Step Functions state machine
│   ├── layers/
│   │   └── dependencies/nodejs/package.json    # Shared Lambda layer (node_modules)
│   └── package.json
│
└── LLD.md                                 # This document
```

---

## 3. Frontend Architecture

### 3.1 Tech Stack

| Concern | Choice | Version |
|---------|--------|---------|
| Framework | React | 19.x |
| Build | Vite | 6.x |
| Language | TypeScript | 5.7 |
| Styling | Tailwind CSS | 3.x |
| Routing | React Router | v7 |
| HTTP | Fetch API (custom wrapper) | — |
| PDF Export | html2pdf.js | 0.14.x |
| Deployment | Vercel | — |

---

### 3.2 Routing (App.tsx)

```
/                               → TrendingAILandingPage     (public)
/ats-resume                     → AtsResumePage             (public — core feature)
/login                          → LoginPage
/register                       → RegisterPage
/dashboard                      → DashboardLayout (sidebar wrapper)
  /dashboard                    → DashboardPage
  /dashboard/jobs               → JobSearchPage
  /dashboard/jobs/:jobId        → JobDetailPage
  /dashboard/applications       → ApplicationsPage
  /dashboard/interviews         → InterviewsPage
  /dashboard/interviews/:id     → InterviewSessionPage
  /dashboard/profile            → ProfilePage
```

---

### 3.3 API Client (src/api/skillsync.ts)

Single file wraps every API call. Pattern:

```typescript
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080';

// Auth: userId stored in localStorage, sent as header
headers: { 'x-user-id': localStorage.getItem('skillsync_user_id') }
```

All endpoints are typed functions returning typed interfaces. No global state manager — components call API directly and manage local state via `useState`.

---

### 3.4 Key TypeScript Interfaces (Frontend)

```typescript
// ─── Resume ─────────────────────────────────────────────────────────────────
type TemplateId = 'modern' | 'classic' | 'creative' | 'executive';

interface EditableResume {
  name: string;
  email: string;
  phone: string;
  summary: string;
  skills: string[];
  experience: Array<{
    company: string;
    role: string;
    duration: string;
    highlights: string[];
  }>;
  education: Array<{
    institution: string;
    degree: string;
    year: string;
  }>;
  certifications: string[];
  atsScore: number;
  keywordsMatched: string[];
  changes: string[];
}

interface AtsResumeResult extends EditableResume {
  suggestedTemplate?: TemplateId;
}

// ─── Jobs ────────────────────────────────────────────────────────────────────
interface Job {
  jobId: string;
  title: string;
  company: string;
  location: string;
  remote: boolean;
  description: string;
  requirements: string[];
  salary?: string;
  applicationUrl: string;
  source: string;
  postedAt: string;
  matchScore?: number;
  applicationStatus?: 'discovered' | 'tailored' | 'applied' | 'rejected';
}

// ─── Interviews ──────────────────────────────────────────────────────────────
interface InterviewQuestion {
  questionId: string;
  type: 'behavioral' | 'technical' | 'system_design' | 'coding' | 'situational';
  difficulty: 'easy' | 'medium' | 'hard';
  question: string;
  timeLimit?: number;
  userAnswer?: string;
  evaluation?: {
    score: number;             // 0–10
    feedback: string;
    strengths: string[];
    improvements: string[];
    modelAnswer: string;
  };
}

interface InterviewSession {
  sessionId: string;
  jobTitle: string;
  company: string;
  interviewType: 'technical' | 'behavioral' | 'mixed' | 'system_design';
  questions: InterviewQuestion[];
  preparationTips: string[];
  companyOverview: string;
  companySpecificInsights: string[];
  overallScore?: number;
  readyForInterview?: boolean;
}
```

---

### 3.5 AtsResumePage — Component State Machine

The most complex page in the app. Two views: **Input** and **Editor + Preview**.

```
State:
  resumeFile: File | null
  jobDescription: string
  loading: boolean
  resume: EditableResume | null       ← null = show Input view
  error: string
  copiedNotice: boolean
  selectedTemplate: TemplateId        ← 'classic' default
  aiPickedTemplate: TemplateId | null ← set after AI responds
  previewRef: RefObject<HTMLDivElement>

Flow:
  [Input View]
    User uploads PDF/DOCX + pastes JD
    → handleGenerate()
      → POST /ats-resume (multipart)
      → setAiPickedTemplate(res.resume.suggestedTemplate)
      → setSelectedTemplate(suggested)
      → setResume(res.resume)

  [Editor + Preview View]
    Left: Edit all fields inline
    Right:
      - Template Picker (4 cards, AI Pick badge on suggested)
      - Live Preview (renders chosen template component)
      - Copy (plain text) / Download PDF (html2pdf.js)
```

---

### 3.6 Resume Templates

Each template is a pure React component accepting `EditableResume` props. No side effects.

| Template | Style | Key Visual |
|----------|-------|-----------|
| `ModernTemplate` | Sans-serif, indigo accent | Left accent bar, skill chips, triangle bullets |
| `ClassicTemplate` | Serif (Georgia), formal | Centered header, double border, horizontal rules |
| `CreativeTemplate` | Sans-serif, violet | 2-column, colored left sidebar with skills/education |
| `ExecutiveTemplate` | Serif (Georgia), commanding | All-caps bold name, black skill chips, em-dash bullets |

**PDF Export**:
```typescript
// Dynamic import to avoid bundling html2pdf in initial load
const html2pdf = (await import('html2pdf.js')).default;
html2pdf()
  .set({ margin: 0, filename, html2canvas: { scale: 2 }, jsPDF: { format: 'a4' } })
  .from(previewRef.current)
  .save();
```

---

## 4. Backend Architecture

### 4.1 Tech Stack

| Concern | Choice |
|---------|--------|
| Runtime | Node.js 20.x (AWS Lambda) |
| Framework | Express (local dev only) |
| Language | TypeScript 5.x |
| IaC | AWS SAM (CloudFormation) |
| LLM (free) | Groq — llama-3.3-70b-versatile |
| LLM (pro) | Anthropic — claude-sonnet-4-6 |
| File parse | pdf-parse (PDF), mammoth (DOCX) |
| File storage | AWS S3 |
| Database | AWS DynamoDB (5 tables) |
| Email | AWS SES |
| Orchestration | AWS Step Functions |

---

### 4.2 Local Dev Pattern (localServer.ts)

Lambda functions are not Express route handlers — they expect `APIGatewayProxyEvent`. The local server adapts them:

```typescript
// Adapter: Express req → Lambda event → Express res
function wrapHandler(lambdaFn) {
  return async (req, res) => {
    const event = buildLambdaEvent(req);        // converts req to APIGatewayProxyEvent
    const result = await lambdaFn(event, {});   // call actual Lambda function
    res.status(result.statusCode).json(JSON.parse(result.body));
  };
}

// Multipart files need special handling
function wrapMultipartHandler(lambdaFn) {
  return async (req, res) => {
    const event = buildMultipartLambdaEvent(req);  // encodes file as base64
    const result = await lambdaFn(event, {});
    res.status(result.statusCode).json(JSON.parse(result.body));
  };
}
```

---

### 4.3 Lambda Handlers

#### `atsResumeHandler.ts` — POST /ats-resume

The standalone core feature. No plan guard (public access). No agent loop — single LLM call for simplicity + speed.

```
Request: multipart/form-data
  - resume: File (PDF | DOCX)
  - jobDescription: string

Processing:
  1. parseMultipartForm(body, contentType) → { fileBuffer, fileType, jobDescription }
  2. parseResume(fileBuffer, fileType) → resumeText (plain text)
  3. groq.chat.completions.create(SYSTEM_PROMPT + resumeText + jobDescription)
  4. Extract JSON from LLM output (regex match for {...})
  5. Return structured AtsResumeResult

SYSTEM_PROMPT includes:
  - Mirror keywords, quantify achievements
  - Template selection rules based on JD keywords
  - Strict JSON output format with suggestedTemplate field

LLM: Groq llama-3.3-70b-versatile (hardcoded, public endpoint)
```

**Template Selection Logic** (in SYSTEM_PROMPT):
```
"modern"    → tech, engineering, software, developer, React, Python, AWS, ML/AI
"executive" → VP, Director, Head of, C-level, Strategy, General Manager
"creative"  → design, UX, UI, brand, marketing, creative, content, art
"classic"   → finance, law, consulting, accounting, banking (also default)
```

---

#### `resumeHandler.ts` — POST /resume/upload · GET /resume/profile

```
POST /resume/upload:
  1. Receive resume file (multipart)
  2. Upload to S3: resumes/{userId}/original.{ext}
  3. Run resumeAgent (LLM extracts structured profile)
  4. Save profile to DynamoDB Users table
  5. Return extracted profile

GET /resume/profile:
  1. Read x-user-id header
  2. Fetch from DynamoDB Users table
  3. Return full user profile
```

---

#### `jobsHandler.ts` — /jobs/*

```
POST /jobs/search
  → planGuard('jobSearches')
  → Run jobCrawlerAgent
  → Save to DynamoDB Jobs table

GET /jobs
  → Query DynamoDB Jobs table by userId GSI

POST /jobs/:jobId/tailor-resume
  → planGuard('resumeTailoring')
  → Fetch job + user profile
  → Run resumeTailorAgent
  → Save to DynamoDB TailoredResumes table + S3

POST /jobs/:jobId/apply
  → planGuard('autoApplications')
  → Require tailored resume exists
  → Run applicationAgent
  → Save to DynamoDB Applications table

GET /applications
  → Query DynamoDB Applications table by userId GSI
```

---

#### `interviewHandler.ts` — /interview/*

```
POST /interview/prepare
  → planGuard('mockInterviews')
  → Fetch job + profile
  → Run mockInterviewAgent (generate questions)
  → Save to DynamoDB InterviewSessions table

POST /interview/:sessionId/answer
  → Run mockInterviewAgent (evaluate answer)
  → Update question evaluation in DynamoDB

GET /interview/:sessionId
  → Fetch from DynamoDB InterviewSessions

GET /interview/:sessionId/summary
  → Fetch session → calculate overall score
  → Return readiness assessment

GET /interviews
  → Query DynamoDB InterviewSessions by userId GSI
```

---

#### `workflowHandler.ts`

```
POST /workflow/start
  → Start Step Functions execution
  → Input: { userId, resumeS3Key, skills, preferences, maxJobsToApply }
  → Return: { executionArn }

GET /workflow/status
  → Describe Step Functions execution by ARN
  → Return: { status, currentState, output }
```

---

### 4.4 Plan Guard Middleware

Wraps any Lambda handler and enforces freemium limits:

```typescript
export function withPlanGuard(feature: FeatureKey, handler: LambdaHandler): LambdaHandler {
  return async (event, context) => {
    const userId = event.headers['x-user-id'];
    const user = await getUser(userId);

    const limit = PLAN_LIMITS[user.plan][feature];      // e.g., free.jobSearches = 10
    const used  = user.usageThisMonth[feature] || 0;

    if (used >= limit) {
      return respond(402, {
        error: `${feature} limit reached for your plan`,
        upgrade: true,
        limit, used,
      });
    }

    // Increment usage counter
    await incrementUsage(userId, feature);

    // Inject plan into event for agent to choose LLM provider
    event.llmPlan = user.plan;

    return handler(event, context);
  };
}
```

---

## 5. Database Schema

### 5.1 DynamoDB Tables

All tables use DynamoDB with on-demand billing. No SQL — access patterns are key.

---

#### Users Table — `skillsync-users-{env}`

| Attribute | Type | Key |
|-----------|------|-----|
| `userId` | String | HASH (PK) |
| `email` | String | GSI: email-index |
| `name` | String | — |
| `phone` | String | — |
| `skills` | List\<String\> | — |
| `experience` | List\<Map\> | — |
| `education` | List\<Map\> | — |
| `summary` | String | — |
| `preferredRoles` | List\<String\> | — |
| `preferredLocations` | List\<String\> | — |
| `yearsOfExperience` | Number | — |
| `resumeS3Key` | String | — |
| `plan` | String | — (`'free'` \| `'pro'`) |
| `usageThisMonth` | Map | — |
| `usageResetDate` | String | — (ISO date) |
| `proExpiresAt` | String | — (ISO date, optional) |
| `stripeCustomerId` | String | — (optional) |
| `updatedAt` | String | — (ISO date) |

**`usageThisMonth` shape**:
```json
{
  "jobSearches": 3,
  "resumeTailoring": 1,
  "autoApplications": 0,
  "mockInterviews": 2
}
```

**Access patterns**:
- Get user by userId (PK lookup)
- Get user by email (GSI: email-index)

---

#### Jobs Table — `skillsync-jobs-{env}`

| Attribute | Type | Key |
|-----------|------|-----|
| `jobId` | String | HASH (PK) |
| `userId` | String | GSI: userId-savedAt-index (HASH) |
| `savedAt` | String | GSI RANGE (ISO date) |
| `title` | String | — |
| `company` | String | — |
| `location` | String | — |
| `remote` | Boolean | — |
| `description` | String | — |
| `requirements` | List\<String\> | — |
| `salary` | String | — (optional) |
| `applicationUrl` | String | — |
| `source` | String | — (e.g., `'serper'`, `'adzuna'`) |
| `postedAt` | String | — (ISO date) |
| `matchScore` | Number | — (0–100) |
| `applicationStatus` | String | — (`'discovered'` \| `'tailored'` \| `'applied'` \| `'rejected'`) |

**Access patterns**:
- Get job by jobId
- List jobs for user (GSI: userId-savedAt-index, sorted by date)

---

#### Applications Table — `skillsync-applications-{env}`

| Attribute | Type | Key |
|-----------|------|-----|
| `applicationId` | String | HASH (PK) |
| `userId` | String | GSI: userId-createdAt-index (HASH) |
| `createdAt` | String | GSI RANGE (ISO date) |
| `jobId` | String | — |
| `jobTitle` | String | — |
| `company` | String | — |
| `status` | String | — (`'applied'` \| `'manual_required'` \| `'failed'` \| `'pending'`) |
| `appliedAt` | String | — (ISO date, optional) |
| `tailoredResumeUrl` | String | — (S3 presigned URL) |
| `coverLetterUrl` | String | — (S3 presigned URL) |
| `nextSteps` | String | — (instructions if manual required) |
| `updatedAt` | String | — (ISO date) |

---

#### Tailored Resumes Table — `skillsync-tailored-resumes-{env}`

| Attribute | Type | Key |
|-----------|------|-----|
| `userId` | String | HASH (PK) |
| `jobId` | String | RANGE (SK) |
| `atsScore` | Number | — (0–100) |
| `keywords` | List\<String\> | — |
| `tailoredResumeS3Key` | String | — |
| `tailoredResumeUrl` | String | — (presigned URL) |
| `coverLetter` | String | — |
| `changes` | List\<String\> | — |
| `createdAt` | String | — (ISO date) |

**Access pattern**: Get tailored resume for specific (userId, jobId) pair.

---

#### Interview Sessions Table — `skillsync-interview-sessions-{env}`

| Attribute | Type | Key |
|-----------|------|-----|
| `sessionId` | String | HASH (PK) |
| `userId` | String | GSI: userId-createdAt-index (HASH) |
| `createdAt` | String | GSI RANGE (ISO date) |
| `jobId` | String | — |
| `jobTitle` | String | — |
| `company` | String | — |
| `interviewType` | String | — |
| `questions` | List\<Map\> | — (see shape below) |
| `preparationTips` | List\<String\> | — |
| `companyOverview` | String | — |
| `companySpecificInsights` | List\<String\> | — |
| `overallScore` | Number | — (0–10, set at end) |
| `readyForInterview` | Boolean | — |

**`questions` item shape**:
```json
{
  "questionId": "q_1",
  "type": "behavioral",
  "difficulty": "medium",
  "question": "Tell me about a time...",
  "timeLimit": 120,
  "userAnswer": "When I was at company X...",
  "evaluation": {
    "score": 8,
    "feedback": "Strong STAR method usage",
    "strengths": ["Specific example", "Quantified impact"],
    "improvements": ["Could mention team collaboration more"],
    "modelAnswer": "An ideal answer would..."
  }
}
```

---

### 5.2 S3 Bucket Layout — `skillsync-resumes-{env}-{accountId}`

```
resumes/
  {userId}/
    original.pdf           # Raw uploaded resume
    original.docx          # (if DOCX was uploaded)
    tailored/
      {jobId}.pdf          # Tailored resume per job
      {jobId}.docx
    generated/
      ats_resume.pdf       # AI-generated (from /ats-resume flow)
```

Files are private. Access via presigned URLs (expire 1 hour).

---

## 6. API Contract

### Base URL
```
DEV:  http://localhost:8080
PROD: https://{api-gateway-id}.execute-api.us-east-1.amazonaws.com/prod
```

### Auth Header (all endpoints)
```
x-user-id: {userId}
```

---

### Endpoints

| Method | Path | Handler | Plan Guard | Description |
|--------|------|---------|-----------|-------------|
| `POST` | `/ats-resume` | `atsResumeHandler` | None | Generate ATS resume from file + JD |
| `POST` | `/resume/upload` | `resumeHandler` | None | Upload + parse resume, create profile |
| `GET` | `/resume/profile` | `resumeHandler` | None | Get user profile |
| `POST` | `/jobs/search` | `jobsHandler` | `jobSearches` | Search + rank jobs |
| `GET` | `/jobs` | `jobsHandler` | None | List discovered jobs |
| `POST` | `/jobs/:jobId/tailor-resume` | `jobsHandler` | `resumeTailoring` | Tailor resume for specific job |
| `POST` | `/jobs/:jobId/apply` | `jobsHandler` | `autoApplications` | Auto-apply to job |
| `GET` | `/applications` | `jobsHandler` | None | List all applications |
| `POST` | `/interview/prepare` | `interviewHandler` | `mockInterviews` | Create interview session |
| `POST` | `/interview/:id/answer` | `interviewHandler` | None | Submit + evaluate answer |
| `GET` | `/interview/:id` | `interviewHandler` | None | Get session |
| `GET` | `/interview/:id/summary` | `interviewHandler` | None | Get overall summary |
| `GET` | `/interviews` | `interviewHandler` | None | List all sessions |
| `POST` | `/workflow/start` | `workflowHandler` | None | Start Step Functions workflow |
| `GET` | `/workflow/status` | `workflowHandler` | None | Poll workflow status |
| `GET` | `/billing/plan` | `billingHandler` | None | Get plan + usage |

---

### Key Request/Response Shapes

#### POST /ats-resume
```
Request: multipart/form-data
  resume: File (PDF | DOCX, max 10 MB)
  jobDescription: string (min 20 chars)

Response 200:
{
  "message": "ATS-optimized resume generated successfully!",
  "resume": {
    "name": "Jane Doe",
    "email": "jane@example.com",
    "phone": "555-1234",
    "summary": "...",
    "skills": ["React", "TypeScript", "AWS"],
    "experience": [{ "company": "...", "role": "...", "duration": "...", "highlights": ["..."] }],
    "education": [{ "institution": "...", "degree": "...", "year": "2020" }],
    "certifications": ["AWS Solutions Architect"],
    "atsScore": 87,
    "keywordsMatched": ["React", "TypeScript"],
    "changes": ["Added React to skills", "Reworded summary"],
    "suggestedTemplate": "modern"
  }
}

Response 400: { "error": "Please upload a PDF or DOCX resume file." }
Response 500: { "error": "AI generated an invalid response." }
```

#### POST /jobs/search
```
Request: { "query": "software engineer", "location": "remote", "limit": 20 }

Response 200:
{
  "jobs": [
    {
      "jobId": "job_123",
      "title": "Senior Software Engineer",
      "company": "Acme Inc",
      "location": "Remote",
      "remote": true,
      "matchScore": 92,
      "applicationStatus": "discovered",
      ...
    }
  ],
  "totalFound": 15,
  "searchQuery": "software engineer remote"
}
```

#### POST /jobs/:jobId/tailor-resume
```
Response 200:
{
  "atsScore": 89,
  "keywords": ["React", "Node.js", "AWS"],
  "changes": ["Rewrote summary", "Added AWS to skills"],
  "tailoredResumeUrl": "https://s3.../presigned...",
  "coverLetter": "Dear Hiring Manager..."
}
```

#### POST /interview/prepare
```
Request: { "jobId": "job_123", "interviewType": "mixed" }

Response 200:
{
  "sessionId": "sess_abc",
  "questions": [
    {
      "questionId": "q_1",
      "type": "behavioral",
      "difficulty": "medium",
      "question": "Tell me about a time you handled a conflict...",
      "timeLimit": 120
    }
  ],
  "preparationTips": ["Research the company's recent launches"],
  "companyOverview": "Acme is a...",
  "companySpecificInsights": ["They value ownership", "Team is 50% remote"]
}
```

---

## 7. Agent Design

### 7.1 Base Agent — Agentic Loop

All agents use the same core loop. This is Claude's tool_use paradigm:

```
┌─────────────────────────────────────────────────────────────────┐
│                      Agent Loop (max 10 iterations)              │
│                                                                   │
│  messages = [{ role: 'user', content: userMessage }]             │
│                                                                   │
│  while iterations < maxIterations:                                │
│    response = callLLM(systemPrompt, messages, tools)              │
│                                                                   │
│    if response.stop_reason == 'end_turn':                         │
│      return { success: true, output: response.text }              │
│                                                                   │
│    if response.stop_reason == 'tool_use':                         │
│      for each tool_use_block:                                     │
│        result = toolHandlers[tool.name](tool.input)               │
│        messages.push(assistant_response)                          │
│        messages.push(tool_result)                                 │
│                                                                   │
│    iterations++                                                   │
│                                                                   │
│  return { success: false, error: 'max iterations reached' }       │
└─────────────────────────────────────────────────────────────────┘
```

**`AgentRunOptions` interface**:
```typescript
interface AgentRunOptions {
  systemPrompt: string;
  userMessage: string;
  tools: AgentTool[];                                 // Tool schemas (JSON Schema)
  toolHandlers: Record<string, (input) => Promise<string>>;
  maxIterations?: number;                             // Default: 10
  llmPlan?: 'free' | 'pro';                          // Routes to Groq or Anthropic
}
```

---

### 7.2 Agent Definitions

#### resumeAgent
```
Purpose: Extract structured profile from raw resume text

Tools:
  parse_resume_text(text: string)
    → LLM extracts: name, email, phone, skills, experience, education, summary

  save_user_profile(profile: UserProfile)
    → Writes to DynamoDB Users table

System Prompt: "Extract all information accurately. Do not infer missing data."
```

#### jobCrawlerAgent
```
Purpose: Search multiple job boards and rank results by user's skill match

Tools:
  search_jobs(query: string, location: string, source: 'serper' | 'adzuna')
    → Calls external APIs, returns raw job listings

  filter_and_rank_jobs(jobs: Job[], userSkills: string[])
    → Calculates skill overlap percentage per job
    → Returns sorted list by matchScore

  save_job_listings(jobs: Job[], userId: string)
    → Batch writes to DynamoDB Jobs table

System Prompt: "Generate 3-5 queries from user's skills. Search all sources.
               Only save jobs where matchScore >= 40."
```

#### resumeTailorAgent
```
Purpose: Rewrite user's resume specifically for one job description

Tools:
  tailor_resume(userProfile, jobDescription)
    → LLM rewrites: summary, skills order, experience bullets
    → Returns tailored resume JSON

  calculate_ats_score(tailoredResume, jobDescription)
    → Counts keyword matches between resume + JD
    → Returns score 0–100

  generate_cover_letter(userProfile, job)
    → LLM writes personalized cover letter

  save_tailored_resume(tailored, userId, jobId)
    → Writes to DynamoDB TailoredResumes
    → Uploads PDF to S3

System Prompt: "Mirror JD keywords exactly. Quantify every achievement.
               Never fabricate. Return tailored resume as JSON."
```

#### applicationAgent
```
Purpose: Auto-fill and submit job application forms

Tools:
  fill_application_form(applicationUrl, profile, resume, coverLetter)
    → Uses browser automation or API-based form detection
    → Maps fields: name, email, phone, resume upload, cover letter
    → Returns: { status: 'filled' | 'failed', fields_filled: [] }

  submit_form(formData)
    → Clicks submit, handles redirects
    → Returns: { submitted: boolean, confirmationUrl?: string }

  record_application(userId, jobId, status, appliedAt)
    → Writes to DynamoDB Applications table

System Prompt: "Fill forms accurately using only provided data.
               If field is unclear, skip it. Never guess required fields."
```

#### mockInterviewAgent
```
Purpose: Generate interview questions + evaluate user answers

Tools (Question Generation):
  generate_interview_questions(jobDescription, userProfile, type, count)
    → LLM creates N questions based on job requirements + user skill gaps
    → Mix of types based on interviewType setting
    → Returns: InterviewQuestion[]

  add_company_insights(company, role)
    → LLM generates: company overview, role expectations, culture insights
    → Returns: { overview, insights, tips }

  save_interview_session(session)
    → Writes to DynamoDB InterviewSessions

Tools (Answer Evaluation):
  evaluate_answer(question, userAnswer, userProfile)
    → LLM scores answer 0–10
    → Returns: { score, feedback, strengths, improvements, modelAnswer }

  update_question_evaluation(sessionId, questionId, evaluation)
    → Updates specific question in DynamoDB

System Prompt: "Be rigorous but constructive. Score based on STAR method for
               behavioral, correctness for technical, architecture for system design."
```

---

### 7.3 LLM Provider Abstraction (llmProviderService.ts)

```
                    callLLM(options)
                         │
            ┌────────────┴────────────┐
            │                         │
        plan = 'free'             plan = 'pro'
            │                         │
            ▼                         ▼
   Groq API                   Anthropic API
   llama-3.3-70b              claude-sonnet-4-6
   (OpenAI-compatible)        (native tool_use)
   ~$0 cost                   premium quality
```

Both providers support tool_use. Message format differences are handled transparently inside `llmProviderService.ts`.

---

## 8. Infrastructure

### 8.1 AWS SAM Stack (template.yaml)

```yaml
Globals:
  Function:
    Runtime: nodejs20.x
    Timeout: 300              # 5 min — LLM calls can be slow
    MemorySize: 1024          # 2048 for agent-heavy Lambdas
    Layers: [!Ref DepsLayer]  # Shared node_modules
    Environment:
      Variables:
        USERS_TABLE: !Ref UsersTable
        JOBS_TABLE:  !Ref JobsTable
        ...

Resources:
  # ─── Storage
  ResumesBucket:        S3Bucket (private, lifecycle: delete temp after 90d)
  UsersTable:           DynamoDB (PAY_PER_REQUEST)
  JobsTable:            DynamoDB (PAY_PER_REQUEST)
  ApplicationsTable:    DynamoDB (PAY_PER_REQUEST)
  TailoredResumesTable: DynamoDB (PAY_PER_REQUEST)
  InterviewSessionsTable: DynamoDB (PAY_PER_REQUEST)

  # ─── IAM
  LambdaExecutionRole: IAM Role
    Policies: [DynamoDB:CRUD, S3:GetPut, SES:SendEmail, StepFunctions:Start]

  # ─── API Gateway
  SkillSyncApi: AWS::Serverless::Api
    Cors: true
    StageName: prod

  # ─── Lambda Functions (one per logical endpoint group)
  AtsResumeFunction:         POST /ats-resume
  ResumeUploadFunction:      POST /resume/upload
  GetProfileFunction:        GET  /resume/profile
  SearchJobsFunction:        POST /jobs/search
  ListJobsFunction:          GET  /jobs
  TailorResumeFunction:      POST /jobs/{jobId}/tailor-resume
  ApplyToJobFunction:        POST /jobs/{jobId}/apply
  ListApplicationsFunction:  GET  /applications
  PrepareInterviewFunction:  POST /interview/prepare
  SubmitAnswerFunction:      POST /interview/{sessionId}/answer
  GetInterviewFunction:      GET  /interview/{sessionId}
  GetSummaryFunction:        GET  /interview/{sessionId}/summary
  ListInterviewsFunction:    GET  /interviews
  StartWorkflowFunction:     POST /workflow/start

  # ─── Step Functions
  JobApplicationStateMachine: AWS::Serverless::StateMachine
    Definition: step-functions/jobApplicationWorkflow.asl.json

  # ─── Lambda Layer
  DepsLayer: Shared node_modules (pdf-parse, mammoth, openai sdk, aws-sdk)
```

---

### 8.2 Step Functions Workflow (jobApplicationWorkflow.asl.json)

```
ParseResume
  ↓
SearchJobs
  ↓
JobsFound? ──── No ──→ NoJobsFound → SendEmail("no jobs found") → End
  │ Yes
  ▼
ProcessTopJobs  [Map, MaxConcurrency=3]
  For each job:
    TailorResume
      ↓
    AtsScore ≥ 65? ──── No ──→ LowAtsScore → Notify → Continue
      │ Yes
      ▼
    AutoApply
      ↓
    Status?
      ├─ "applied"          → ApplicationSuccess → RecordSuccess
      ├─ "manual_required"  → NotifyManualRequired → RecordManual
      └─ "failed"           → ApplicationFailed → RecordFailed
  ↓ (all jobs processed)
WorkflowComplete → SendEmail("workflow done, X jobs applied") → End

Retry: All Lambda states retry 3x with exponential backoff on Lambda errors.
```

---

## 9. Data Flow Diagrams

### 9.1 ATS Resume Generation (Core Feature)

```
User
 │  uploads PDF + pastes JD
 ▼
AtsResumePage.tsx
 │  handleGenerate()
 │  POST /ats-resume (multipart)
 ▼
atsResumeHandler.ts
 │  parseMultipartForm() → { fileBuffer, fileType, jobDescription }
 │  parseResume(fileBuffer, fileType) → resumeText
 │  groq.chat.completions.create(SYSTEM_PROMPT, resumeText, jobDescription)
 │  jsonMatch = llmOutput.match(/\{[\s\S]*\}/)
 │  atsResume = JSON.parse(jsonMatch[0])
 ▼
Response: AtsResumeResult (name, skills, experience, atsScore, suggestedTemplate)
 ▼
AtsResumePage.tsx
 │  setAiPickedTemplate(res.resume.suggestedTemplate)
 │  setSelectedTemplate(suggested)
 │  setResume(res.resume)
 ▼
Template Picker + Live Preview
 │  user selects template (or keeps AI pick)
 │  user edits fields
 ▼
Download PDF
 │  html2pdf().from(previewRef.current).save()
```

---

### 9.2 Full Job Application Flow

```
User uploads resume
 ↓
POST /resume/upload
  → resumeAgent extracts profile
  → Save to DynamoDB Users
 ↓
User searches jobs
POST /jobs/search
  → jobCrawlerAgent searches Serper + Adzuna
  → Filter by skill match (≥40%)
  → Save to DynamoDB Jobs
 ↓
User picks a job → "Tailor Resume"
POST /jobs/{jobId}/tailor-resume
  → resumeTailorAgent rewrites resume
  → generate_cover_letter
  → Upload PDF to S3
  → Save to DynamoDB TailoredResumes
 ↓
User clicks "Apply"
POST /jobs/{jobId}/apply
  → applicationAgent fills form
  → submit_form
  → record_application in DynamoDB Applications
 ↓
User clicks "Prepare Interview"
POST /interview/prepare
  → mockInterviewAgent generates questions
  → Save session to DynamoDB InterviewSessions
 ↓
User answers each question
POST /interview/{sessionId}/answer
  → evaluate_answer (score 0–10, feedback, model answer)
  → Update DynamoDB
 ↓
GET /interview/{sessionId}/summary
  → Calculate overall score + readiness
```

---

### 9.3 Automated Workflow (Step Functions)

```
POST /workflow/start
  Input: { userId, skills, preferences, maxJobsToApply: 10 }
  ↓
Step Functions starts execution
  ↓
Lambda: ParseResume → extract skills
  ↓
Lambda: SearchJobs → find 20 matching jobs
  ↓
Map (parallel, 3 at a time) over top 10 jobs:
  Lambda: TailorResume → ATS-optimized resume
    if atsScore ≥ 65:
      Lambda: AutoApply → submit application
        → SES email on each result
  ↓
SES: Workflow complete email summary
```

---

## 10. Third-Party Integrations

| Service | Purpose | Free Tier |
|---------|---------|-----------|
| **Groq API** | LLM for free-tier users (llama-3.3-70b) | Yes — $0 |
| **Anthropic API** | LLM for pro-tier users (claude-sonnet-4-6) | No |
| **Serper API** | Google-based job search | Limited |
| **Adzuna API** | Dedicated job board aggregator | Limited |
| **AWS SES** | Email notifications | 62k/month free |
| **AWS S3** | File storage (resumes, PDFs) | 5 GB free |
| **AWS DynamoDB** | Database | 25 GB free |
| **AWS Step Functions** | Workflow orchestration | 4k executions/month free |
| **Vercel** | Frontend hosting | Hobby free |
| **html2pdf.js** | Client-side PDF export | Open source |
| **pdf-parse** | PDF text extraction | Open source |
| **mammoth** | DOCX text extraction | Open source |

---

## 11. Design Patterns

### 11.1 Agentic Tool-Use Pattern
LLM acts as an orchestrator — it decides when to call tools vs. return a final answer. Each agent's `systemPrompt` defines the goal; the tool handlers do the actual work.

**Why**: Allows dynamic, multi-step reasoning without hardcoded if/else chains. The LLM adapts its plan based on intermediate results.

### 11.2 Lambda Handler Adapter Pattern
Lambda functions are the source of truth. For local dev, an Express adapter converts req/res into the Lambda event format. This means there's no Express-specific code in business logic — easy to test and deploy.

### 11.3 Provider Abstraction (Strategy Pattern)
`llmProviderService.ts` hides the Groq vs. Anthropic difference. Agents call a single `callLLM()` function. Swapping providers requires no agent code changes.

### 11.4 Plan Guard Decorator
`withPlanGuard(feature, handler)` is a higher-order function. It wraps any Lambda handler with usage limit enforcement. Keeps business logic clean — handlers don't know about plans.

### 11.5 Multipart Parsing Without Dependencies
Custom `parseMultipartForm()` in `atsResumeHandler.ts` — no `multer` or `busboy`. Works with AWS Lambda's base64-encoded body. Keeps the Lambda package size small.

### 11.6 Component-Only Resume Templates
Templates are pure React components. No state, no side effects. Accept `EditableResume` props, render HTML. This means:
- PDF export is a snapshot of the rendered component
- Template switching is instant (no re-fetch)
- Each template is independently testable

---

## 12. Freemium Model

### Plan Limits

| Feature | Free | Pro |
|---------|------|-----|
| LLM | Groq llama-3.3-70b | Anthropic claude-sonnet-4-6 |
| Job Searches / month | 10 | Unlimited |
| Resume Tailoring / month | 5 | Unlimited |
| Auto-Applications / month | 5 | Unlimited |
| Mock Interviews / month | 2 | Unlimited |
| ATS Resume Generator | Unlimited | Unlimited |

### Usage Tracking

```
DynamoDB Users table:
  usageThisMonth.jobSearches     → checked before each search
  usageThisMonth.resumeTailoring → checked before each tailor
  usageThisMonth.autoApplications
  usageThisMonth.mockInterviews
  usageResetDate                 → calendar month reset
```

### Enforcement Flow

```
Request → planGuard.ts
  → getUser(userId)
  → check usageThisMonth[feature] >= PLAN_LIMITS[plan][feature]
    → Yes: return 402 { error, upgrade: true, limit, used }
    → No:  incrementUsage + inject llmPlan + call handler
```

---

## 13. Known Gaps & TODOs

### Critical (Blocking Production)
- [ ] **Authentication**: x-user-id header is not secure. Need JWT tokens + refresh rotation.
- [ ] **CORS**: Currently `*`. Should restrict to frontend domains in production.
- [ ] **Auto-Apply**: applicationAgent logic is stubbed. Needs Playwright/Puppeteer or API-based form submission.

### Important (Quality)
- [ ] **Billing**: Stripe integration is stubbed. Need webhook handlers + subscription management.
- [ ] **Error Tracking**: Console.log only. Need Sentry or CloudWatch structured logging.
- [ ] **Testing**: Zero unit/integration tests. Need Jest for agents + services.
- [ ] **Rate Limiting**: `tokenRateLimit.ts` middleware exists but is not wired to any route.
- [ ] **Pagination**: Job listings return all results. Need cursor-based pagination for DynamoDB scans.

### Nice to Have
- [ ] **Resume Persistence**: Edited templates in `AtsResumePage` are not saved to backend. Should POST to S3/DynamoDB.
- [ ] **Monitoring**: No CloudWatch alarms or X-Ray tracing.
- [ ] **Legacy Cleanup**: `controllers/`, `routes/`, Mongoose models, `cloud-functions/` are unused. Should be deleted.
- [ ] **OAuth**: Google/GitHub login stubs in auth flow. Should be completed.
- [ ] **Mobile**: Template picker + preview UI is not fully optimized for mobile.

---

## Appendix: Environment Variables

### Frontend (.env.local)
```
VITE_API_URL=http://localhost:8080        # dev
VITE_API_URL=https://api.skillsync.ai    # prod
```

### Backend (.env)
```
GROQ_API_KEY=gsk_...
ANTHROPIC_API_KEY=sk-ant-...
SERPER_API_KEY=...
ADZUNA_APP_ID=...
ADZUNA_API_KEY=...
AWS_REGION=us-east-1
SES_FROM_EMAIL=noreply@skillsync.ai
FRONTEND_URL=https://skillsync.vercel.app
DYNAMODB_USERS_TABLE=skillsync-users-prod
DYNAMODB_JOBS_TABLE=skillsync-jobs-prod
DYNAMODB_APPLICATIONS_TABLE=skillsync-applications-prod
DYNAMODB_TAILORED_RESUMES_TABLE=skillsync-tailored-resumes-prod
DYNAMODB_INTERVIEW_SESSIONS_TABLE=skillsync-interview-sessions-prod
S3_BUCKET=skillsync-resumes-prod-{accountId}
```

---

*This document reflects the codebase as of March 2026. Update when significant architectural changes are made.*
