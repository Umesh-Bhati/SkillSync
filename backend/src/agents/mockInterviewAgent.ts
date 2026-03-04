import { runAgent, AgentTool } from './baseAgent';
import { saveInterviewSession, updateInterviewSession, getInterviewSession } from '../services/dynamoService';

export type QuestionType = 'behavioral' | 'technical' | 'system_design' | 'coding' | 'situational';
export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export interface InterviewQuestion {
  questionId: string;
  type: QuestionType;
  difficulty: DifficultyLevel;
  question: string;
  expectedKeyPoints: string[];
  followUpQuestions: string[];
  timeLimit?: number; // seconds
}

export interface AnswerEvaluation {
  questionId: string;
  userAnswer: string;
  score: number; // 0-10
  feedback: string;
  strengths: string[];
  improvements: string[];
  modelAnswer: string;
  keyPointsCovered: string[];
  keyPointsMissed: string[];
}

export interface InterviewSession {
  sessionId: string;
  userId: string;
  jobId: string;
  jobTitle: string;
  company: string;
  companyOverview: string;
  interviewType: 'technical' | 'behavioral' | 'mixed' | 'system_design';
  status: 'preparing' | 'in_progress' | 'completed';
  questions: InterviewQuestion[];
  evaluations: AnswerEvaluation[];
  overallScore: number;
  preparationTips: string[];
  companySpecificInsights: string[];
  createdAt: string;
  completedAt?: string;
}

const MOCK_INTERVIEW_PREP_SYSTEM_PROMPT = `You are an expert interview coach with deep knowledge of:
- Technical interview patterns for software engineering roles
- Behavioral interview frameworks (STAR method, SOAR, CAR)
- Company-specific interview cultures (Big Tech, startups, consulting)
- System design interview patterns
- Coding interview best practices

Your job is to create a comprehensive, personalized mock interview for the candidate based on:
1. The specific job description and requirements
2. The company's known interview style and culture
3. The candidate's experience level and background
4. The role seniority level

For each session:
1. Research the company interview style (if known)
2. Generate 8-12 targeted interview questions mixing types appropriately
3. Provide preparation tips specific to this company
4. Include company-specific cultural fit questions
5. Prepare system design or coding scenarios relevant to the role

Question distribution guidelines:
- Entry/Junior: 60% behavioral, 30% technical, 10% situational
- Mid-level: 40% behavioral, 40% technical, 20% system design
- Senior: 30% behavioral, 30% technical, 40% system design/architecture`;

const MOCK_INTERVIEW_EVAL_SYSTEM_PROMPT = `You are a seasoned technical interviewer evaluating candidate responses. Provide:
1. Honest, constructive scoring (0-10 scale)
2. Specific feedback on what was done well
3. Concrete suggestions for improvement
4. A model answer showing the ideal response
5. Key concepts the candidate should cover

Scoring guidelines:
- 9-10: Exceptional, exceeds expectations
- 7-8: Strong answer, covers most key points
- 5-6: Adequate, missing some important elements
- 3-4: Weak, significant gaps
- 0-2: Inadequate, fundamental misunderstanding

Always be encouraging while being honest. Focus on growth.`;

const prepTools: AgentTool[] = [
  {
    name: 'research_company_interview_style',
    description: 'Research the company\'s known interview culture, style, and commonly asked questions',
    input_schema: {
      type: 'object',
      properties: {
        company: { type: 'string' },
        jobTitle: { type: 'string' },
        jobDescription: { type: 'string' },
      },
      required: ['company', 'jobTitle'],
    },
  },
  {
    name: 'generate_interview_questions',
    description: 'Generate a tailored set of interview questions for the specific role and company',
    input_schema: {
      type: 'object',
      properties: {
        jobTitle: { type: 'string' },
        company: { type: 'string' },
        jobDescription: { type: 'string' },
        candidateSkills: { type: 'array', items: { type: 'string' } },
        yearsOfExperience: { type: 'number' },
        interviewType: {
          type: 'string',
          enum: ['technical', 'behavioral', 'mixed', 'system_design'],
        },
        questionCount: { type: 'number', description: 'Number of questions to generate (8-12)' },
        questions: {
          type: 'array',
          description: 'Array of generated questions',
          items: {
            type: 'object',
            properties: {
              questionId: { type: 'string' },
              type: { type: 'string', enum: ['behavioral', 'technical', 'system_design', 'coding', 'situational'] },
              difficulty: { type: 'string', enum: ['easy', 'medium', 'hard'] },
              question: { type: 'string' },
              expectedKeyPoints: { type: 'array', items: { type: 'string' } },
              followUpQuestions: { type: 'array', items: { type: 'string' } },
              timeLimit: { type: 'number' },
            },
          },
        },
      },
      required: ['jobTitle', 'company', 'interviewType', 'questions'],
    },
  },
  {
    name: 'generate_preparation_materials',
    description: 'Generate personalized preparation tips, company insights, and study resources',
    input_schema: {
      type: 'object',
      properties: {
        company: { type: 'string' },
        jobTitle: { type: 'string' },
        candidateSkills: { type: 'array', items: { type: 'string' } },
        missingSkills: { type: 'array', items: { type: 'string' } },
        preparationTips: { type: 'array', items: { type: 'string' } },
        companySpecificInsights: { type: 'array', items: { type: 'string' } },
        companyOverview: { type: 'string' },
        studyResources: { type: 'array', items: { type: 'string' } },
      },
      required: ['company', 'preparationTips', 'companySpecificInsights', 'companyOverview'],
    },
  },
  {
    name: 'save_interview_session',
    description: 'Save the complete interview session with all questions and materials to DynamoDB',
    input_schema: {
      type: 'object',
      properties: {
        sessionId: { type: 'string' },
        userId: { type: 'string' },
        jobId: { type: 'string' },
        jobTitle: { type: 'string' },
        company: { type: 'string' },
        companyOverview: { type: 'string' },
        interviewType: { type: 'string' },
        questions: { type: 'array', items: { type: 'object' } },
        preparationTips: { type: 'array', items: { type: 'string' } },
        companySpecificInsights: { type: 'array', items: { type: 'string' } },
      },
      required: ['sessionId', 'userId', 'jobId', 'questions'],
    },
  },
];

