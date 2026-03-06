import React from 'react';
import { ResumeData, BuilderSettings, FONT_MAP } from '../../../types/resume';

interface Props {
  resume: ResumeData;
  settings: BuilderSettings;
  keywordHighlights?: string[];
}

export default function DoubleColumnTemplate({ resume, settings, keywordHighlights = [] }: Props) {
  const fontFamily = FONT_MAP[settings.font];
  const accent = settings.accentColor;

  function highlight(text: string) {
    if (!keywordHighlights.length) return text;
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
  const projectSections = resume.sections.filter(s => s.type === 'projects' && s.visible);
  const otherSections = resume.sections.filter(s =>
    s.visible &&
    !['summary', 'experience', 'education', 'skills', 'certifications', 'languages', 'projects'].includes(s.type)
  );

  return (
    <div style={{ fontFamily, display: 'flex', width: '100%', minHeight: '100%', fontSize: '9pt', lineHeight: '1.4' }}>
      {/* Left sidebar */}
      <div style={{ width: '35%', background: accent, color: '#fff', padding: '28px 20px', flexShrink: 0 }}>
        <h1 style={{ fontSize: '18pt', fontWeight: 700, marginBottom: '4px', lineHeight: '1.2' }}>{resume.name || 'Your Name'}</h1>
        {resume.jobTitle && <p style={{ fontSize: '10pt', opacity: 0.85, marginBottom: '20px' }}>{resume.jobTitle}</p>}

        {/* Contact */}
        <div style={{ marginBottom: '20px', borderTop: '1px solid rgba(255,255,255,0.3)', paddingTop: '14px' }}>
          <h3 style={{ fontSize: '8pt', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '8px', opacity: 0.7 }}>Contact</h3>
          {resume.email && <p style={{ fontSize: '8.5pt', marginBottom: '4px', wordBreak: 'break-all' }}>{resume.email}</p>}
          {resume.phone && <p style={{ fontSize: '8.5pt', marginBottom: '4px' }}>{resume.phone}</p>}
          {resume.location && <p style={{ fontSize: '8.5pt', marginBottom: '4px' }}>{resume.location}</p>}
          {resume.linkedin && <p style={{ fontSize: '8.5pt', marginBottom: '4px', wordBreak: 'break-all' }}>{resume.linkedin}</p>}
          {resume.website && <p style={{ fontSize: '8.5pt', wordBreak: 'break-all' }}>{resume.website}</p>}
        </div>

        {/* Skills */}
        {skillsSections.map(sec => (
          <div key={sec.id} style={{ marginBottom: '20px' }}>
            <h3 style={{ fontSize: '8pt', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '8px', opacity: 0.7 }}>{sec.title}</h3>
            {sec.items.map(item => (
              <div key={item.id} style={{ marginBottom: '4px' }}>
                <span style={{ fontSize: '8.5pt' }}>{item.name as string}</span>
                {item.level && <span style={{ fontSize: '7.5pt', opacity: 0.7, marginLeft: '6px' }}>· {item.level as string}</span>}
              </div>
            ))}
          </div>
        ))}

        {/* Languages */}
        {langSections.map(sec => (
          <div key={sec.id} style={{ marginBottom: '20px' }}>
            <h3 style={{ fontSize: '8pt', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '8px', opacity: 0.7 }}>{sec.title}</h3>
            {sec.items.map(item => (
              <div key={item.id} style={{ marginBottom: '4px', display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '8.5pt' }}>{item.language as string}</span>
                <span style={{ fontSize: '7.5pt', opacity: 0.7 }}>{item.proficiency as string}</span>
              </div>
            ))}
          </div>
        ))}

        {/* Certifications */}
        {certSections.map(sec => (
          <div key={sec.id} style={{ marginBottom: '20px' }}>
            <h3 style={{ fontSize: '8pt', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '8px', opacity: 0.7 }}>{sec.title}</h3>
            {sec.items.map(item => (
              <p key={item.id} style={{ fontSize: '8.5pt', marginBottom: '4px' }}>{item.text as string}</p>
            ))}
          </div>
        ))}

        {/* Other personality sections */}
        {otherSections.slice(0, 3).map(sec => (
          <div key={sec.id} style={{ marginBottom: '20px' }}>
            <h3 style={{ fontSize: '8pt', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '8px', opacity: 0.7 }}>{sec.title}</h3>
            {sec.items.slice(0, 5).map(item => (
              <p key={item.id} style={{ fontSize: '8.5pt', marginBottom: '4px', opacity: 0.9 }}>
                {(item.text || item.name || item.title) as string}
              </p>
            ))}
          </div>
        ))}
      </div>

      {/* Right main */}
      <div style={{ flex: 1, padding: '28px 24px', background: '#fff' }}>
        {/* Summary */}
        {summarySection && summarySection.items[0] && (
          <div style={{ marginBottom: '20px' }}>
            <h2 style={{ fontSize: '10pt', fontWeight: 700, color: accent, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '8px', paddingBottom: '4px', borderBottom: `2px solid ${accent}` }}>{summarySection.title}</h2>
            <p style={{ fontSize: '8.5pt', color: '#374151', lineHeight: '1.6' }}>
              {highlight(summarySection.items[0].text as string || '')}
            </p>
          </div>
        )}

        {/* Experience */}
        {experienceSections.map(sec => (
          <div key={sec.id} style={{ marginBottom: '20px' }}>
            <h2 style={{ fontSize: '10pt', fontWeight: 700, color: accent, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '8px', paddingBottom: '4px', borderBottom: `2px solid ${accent}` }}>{sec.title}</h2>
            {sec.items.map(item => (
              <div key={item.id} style={{ marginBottom: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <p style={{ fontWeight: 700, fontSize: '9.5pt', color: '#111' }}>{highlight(item.role as string || '')}</p>
                    <p style={{ fontSize: '8.5pt', color: '#555' }}>{highlight(item.company as string || '')} {item.location ? `· ${item.location}` : ''}</p>
                  </div>
                  <p style={{ fontSize: '8pt', color: '#888', whiteSpace: 'nowrap', marginLeft: '8px' }}>{item.duration as string}</p>
                </div>
                {Array.isArray(item.bullets) && (
                  <ul style={{ marginTop: '6px', paddingLeft: '16px' }}>
                    {(item.bullets as string[]).map((b, i) => (
                      <li key={i} style={{ fontSize: '8.5pt', color: '#374151', marginBottom: '3px' }}>{highlight(b)}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        ))}

        {/* Projects */}
        {projectSections.map(sec => (
          <div key={sec.id} style={{ marginBottom: '20px' }}>
            <h2 style={{ fontSize: '10pt', fontWeight: 700, color: accent, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '8px', paddingBottom: '4px', borderBottom: `2px solid ${accent}` }}>{sec.title}</h2>
            {sec.items.map(item => (
              <div key={item.id} style={{ marginBottom: '12px' }}>
                <p style={{ fontWeight: 700, fontSize: '9pt', color: '#111' }}>{highlight(item.name as string || '')}</p>
                {item.description && <p style={{ fontSize: '8.5pt', color: '#374151', marginTop: '3px' }}>{highlight(item.description as string)}</p>}
              </div>
            ))}
          </div>
        ))}

        {/* Education */}
        {educationSections.map(sec => (
          <div key={sec.id} style={{ marginBottom: '20px' }}>
            <h2 style={{ fontSize: '10pt', fontWeight: 700, color: accent, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '8px', paddingBottom: '4px', borderBottom: `2px solid ${accent}` }}>{sec.title}</h2>
            {sec.items.map(item => (
              <div key={item.id} style={{ marginBottom: '10px', display: 'flex', justifyContent: 'space-between' }}>
                <div>
                  <p style={{ fontWeight: 700, fontSize: '9pt', color: '#111' }}>{item.degree as string}</p>
                  <p style={{ fontSize: '8.5pt', color: '#555' }}>{item.institution as string}</p>
                  {item.gpa && <p style={{ fontSize: '8pt', color: '#888' }}>GPA: {item.gpa as string}</p>}
                </div>
                <p style={{ fontSize: '8pt', color: '#888', whiteSpace: 'nowrap' }}>{item.year as string}</p>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
