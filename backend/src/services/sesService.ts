import { SESClient, SendEmailCommand, SendRawEmailCommand } from '@aws-sdk/client-ses';

const ses = new SESClient({ region: process.env.AWS_REGION || 'us-east-1' });
const FROM_EMAIL = process.env.SES_FROM_EMAIL || 'noreply@skillsync.ai';

export interface ApplicationEmailParams {
  to: string;
  candidateName: string;
  candidateEmail: string;
  jobTitle: string;
  company: string;
  coverLetter: string;
  resumeDownloadUrl: string;
}

export async function sendApplicationEmail(params: ApplicationEmailParams): Promise<void> {
  const { to, candidateName, candidateEmail, jobTitle, company, coverLetter, resumeDownloadUrl } = params;

  const subject = `Application for ${jobTitle} - ${candidateName}`;
  const htmlBody = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: Arial, sans-serif; max-width: 700px; margin: 0 auto; padding: 20px;">
  <h2>Job Application: ${jobTitle}</h2>
  <p><strong>From:</strong> ${candidateName} (${candidateEmail})</p>
  <hr>
  <h3>Cover Letter</h3>
  <div style="white-space: pre-wrap; line-height: 1.6;">${coverLetter}</div>
  <hr>
  <h3>Resume</h3>
  <p>
    <a href="${resumeDownloadUrl}" style="background: #0066cc; color: white; padding: 10px 20px; border-radius: 4px; text-decoration: none;">
      📄 Download Resume (PDF)
    </a>
  </p>
  <p style="color: #666; font-size: 12px; margin-top: 30px;">
    This application was submitted via SkillSync AI Job Application Agent.
  </p>
</body>
</html>
  `.trim();

  await ses.send(new SendEmailCommand({
    Source: FROM_EMAIL,
    Destination: { ToAddresses: [to] },
    ReplyToAddresses: [candidateEmail],
    Message: {
      Subject: { Data: subject, Charset: 'UTF-8' },
      Body: {
        Html: { Data: htmlBody, Charset: 'UTF-8' },
        Text: {
          Data: `Application for ${jobTitle}\nFrom: ${candidateName} (${candidateEmail})\n\n${coverLetter}\n\nResume: ${resumeDownloadUrl}`,
          Charset: 'UTF-8',
        },
      },
    },
  }));
}

export async function sendInterviewNotification(params: {
  to: string;
  candidateName: string;
  company: string;
  jobTitle: string;
  sessionId: string;
  dashboardUrl: string;
}): Promise<void> {
  const { to, candidateName, company, jobTitle, sessionId, dashboardUrl } = params;

  const subject = `🎯 Mock Interview Ready - ${company} ${jobTitle}`;
  const htmlBody = `
<!DOCTYPE html>
<html>
<body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <h1 style="color: #0066cc;">Interview Preparation Ready!</h1>
  <p>Hi ${candidateName},</p>
  <p>Great news! Your personalized mock interview for <strong>${jobTitle}</strong> at <strong>${company}</strong> is ready.</p>

  <div style="background: #f0f7ff; border-radius: 8px; padding: 20px; margin: 20px 0;">
    <h3>What's included:</h3>
    <ul>
      <li>10 tailored interview questions (behavioral + technical)</li>
      <li>Company-specific preparation tips</li>
      <li>AI-powered answer evaluation</li>
      <li>Real-time feedback and scoring</li>
    </ul>
  </div>

  <a href="${dashboardUrl}/interview/${sessionId}"
     style="background: #0066cc; color: white; padding: 14px 28px; border-radius: 6px; text-decoration: none; display: inline-block; font-size: 16px;">
    Start Mock Interview
  </a>

  <p style="color: #666; margin-top: 30px; font-size: 12px;">
    Powered by SkillSync AI Agent
  </p>
</body>
</html>
  `.trim();

  await ses.send(new SendEmailCommand({
    Source: FROM_EMAIL,
    Destination: { ToAddresses: [to] },
    Message: {
      Subject: { Data: subject, Charset: 'UTF-8' },
      Body: { Html: { Data: htmlBody, Charset: 'UTF-8' } },
    },
  }));
}

export async function sendApplicationStatusUpdate(params: {
  to: string;
  candidateName: string;
  company: string;
  jobTitle: string;
  status: string;
  nextSteps?: string;
}): Promise<void> {
  const { to, candidateName, company, jobTitle, status, nextSteps } = params;

  const statusEmoji: Record<string, string> = {
    applied: '✅',
    interview_scheduled: '📅',
    rejected: '❌',
    offer: '🎉',
    manual_required: '⚠️',
  };

  const subject = `${statusEmoji[status] || '📋'} Application Update - ${company} ${jobTitle}`;

  await ses.send(new SendEmailCommand({
    Source: FROM_EMAIL,
    Destination: { ToAddresses: [to] },
    Message: {
      Subject: { Data: subject, Charset: 'UTF-8' },
      Body: {
        Text: {
          Data: `Hi ${candidateName},\n\nApplication Status Update\nCompany: ${company}\nRole: ${jobTitle}\nStatus: ${status}\n\n${nextSteps || ''}`,
          Charset: 'UTF-8',
        },
      },
    },
  }));
}