const evalTools: AgentTool[] = [
  {
    name: 'evaluate_answer',
    description: 'Evaluate a candidate\'s answer to an interview question',
    input_schema: {
      type: 'object',
      properties: {
        questionId: { type: 'string' },
        question: { type: 'string' },
        userAnswer: { type: 'string' },
        expectedKeyPoints: { type: 'array', items: { type: 'string' } },
        questionType: { type: 'string' },
        score: { type: 'number', description: 'Score from 0-10' },
        feedback: { type: 'string', description: 'Detailed feedback on the answer' },
        strengths: { type: 'array', items: { type: 'string' } },
        improvements: { type: 'array', items: { type: 'string' } },
        modelAnswer: { type: 'string', description: 'Example of an ideal answer' },
        keyPointsCovered: { type: 'array', items: { type: 'string' } },
        keyPointsMissed: { type: 'array', items: { type: 'string' } },
      },
      required: ['questionId', 'score', 'feedback', 'strengths', 'improvements', 'modelAnswer'],
    },
  },
  {
    name: 'save_evaluation',
    description: 'Save the evaluation result to the interview session',
    input_schema: {
      type: 'object',
      properties: {
        sessionId: { type: 'string' },
        evaluation: { type: 'object' },
      },
      required: ['sessionId', 'evaluation'],
    },
  },
];

export async function createInterviewSession(params: {
  userId: string;
  jobId: string;
  jobTitle: string;
  company: string;
  jobDescription: string;
  candidateSkills: string[];
  missingSkills: string[];
  yearsOfExperience: number;
  interviewType?: 'technical' | 'behavioral' | 'mixed' | 'system_design';
  llmPlan?: import('../services/llmProviderService').LLMPlan;
}): Promise<InterviewSession> {
  const {
    userId, jobId, jobTitle, company, jobDescription,
    candidateSkills, missingSkills, yearsOfExperience,
    interviewType = 'mixed', llmPlan = 'free',
  } = params;

  const sessionId = `interview-${userId}-${jobId}-${Date.now()}`;
  let session: Partial<InterviewSession> = {
    sessionId,
    userId,
    jobId,
    jobTitle,
    company,
    interviewType,
    status: 'preparing',
    questions: [],
    evaluations: [],
    overallScore: 0,
    preparationTips: [],
    companySpecificInsights: [],
    createdAt: new Date().toISOString(),
  };

  const toolHandlers = {
    research_company_interview_style: async (input: Record<string, unknown>) => {
      // Claude uses its training data to recall company interview styles
      return JSON.stringify({
        company: input.company,
        hint: `Use your knowledge of ${input.company}'s interview process. Include: interview rounds, question types, culture, values, typical technical stack if known.`,
        commonPatterns: 'Consider the company size, industry, and role seniority when designing questions.',
      });
    },

    generate_interview_questions: async (input: Record<string, unknown>) => {
      session.questions = (input.questions as InterviewQuestion[]) || [];
      return JSON.stringify({ success: true, questionCount: session.questions.length });
    },

    generate_preparation_materials: async (input: Record<string, unknown>) => {
      session.preparationTips = (input.preparationTips as string[]) || [];
      session.companySpecificInsights = (input.companySpecificInsights as string[]) || [];
      session.companyOverview = (input.companyOverview as string) || '';
      return JSON.stringify({ success: true });
    },

    save_interview_session: async (input: Record<string, unknown>) => {
      const fullSession: InterviewSession = {
        ...session,
        questions: (input.questions as InterviewQuestion[]) || session.questions || [],
        preparationTips: (input.preparationTips as string[]) || session.preparationTips || [],
        companySpecificInsights: (input.companySpecificInsights as string[]) || session.companySpecificInsights || [],
        companyOverview: (input.companyOverview as string) || session.companyOverview || '',
        status: 'in_progress',
        evaluations: [],
        overallScore: 0,
      } as InterviewSession;

      await saveInterviewSession(fullSession);
      session = fullSession;
      return JSON.stringify({ success: true, sessionId });
    },
  };

  await runAgent({
    systemPrompt: MOCK_INTERVIEW_PREP_SYSTEM_PROMPT,
    userMessage: `Create a comprehensive mock interview session for this candidate:

Job Title: ${jobTitle}
Company: ${company}
Interview Type: ${interviewType}
Years of Experience: ${yearsOfExperience}
Candidate Skills: ${candidateSkills.join(', ')}
Skills to Improve: ${missingSkills.join(', ')}

Job Description:
${jobDescription}

Session ID: ${sessionId}
User ID: ${userId}
Job ID: ${jobId}

Generate 10 targeted questions, research the company's interview style, create preparation tips, and save the session.`,
    tools: prepTools,
    toolHandlers,
    maxIterations: 6,
    llmPlan,
  });

  return session as InterviewSession;
}

