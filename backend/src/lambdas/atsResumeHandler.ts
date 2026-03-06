import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { parseResume } from '../services/resumeParserService';
import OpenAI from 'openai';

const groq = new OpenAI({
    apiKey: process.env.GROQ_API_KEY || '',
    baseURL: 'https://api.groq.com/openai/v1',
});

const SYSTEM_PROMPT = `You are an expert ATS (Applicant Tracking System) resume writer. The user will give you:
1. Their current resume text
2. A job description they want to apply for

Your task: Generate a complete, ATS-optimized resume tailored to the job description.

Rules:
- Mirror exact keywords and phrases from the job description
- Quantify achievements with numbers (e.g., "improved performance by 40%")
- Use the same job title terminology as the JD
- Match required technologies exactly in the skills section
- Rewrite the professional summary to target this specific role
- Reorder and rewrite experience bullets to prioritize relevance
- Use standard ATS-friendly section headings: Summary, Skills, Experience, Education, Certifications
- NEVER fabricate experience or skills the candidate doesn't have
- Only reorganize, rephrase, and optimize existing information
- Keep the resume concise (ideally 1-2 pages worth of content)

Template selection rules (pick ONE based on JD industry/role keywords):
- "modern": tech, engineering, software, developer, React, Python, AWS, data, ML, AI, product manager
- "executive": VP, Director, Head of, C-level, Senior Leader, Strategy, Operations, General Manager
- "creative": design, UX, UI, brand, marketing, creative, content, art, motion, illustrator
- "classic": finance, law, legal, consulting, accounting, banking, audit, compliance, policy (also the default)

Respond with this EXACT JSON structure (no markdown, no code fences):
{
  "name": "Candidate Full Name",
  "email": "email@example.com",
  "phone": "phone if available",
  "summary": "A targeted 3-4 sentence professional summary",
  "skills": ["skill1", "skill2", "..."],
  "experience": [
    {
      "company": "Company Name",
      "role": "Job Title (use JD terminology if applicable)",
      "duration": "Jan 2022 - Present",
      "highlights": [
        "Achievement with quantified impact relevant to JD",
        "Another relevant bullet point"
      ]
    }
  ],
  "education": [
    {
      "institution": "University Name",
      "degree": "Degree Title",
      "year": "2020"
    }
  ],
  "certifications": ["cert1", "cert2"],
  "atsScore": 85,
  "keywordsMatched": ["keyword1", "keyword2"],
  "changes": ["Changed summary to highlight X", "Added keyword Y to skills"],
  "suggestedTemplate": "modern"
}`;

/**
 * Lambda: POST /ats-resume
 * Accepts resume file (multipart) + job description text.
 * Returns ATS-optimized resume JSON.
 */
export async function generateAtsResumeHandler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    try {
        if (!event.body) {
            return respond(400, { error: 'No data provided. Send resume file and job description.' });
        }

        const body = event.isBase64Encoded ? Buffer.from(event.body, 'base64') : Buffer.from(event.body);
        const contentType = event.headers['content-type'] || event.headers['Content-Type'] || '';

        // Parse multipart form
        const { fileBuffer, fileType, jobDescription } = parseMultipartForm(body, contentType);

        if (!fileBuffer || !fileType) {
            return respond(400, { error: 'Please upload a PDF or DOCX resume file.' });
        }
        if (!jobDescription || jobDescription.trim().length < 20) {
            return respond(400, { error: 'Please provide a valid job description (at least 20 characters).' });
        }

        // Extract text from resume
        const resumeText = await parseResume(fileBuffer, fileType);
        if (!resumeText || resumeText.trim().length < 50) {
            return respond(400, { error: 'Could not extract text from resume. Make sure it\'s not an image-only PDF.' });
        }

        // Call Groq LLM
        const response = await groq.chat.completions.create({
            model: 'llama-3.3-70b-versatile',
            max_tokens: 4096,
            temperature: 0.3,
            messages: [
                { role: 'system', content: SYSTEM_PROMPT },
                {
                    role: 'user',
                    content: `MY CURRENT RESUME:\n${resumeText}\n\n---\n\nJOB DESCRIPTION I'M APPLYING FOR:\n${jobDescription}\n\nPlease generate my ATS-optimized resume as JSON.`,
                },
            ],
        });

        const llmOutput = response.choices[0]?.message?.content || '';

        // Parse the JSON from LLM response
        let atsResume: Record<string, unknown>;
        try {
            // Try to extract JSON from the response (handle markdown code fences if present)
            const jsonMatch = llmOutput.match(/\{[\s\S]*\}/);
            if (!jsonMatch) throw new Error('No JSON found in response');
            atsResume = JSON.parse(jsonMatch[0]);
        } catch {
            return respond(500, {
                error: 'AI generated an invalid response. Please try again.',
                rawOutput: llmOutput.slice(0, 500),
            });
        }

        return respond(200, {
            message: 'ATS-optimized resume generated successfully!',
            resume: atsResume,
        });
    } catch (err: unknown) {
        console.error('generateAtsResumeHandler error:', err);
        const message = err instanceof Error ? err.message : String(err);
        return respond(500, { error: 'Failed to generate ATS resume', details: message });
    }
}

