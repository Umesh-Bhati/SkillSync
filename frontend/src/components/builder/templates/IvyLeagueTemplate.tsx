import React from 'react';
import { ResumeData, BuilderSettings, FONT_MAP } from '../../../types/resume';

interface Props {
  resume: ResumeData;
  settings: BuilderSettings;
  keywordHighlights?: string[];
}

export default function IvyLeagueTemplate({ resume, settings, keywordHighlights = [] }: Props) {
  const fontFamily = FONT_MAP[settings.font] || "'Georgia', serif";
  const accent = settings.accentColor;

  function highlight(text: string) {
    if (!keywordHighlights.length || !text) return text;
    const regex = new RegExp(`(${keywordHighlights.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, i) =>
      regex.test(part) ? <mark key={i} style={{ background: '#bbf7d0', color: 'inherit', padding: '0 2px', borderRadius: '2px' }}>{part}</mark> : part
    );
  }

  const summarySection = resume.sections.find(s => s.type === 'summary' && s.visible);
  const experienceSections = resume.sections.filter(s => s.type === 'experience' && s.visible);
  const educationSections = resume.sections.filter(s => s.type === 'education' && s.visible);
  const skillsSections = resume.sections.filter(s => s.type === 'skills' && s.visible);
  const certSections = resume.sections.filter(s => s.type === 'certifications' && s.visible);
  const otherSections = resume.sections.filter(s =>
    s.visible && !['summary', 'experience', 'education', 'skills', 'certifications'].includes(s.type)
  );

  return (
    <div style={{ fontFamily, padding: '48px 56px', background: '#fff', color: '#1a1a1a', fontSize: '9.5pt', lineHeight: '1.5' }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '24px', paddingBottom: '16px', borderBottom: `3px solid ${accent}` }}>
        <h1 style={{ fontSize: '22pt', fontWeight: 700, letterSpacing: '0.05em', marginBottom: '4px' }}>{resume.name || 'Your Name'}</h1>
        {resume.jobTitle && <p style={{ fontSize: '11pt', color: '#555', marginBottom: '8px' }}>{resume.jobTitle}</p>}
        <div style={{ fontSize: '8.5pt', color: '#666', display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
          {resume.email && <span>{resume.email}</span>}
          {resume.phone && <span>{resume.phone}</span>}
          {resume.location && <span>{resume.location}</span>}
          {resume.linkedin && <span>{resume.linkedin}</span>}
          {resume.website && <span>{resume.website}</span>}
        </div>
      </div>

      {/* Summary */}
      {summarySection && summarySection.items[0] && (
        <Section title={summarySection.title} accent={accent}>
          <p style={{ fontSize: '9pt', color: '#374151', lineHeight: '1.7', textAlign: 'justify' }}>
            {highlight(summarySection.items[0].text as string || '')}
          </p>
        </Section>
      )}

      {/* Experience */}
      {experienceSections.map(sec => (
        <Section key={sec.id} title={sec.title} accent={accent}>
          {sec.items.map(item => (
            <div key={item.id} style={{ marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '2px' }}>
                <strong style={{ fontSize: '9.5pt' }}>{highlight(item.role as string || '')}</strong>
                <span style={{ fontSize: '8pt', color: '#777' }}>{item.duration as string}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                <em style={{ fontSize: '8.5pt', color: '#555' }}>{highlight(item.company as string || '')} {item.location ? `· ${item.location}` : ''}</em>
              </div>
              {Array.isArray(item.bullets) && (
                <ul style={{ paddingLeft: '18px', margin: 0 }}>
                  {(item.bullets as string[]).map((b, i) => (
                    <li key={i} style={{ fontSize: '8.5pt', marginBottom: '3px' }}>{highlight(b)}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </Section>
      ))}

      {/* Education */}
      {educationSections.map(sec => (
        <Section key={sec.id} title={sec.title} accent={accent}>
          {sec.items.map(item => (
            <div key={item.id} style={{ marginBottom: '10px', display: 'flex', justifyContent: 'space-between' }}>
              <div>
                <strong style={{ fontSize: '9pt' }}>{item.degree as string}</strong>
                <p style={{ fontSize: '8.5pt', color: '#555' }}>{item.institution as string}{item.gpa ? ` · GPA: ${item.gpa}` : ''}</p>
              </div>
              <span style={{ fontSize: '8pt', color: '#777' }}>{item.year as string}</span>
            </div>
          ))}
        </Section>
      ))}

      {/* Skills */}
      {skillsSections.map(sec => (
        <Section key={sec.id} title={sec.title} accent={accent}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {sec.items.map(item => (
              <span key={item.id} style={{ fontSize: '8.5pt', background: '#f3f4f6', padding: '3px 10px', borderRadius: '12px', color: '#374151' }}>
                {item.name as string}{item.level ? ` · ${item.level}` : ''}
              </span>
            ))}
          </div>
        </Section>
      ))}

      {/* Certifications */}
      {certSections.map(sec => (
        <Section key={sec.id} title={sec.title} accent={accent}>
          {sec.items.map(item => <p key={item.id} style={{ fontSize: '8.5pt', marginBottom: '4px' }}>· {item.text as string}</p>)}
        </Section>
      ))}

      {/* Other sections */}
      {otherSections.map(sec => (
        <Section key={sec.id} title={sec.title} accent={accent}>
          {sec.items.map(item => (
            <p key={item.id} style={{ fontSize: '8.5pt', marginBottom: '4px' }}>
              {(item.text || item.name || item.title) as string}
              {item.author ? ` — ${item.author}` : ''}
            </p>
          ))}
        </Section>
      ))}
    </div>
  );
}

function Section({ title, accent, children }: { title: string; accent: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: '20px' }}>
      <h2 style={{ fontSize: '10pt', fontWeight: 700, color: accent, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '8px', paddingBottom: '4px', borderBottom: `1px solid ${accent}` }}>
        {title}
      </h2>
      {children}
    </div>
  );
}
