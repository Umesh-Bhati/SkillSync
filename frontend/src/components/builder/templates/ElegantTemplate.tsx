import React from 'react';
import { ResumeData, BuilderSettings, FONT_MAP } from '../../../types/resume';

interface Props {
  resume: ResumeData;
  settings: BuilderSettings;
  keywordHighlights?: string[];
}

export default function ElegantTemplate({ resume, settings, keywordHighlights = [] }: Props) {
  const fontFamily = FONT_MAP[settings.font] || "'Playfair Display', serif";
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
  const langSections = resume.sections.filter(s => s.type === 'languages' && s.visible);
  const otherRight = resume.sections.filter(s =>
    s.visible && !['summary', 'experience', 'education', 'skills', 'certifications', 'languages'].includes(s.type)
  );

  return (
    <div style={{ fontFamily, background: '#fff', color: '#1a1a1a', fontSize: '9pt', lineHeight: '1.5' }}>
      {/* Elegant header */}
      <div style={{ padding: '32px 32px 20px', borderBottom: `1px solid #e2e8f0`, textAlign: 'center' }}>
        <h1 style={{ fontSize: '24pt', fontWeight: 700, color: accent, letterSpacing: '0.03em', marginBottom: '3px' }}>{resume.name || 'Your Name'}</h1>
        {resume.jobTitle && <p style={{ fontSize: '11pt', color: '#64748b', fontStyle: 'italic', marginBottom: '10px' }}>{resume.jobTitle}</p>}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', fontSize: '8pt', color: '#64748b', flexWrap: 'wrap' }}>
          {resume.email && <span>{resume.email}</span>}
          {resume.phone && <span>{resume.phone}</span>}
          {resume.location && <span>{resume.location}</span>}
          {resume.linkedin && <span>{resume.linkedin}</span>}
          {resume.website && <span>{resume.website}</span>}
        </div>
      </div>

      {/* Two-column body with generous whitespace */}
      <div style={{ display: 'flex', gap: '0' }}>
        {/* Left main column */}
        <div style={{ flex: '0 0 62%', padding: '24px 20px 24px 32px', borderRight: '1px solid #f1f5f9' }}>
          {summarySection && summarySection.items[0] && (
            <ElegantSection title={summarySection.title} accent={accent}>
              <p style={{ fontSize: '9pt', color: '#475569', lineHeight: '1.7', fontStyle: 'italic' }}>
                {highlight(summarySection.items[0].text as string || '')}
              </p>
            </ElegantSection>
          )}

          {experienceSections.map(sec => (
            <ElegantSection key={sec.id} title={sec.title} accent={accent}>
              {sec.items.map(item => (
                <div key={item.id} style={{ marginBottom: '18px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <strong style={{ fontSize: '10pt', color: accent }}>{highlight(item.role as string || '')}</strong>
                    <span style={{ fontSize: '8pt', color: '#94a3b8' }}>{item.duration as string}</span>
                  </div>
                  <p style={{ fontSize: '8.5pt', color: '#64748b', fontStyle: 'italic', marginBottom: '5px' }}>
                    {highlight(item.company as string || '')}{item.location ? ` — ${item.location}` : ''}
                  </p>
                  {Array.isArray(item.bullets) && (
                    <ul style={{ paddingLeft: '16px', margin: 0 }}>
                      {(item.bullets as string[]).map((b, i) => (
                        <li key={i} style={{ fontSize: '8.5pt', color: '#374151', marginBottom: '4px', lineHeight: '1.5' }}>{highlight(b)}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </ElegantSection>
          ))}

          {otherRight.map(sec => (
            <ElegantSection key={sec.id} title={sec.title} accent={accent}>
              {sec.items.map(item => (
                <p key={item.id} style={{ fontSize: '8.5pt', color: '#475569', marginBottom: '5px' }}>
                  {(item.text || item.name || item.title) as string}
                </p>
              ))}
            </ElegantSection>
          ))}
        </div>

        {/* Right sidebar */}
        <div style={{ flex: 1, padding: '24px 28px 24px 20px' }}>
          {educationSections.map(sec => (
            <ElegantSection key={sec.id} title={sec.title} accent={accent}>
              {sec.items.map(item => (
                <div key={item.id} style={{ marginBottom: '12px' }}>
                  <p style={{ fontWeight: 700, fontSize: '9pt', color: '#1a1a1a' }}>{item.degree as string}</p>
                  <p style={{ fontSize: '8pt', color: '#64748b', fontStyle: 'italic' }}>{item.institution as string}</p>
                  <p style={{ fontSize: '7.5pt', color: '#94a3b8' }}>{item.year as string}{item.gpa ? ` · GPA ${item.gpa}` : ''}</p>
                </div>
              ))}
            </ElegantSection>
          ))}

          {skillsSections.map(sec => (
            <ElegantSection key={sec.id} title={sec.title} accent={accent}>
              {sec.items.map(item => (
                <div key={item.id} style={{ marginBottom: '5px', display: 'flex', justifyContent: 'space-between', borderBottom: '1px dotted #f1f5f9', paddingBottom: '4px' }}>
                  <span style={{ fontSize: '8.5pt', color: '#374151' }}>{item.name as string}</span>
                  {item.level && <span style={{ fontSize: '7.5pt', color: accent }}>{item.level as string}</span>}
                </div>
              ))}
            </ElegantSection>
          ))}

          {langSections.map(sec => (
            <ElegantSection key={sec.id} title={sec.title} accent={accent}>
              {sec.items.map(item => (
                <div key={item.id} style={{ marginBottom: '4px', display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '8.5pt' }}>{item.language as string}</span>
                  <span style={{ fontSize: '7.5pt', color: '#94a3b8' }}>{item.proficiency as string}</span>
                </div>
              ))}
            </ElegantSection>
          ))}

          {certSections.map(sec => (
            <ElegantSection key={sec.id} title={sec.title} accent={accent}>
              {sec.items.map(item => <p key={item.id} style={{ fontSize: '8.5pt', color: '#475569', marginBottom: '4px' }}>· {item.text as string}</p>)}
            </ElegantSection>
          ))}
        </div>
      </div>
    </div>
  );
}

function ElegantSection({ title, accent, children }: { title: string; accent: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: '22px' }}>
      <h2 style={{ fontSize: '9pt', fontWeight: 700, color: accent, letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: '10px', position: 'relative', paddingBottom: '6px' }}>
        {title}
        <span style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '1px', background: `linear-gradient(to right, ${accent}, transparent)` }} />
      </h2>
      {children}
    </div>
  );
}
