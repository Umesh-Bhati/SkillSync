import React from 'react';
import { ResumeData, BuilderSettings, FONT_MAP } from '../../../types/resume';

interface Props {
  resume: ResumeData;
  settings: BuilderSettings;
  keywordHighlights?: string[];
}

export default function ModernBuilderTemplate({ resume, settings, keywordHighlights = [] }: Props) {
  const fontFamily = FONT_MAP[settings.font] || "'Montserrat', sans-serif";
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
  const projectSections = resume.sections.filter(s => s.type === 'projects' && s.visible);
  const leftSections = resume.sections.filter(s =>
    s.visible && ['certifications', 'languages', 'interests', 'strengths'].includes(s.type)
  );
  const otherSections = resume.sections.filter(s =>
    s.visible && !['summary', 'experience', 'education', 'skills', 'projects', 'certifications', 'languages', 'interests', 'strengths'].includes(s.type)
  );

  return (
    <div style={{ fontFamily, background: '#fff', color: '#1a1a1a', fontSize: '9pt' }}>
      {/* Full-width header */}
      <div style={{ background: accent, color: '#fff', padding: '24px 32px' }}>
        <h1 style={{ fontSize: '20pt', fontWeight: 800, marginBottom: '2px', letterSpacing: '-0.02em' }}>{resume.name || 'Your Name'}</h1>
        {resume.jobTitle && <p style={{ fontSize: '11pt', opacity: 0.9, marginBottom: '10px', fontWeight: 500 }}>{resume.jobTitle}</p>}
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', fontSize: '8pt', opacity: 0.85 }}>
          {resume.email && <span>✉ {resume.email}</span>}
          {resume.phone && <span>📱 {resume.phone}</span>}
          {resume.location && <span>📍 {resume.location}</span>}
          {resume.linkedin && <span>🔗 {resume.linkedin}</span>}
          {resume.website && <span>🌐 {resume.website}</span>}
        </div>
      </div>

      {/* Two-column body */}
      <div style={{ display: 'flex', lineHeight: '1.5' }}>
        {/* Left column */}
        <div style={{ width: '32%', padding: '20px 16px', background: '#f8f9fa', borderRight: '1px solid #e5e7eb' }}>
          {/* Skills */}
          {skillsSections.map(sec => (
            <div key={sec.id} style={{ marginBottom: '18px' }}>
              <SectionTitle title={sec.title} accent={accent} />
              {sec.items.map(item => (
                <div key={item.id} style={{ marginBottom: '5px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '8.5pt' }}>
                    <span>{item.name as string}</span>
                    <span style={{ color: '#888', fontSize: '7.5pt' }}>{item.level as string}</span>
                  </div>
                  {item.level && (
                    <div style={{ height: '3px', background: '#e5e7eb', borderRadius: '2px', marginTop: '2px' }}>
                      <div style={{ height: '100%', borderRadius: '2px', background: accent, width: item.level === 'Expert' ? '90%' : item.level === 'Intermediate' ? '60%' : '30%' }} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          ))}

          {/* Left sidebar extra sections */}
          {leftSections.map(sec => (
            <div key={sec.id} style={{ marginBottom: '18px' }}>
              <SectionTitle title={sec.title} accent={accent} />
              {sec.items.map(item => (
                <div key={item.id} style={{ fontSize: '8.5pt', marginBottom: '4px', display: 'flex', justifyContent: 'space-between' }}>
                  <span>{(item.language || item.text || item.name) as string}</span>
                  {item.proficiency && <span style={{ color: '#888', fontSize: '7.5pt' }}>{item.proficiency as string}</span>}
                </div>
              ))}
            </div>
          ))}

          {/* Education in left col */}
          {educationSections.map(sec => (
            <div key={sec.id} style={{ marginBottom: '18px' }}>
              <SectionTitle title={sec.title} accent={accent} />
              {sec.items.map(item => (
                <div key={item.id} style={{ marginBottom: '10px' }}>
                  <p style={{ fontWeight: 700, fontSize: '8.5pt' }}>{item.degree as string}</p>
                  <p style={{ fontSize: '8pt', color: '#555' }}>{item.institution as string}</p>
                  <p style={{ fontSize: '7.5pt', color: '#888' }}>{item.year as string}{item.gpa ? ` · GPA ${item.gpa}` : ''}</p>
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* Right column */}
        <div style={{ flex: 1, padding: '20px 20px' }}>
          {summarySection && summarySection.items[0] && (
            <div style={{ marginBottom: '18px' }}>
              <SectionTitle title={summarySection.title} accent={accent} />
              <p style={{ fontSize: '8.5pt', color: '#374151', lineHeight: '1.6' }}>
                {highlight(summarySection.items[0].text as string || '')}
              </p>
            </div>
          )}

          {experienceSections.map(sec => (
            <div key={sec.id} style={{ marginBottom: '18px' }}>
              <SectionTitle title={sec.title} accent={accent} />
              {sec.items.map(item => (
                <div key={item.id} style={{ marginBottom: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong style={{ fontSize: '9pt' }}>{highlight(item.role as string || '')}</strong>
                    <span style={{ fontSize: '7.5pt', color: '#888' }}>{item.duration as string}</span>
                  </div>
                  <p style={{ fontSize: '8pt', color: accent, fontWeight: 600, marginBottom: '4px' }}>{highlight(item.company as string || '')}{item.location ? ` · ${item.location}` : ''}</p>
                  {Array.isArray(item.bullets) && (
                    <ul style={{ paddingLeft: '14px', margin: 0 }}>
                      {(item.bullets as string[]).map((b, i) => (
                        <li key={i} style={{ fontSize: '8pt', marginBottom: '3px', color: '#374151' }}>{highlight(b)}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          ))}

          {projectSections.map(sec => (
            <div key={sec.id} style={{ marginBottom: '18px' }}>
              <SectionTitle title={sec.title} accent={accent} />
              {sec.items.map(item => (
                <div key={item.id} style={{ marginBottom: '10px' }}>
                  <strong style={{ fontSize: '9pt' }}>{highlight(item.name as string || '')}</strong>
                  {item.url && <span style={{ fontSize: '7.5pt', color: accent, marginLeft: '6px' }}>{item.url as string}</span>}
                  {item.description && <p style={{ fontSize: '8pt', color: '#555', marginTop: '2px' }}>{highlight(item.description as string)}</p>}
                </div>
              ))}
            </div>
          ))}

          {otherSections.map(sec => (
            <div key={sec.id} style={{ marginBottom: '18px' }}>
              <SectionTitle title={sec.title} accent={accent} />
              {sec.items.map(item => (
                <p key={item.id} style={{ fontSize: '8.5pt', color: '#374151', marginBottom: '4px' }}>
                  {(item.text || item.name || item.title) as string}
                </p>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SectionTitle({ title, accent }: { title: string; accent: string }) {
  return (
    <h2 style={{ fontSize: '8pt', fontWeight: 800, color: accent, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '8px', paddingBottom: '3px', borderBottom: `2px solid ${accent}` }}>
      {title}
    </h2>
  );
}
