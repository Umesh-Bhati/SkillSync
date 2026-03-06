// src/api/skillsync.ts - SkillSync AI Agent API Client

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080';

function getHeaders(includeContentType = true): Record<string, string> {
  const userId = localStorage.getItem('skillsync_user_id') || '';
  const headers: Record<string, string> = { 'x-user-id': userId };
  if (includeContentType) headers['Content-Type'] = 'application/json';
  return headers;
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, options);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Request failed: ${res.status}`);
  return data as T;
}

/** Register a new user (stores userId locally until auth backend is implemented) */
export async function registerUser(
  email: string,
  _password: string,
): Promise<{ success: boolean; message?: string }> {
  try {
    // Generate a simple userId from the email for now
    const userId = btoa(email).replace(/[^a-zA-Z0-9]/g, '').slice(0, 24);
    localStorage.setItem('skillsync_user_id', userId);
    localStorage.setItem('skillsync_email', email);
    return { success: true };
  } catch {
    return { success: false, message: 'Registration failed' };
  }
}

// ─── Resume ────────────────────────────────────────────────────────────────────

/** Upload and parse resume. Agent extracts skills, experience, and preferences. */
export async function uploadResume(file: File): Promise<{
  message: string;
  profile: {
    name: string;
    email: string;
    skillsCount: number;
    skills: string[];
    experienceYears: number;
    preferredRoles: string[];
    resumeS3Key: string;
  };
}> {
  const formData = new FormData();
  formData.append('resume', file);

  return apiRequest('/resume/upload', {
    method: 'POST',
    headers: { 'x-user-id': localStorage.getItem('skillsync_user_id') || '' },
    body: formData,
  });
}

/** Get the user's parsed profile from DynamoDB */
export async function getProfile(): Promise<{ profile: Record<string, unknown> }> {
  return apiRequest('/resume/profile', { headers: getHeaders(false) });
}

// ─── Jobs ──────────────────────────────────────────────────────────────────────

export interface Job {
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
  applicationStatus?: string;
}

/** Trigger the Job Crawler Agent to find matching jobs */
export async function searchJobs(options?: {
  preferredLocations?: string[];
  preferredRoles?: string[];
}): Promise<{ message: string; jobs: Job[]; totalFound: number }> {
  return apiRequest('/jobs/search', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(options || {}),
  });
}

/** List all discovered jobs for the user */
export async function listJobs(): Promise<{ jobs: Job[]; count: number }> {
  return apiRequest('/jobs', { headers: getHeaders(false) });
}

// ─── Resume Tailoring ──────────────────────────────────────────────────────────

export interface TailorResult {
  message: string;
  atsScore: number;
  keywordsAdded: string[];
  changes: string[];
  tailoredResumeUrl: string;
  coverLetter: string;
  jobId: string;
}

/** Run Resume Tailor Agent to create ATS-optimized resume for a specific job */
export async function tailorResumeForJob(jobId: string): Promise<TailorResult> {
  return apiRequest(`/jobs/${jobId}/tailor-resume`, {
    method: 'POST',
    headers: getHeaders(),
  });
}

// ─── Auto Apply ────────────────────────────────────────────────────────────────

export interface ApplicationResult {
  message: string;
  applicationId: string;
  status: 'applied' | 'manual_required' | 'failed' | 'pending';
  appliedAt?: string;
  nextSteps?: string;
  tailoredResumeUrl: string;
}

/** Run Application Agent to auto-apply to a job */
export async function applyToJob(jobId: string): Promise<ApplicationResult> {
  return apiRequest(`/jobs/${jobId}/apply`, {
    method: 'POST',
    headers: getHeaders(),
  });
}

/** List all job applications */
export async function listApplications(): Promise<{ applications: Record<string, unknown>[]; count: number }> {
  return apiRequest('/applications', { headers: getHeaders(false) });
}

// ─── Mock Interview ────────────────────────────────────────────────────────────

export interface InterviewQuestion {
  questionId: string;
  type: 'behavioral' | 'technical' | 'system_design' | 'coding' | 'situational';
  difficulty: 'easy' | 'medium' | 'hard';
  question: string;
  timeLimit?: number;
}

export interface InterviewSession {
  sessionId: string;
  jobTitle: string;
  company: string;
  interviewType: string;
  questionCount: number;
  questions: InterviewQuestion[];
  preparationTips: string[];
  companyOverview: string;
  companySpecificInsights: string[];
}

/** Create a personalized mock interview session for a job */
export async function prepareInterview(
  jobId: string,
  interviewType: 'technical' | 'behavioral' | 'mixed' | 'system_design' = 'mixed',
): Promise<{ message: string; session: InterviewSession }> {
  return apiRequest('/interview/prepare', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ jobId, interviewType }),
  });
}

export interface AnswerEvaluation {
  score: number;
  feedback: string;
  strengths: string[];
  improvements: string[];
  modelAnswer: string;
  keyPointsCovered: string[];
  keyPointsMissed: string[];
}

/** Submit an answer to an interview question for AI evaluation */
export async function submitInterviewAnswer(
  sessionId: string,
  questionId: string,
  answer: string,
): Promise<{ evaluation: AnswerEvaluation }> {
  return apiRequest(`/interview/${sessionId}/answer`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ questionId, answer }),
  });
}

/** Get the full interview session with questions and evaluations */
export async function getInterviewSession(sessionId: string): Promise<{ session: Record<string, unknown> }> {
  return apiRequest(`/interview/${sessionId}`, { headers: getHeaders(false) });
}

export interface InterviewSummary {
  overallScore: number;
  sessionId: string;
  strengths: string[];
  areasForImprovement: string[];
  topRecommendations: string[];
  readyForInterview: boolean;
  readinessMessage: string;
}

/** Get performance summary after completing the mock interview */
export async function getInterviewSummary(sessionId: string): Promise<{ summary: InterviewSummary }> {
  return apiRequest(`/interview/${sessionId}/summary`, { headers: getHeaders(false) });
}

/** List all interview sessions */
export async function listInterviewSessions(): Promise<{ sessions: Record<string, unknown>[] }> {
  return apiRequest('/interviews', { headers: getHeaders(false) });
}

// ─── Workflow ──────────────────────────────────────────────────────────────────

/** Start the full automated job application workflow via Step Functions */
export async function startJobApplicationWorkflow(options?: {
  maxJobsToApply?: number;
  preferredLocations?: string[];
  preferredRoles?: string[];
}): Promise<{
  message: string;
  executionArn: string;
  status: string;
  description: string;
}> {
  return apiRequest('/workflow/start', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(options || {}),
  });
}

/** Check the status of a running workflow */
export async function getWorkflowStatus(executionArn: string): Promise<{
  status: string;
  message: string;
  startDate: string;
  stopDate?: string;
}> {
  return apiRequest(`/workflow/status?executionArn=${encodeURIComponent(executionArn)}`, {
    headers: getHeaders(false),
  });
}

// ─── Billing / Plan ───────────────────────────────────────────────────────────

export interface PlanFeatureUsage {
  feature: string;
  used: number;
  limit: number | 'unlimited';
  remaining: number | 'unlimited';
}

export interface UserPlanInfo {
  plan: 'free' | 'pro';
  model: string;
  proExpiresAt?: string;
  features: PlanFeatureUsage[];
  resetDate: string;
  freeLimits: Record<string, number>;
  proFeatures: string[];
}

/** Get current plan usage and limits */
export async function getUserPlan(): Promise<UserPlanInfo> {
  return apiRequest('/billing/plan', { headers: getHeaders(false) });
}

/** Check if an error is a plan limit error (402) and extract details */
export function isPlanLimitError(err: unknown): err is {
  message: string;
  upgradeMessage: string;
  used: number;
  limit: number;
  feature: string;
} {
  return (
    typeof err === 'object' &&
    err !== null &&
    'upgradeMessage' in err
  );
}

// ─── ATS Resume Generator (core feature) ─────────────────────────────────────

export interface AtsResumeResult {
  name: string;
  email: string;
  phone?: string;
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
  certifications?: string[];
  atsScore: number;
  keywordsMatched: string[];
  changes: string[];
  suggestedTemplate?: string;
}

/** Generate an ATS-optimized resume from user's resume + job description */
export async function generateAtsResume(
  resumeFile: File,
  jobDescription: string,
): Promise<{ message: string; resume: AtsResumeResult }> {
  const formData = new FormData();
  formData.append('resume', resumeFile);
  formData.append('jobDescription', jobDescription);

  const res = await fetch(`${API_BASE}/ats-resume`, {
    method: 'POST',
    body: formData,
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to generate ATS resume');
  return data;
}

// ─── Legacy / kept for compatibility ──────────────────────────────────────────

/** @deprecated Use uploadResume() instead */
export async function analyzeResume(resume: File, jobDesc: string) {
  const formData = new FormData();
  formData.append('resume', resume);
  formData.append('jobDescription', jobDesc);
  const res = await fetch(`${API_BASE}/api/v1/analyze-resume`, {
    method: 'POST',
    body: formData,
  });
  return res.json();
}

export function loginWithGoogle() {
  window.location.href = `${API_BASE}/api/auth/google`;
}

export function loginWithGitHub() {
  window.location.href = `${API_BASE}/api/auth/github`;
}