export async function evaluateInterviewAnswer(params: {
  sessionId: string;
  questionId: string;
  userAnswer: string;
  llmPlan?: import('../services/llmProviderService').LLMPlan;
}): Promise<AnswerEvaluation> {
  const { sessionId, questionId, userAnswer, llmPlan = 'free' } = params;

  const session = await getInterviewSession(sessionId) as InterviewSession;
  if (!session) throw new Error(`Interview session ${sessionId} not found`);

  const question = session.questions.find((q) => q.questionId === questionId);
  if (!question) throw new Error(`Question ${questionId} not found in session`);

  let evaluation: AnswerEvaluation | null = null;

  const toolHandlers = {
    evaluate_answer: async (input: Record<string, unknown>) => {
      evaluation = {
        questionId,
        userAnswer,
        score: (input.score as number) || 0,
        feedback: (input.feedback as string) || '',
        strengths: (input.strengths as string[]) || [],
        improvements: (input.improvements as string[]) || [],
        modelAnswer: (input.modelAnswer as string) || '',
        keyPointsCovered: (input.keyPointsCovered as string[]) || [],
        keyPointsMissed: (input.keyPointsMissed as string[]) || [],
      };
      return JSON.stringify({ success: true, score: evaluation.score });
    },

    save_evaluation: async (input: Record<string, unknown>) => {
      const evalData = (input.evaluation as AnswerEvaluation) || evaluation;
      if (!evalData) return JSON.stringify({ error: 'No evaluation data' });

      const updatedEvaluations = [...session.evaluations, evalData];
      const overallScore = Math.round(
        updatedEvaluations.reduce((sum, e) => sum + e.score, 0) / updatedEvaluations.length,
      );

      const isComplete = updatedEvaluations.length >= session.questions.length;

      await updateInterviewSession(sessionId, {
        evaluations: updatedEvaluations,
        overallScore,
        status: isComplete ? 'completed' : 'in_progress',
        completedAt: isComplete ? new Date().toISOString() : undefined,
      });

      return JSON.stringify({ success: true, evaluationSaved: true, overallScore, isComplete });
    },
  };

  await runAgent({
    systemPrompt: MOCK_INTERVIEW_EVAL_SYSTEM_PROMPT,
    userMessage: `Evaluate this interview answer:

QUESTION (${question.type} - ${question.difficulty}):
${question.question}

EXPECTED KEY POINTS:
${question.expectedKeyPoints.join('\n')}

CANDIDATE'S ANSWER:
${userAnswer}

Session ID: ${sessionId}
Question ID: ${questionId}

Provide thorough evaluation, score (0-10), strengths, areas for improvement, and a model answer. Then save the evaluation.`,
    tools: evalTools,
    toolHandlers,
    maxIterations: 4,
    llmPlan,
  });

  if (!evaluation) throw new Error('Evaluation not generated');
  return evaluation;
}

export async function getInterviewFeedbackSummary(sessionId: string): Promise<{
  overallScore: number;
  sessionId: string;
  strengths: string[];
  areasForImprovement: string[];
  topRecommendations: string[];
  readyForInterview: boolean;
}> {
  const session = await getInterviewSession(sessionId) as InterviewSession;
  if (!session) throw new Error(`Session ${sessionId} not found`);

  const allStrengths = session.evaluations.flatMap((e) => e.strengths);
  const allImprovements = session.evaluations.flatMap((e) => e.improvements);

  // Deduplicate and pick most common
  const strengthCounts = allStrengths.reduce((acc, s) => ({ ...acc, [s]: (acc[s] || 0) + 1 }), {} as Record<string, number>);
  const improvementCounts = allImprovements.reduce((acc, s) => ({ ...acc, [s]: (acc[s] || 0) + 1 }), {} as Record<string, number>);

  const topStrengths = Object.entries(strengthCounts).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([s]) => s);
  const topImprovements = Object.entries(improvementCounts).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([s]) => s);

  return {
    overallScore: session.overallScore,
    sessionId,
    strengths: topStrengths,
    areasForImprovement: topImprovements,
    topRecommendations: topImprovements.slice(0, 3).map((i) => `Practice: ${i}`),
    readyForInterview: session.overallScore >= 7,
  };
}