// ─── Multipart form parser ─────────────────────────────────────────────────────

function parseMultipartForm(
    body: Buffer,
    contentType: string,
): { fileBuffer: Buffer | null; fileType: 'pdf' | 'docx' | null; jobDescription: string } {
    let fileBuffer: Buffer | null = null;
    let fileType: 'pdf' | 'docx' | null = null;
    let jobDescription = '';

    try {
        const boundaryMatch = contentType.match(/boundary=([^\s;]+)/);
        if (!boundaryMatch) return { fileBuffer, fileType, jobDescription };

        const boundary = boundaryMatch[1];
        const bodyStr = body.toString('binary');
        const parts = bodyStr.split(`--${boundary}`).filter((p) => p.trim() && !p.trim().startsWith('--'));

        for (const part of parts) {
            const [headerSection, ...contentParts] = part.split('\r\n\r\n');
            const content = contentParts.join('\r\n\r\n').replace(/\r\n$/, '');
            const headerLower = headerSection.toLowerCase();

            // File field
            if (headerLower.includes('filename')) {
                const isPdf = headerLower.includes('.pdf') || headerLower.includes('application/pdf');
                const isDocx = headerLower.includes('.docx');
                if (isPdf || isDocx) {
                    fileBuffer = Buffer.from(content, 'binary');
                    fileType = isPdf ? 'pdf' : 'docx';
                }
                continue;
            }

            // Text field: jobDescription
            if (headerLower.includes('name="jobdescription"') || headerLower.includes('name="jd"') || headerLower.includes('name="job_description"')) {
                jobDescription = content;
            }
        }
    } catch {
        // ignore parse errors
    }

    return { fileBuffer, fileType, jobDescription };
}

function respond(statusCode: number, body: Record<string, unknown>): APIGatewayProxyResult {
    return {
        statusCode,
        headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Headers': 'Content-Type,Authorization,x-user-id',
            'Access-Control-Allow-Methods': 'POST,OPTIONS',
        },
        body: JSON.stringify(body),
    };
}

export async function enhanceBulletHandler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    try {
        if (!event.body) {
            return respond(400, { error: 'No data provided.' });
        }

        const body = JSON.parse(event.body);
        const { bullet, role, company } = body;

        if (!bullet) {
            return respond(400, { error: 'Missing bullet text.' });
        }

        const prompt = `Rewrite this resume bullet point with a strong action verb and quantified impact.
Role: ${role || 'N/A'}, Company: ${company || 'N/A'}.
Return ONLY the rewritten bullet point text, nothing else. Do not wrap in quotes or add intro text like "Here is the rewritten bullet:".`;

        const response = await groq.chat.completions.create({
            model: 'llama-3.3-70b-versatile',
            max_tokens: 200,
            temperature: 0.3,
            messages: [
                { role: 'system', content: 'You are an expert ATS resume ghostwriter. Be extremely concise.' },
                { role: 'user', content: prompt + '\n\nOriginal Bullet:\n' + bullet },
            ],
        });

        const enhanced = response.choices[0]?.message?.content?.trim() || bullet;

        return respond(200, {
            enhanced
        });
    } catch (err: unknown) {
        console.error('enhanceBulletHandler error:', err);
        const message = err instanceof Error ? err.message : String(err);
        return respond(500, { error: 'Failed to enhance bullet', details: message });
    }
}
