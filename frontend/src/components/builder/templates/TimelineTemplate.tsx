import React from 'react';
import { ResumeData, BuilderSettings, FONT_MAP } from '../../../types/resume';

interface Props {
  resume: ResumeData;
  settings: BuilderSettings;
  keywordHighlights?: string[];
}

export default function TimelineTemplate({ resume, settings, keywordHighlights = [] }: Props) {
  const fontFamily = FONT_MAP[settings.font] || "'Inter', sans-serif";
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
  const otherSections = resume.sections.filter(s =>
    s.visible && !['summary', 'experience', 'education', 'skills'].includes(s.type)
  );

  return (
    <div style={{ fontFamily, background: '#fff', color: '#1a1a1a', fontSize: '9pt', lineHeight: '1.5' }}>
      {/* Header */}
      <div style={{ padding: '24px 28px 16px', borderBottom: `3px solid ${accent}` }}>
        <h1 style={{ fontSize: '20pt', fontWeight: 800, marginBottom: '2px' }}>{resume.name || 'Your Name'}</h1>
        {resume.jobTitle && <p style={{ fontSize: '10.5pt', color: accent, fontWeight: 600, marginBottom: '8px' }}>{resume.jobTitle}</p>}
        <div style={{ display: 'flex', gap: '14px', fontSize: '8pt', color: '#64748b', flexWrap: 'wrap' }}>
          {resume.email && <span>✉ {resume.email}</span>}
          {resume.phone && <span>📱 {resume.phone}</span>}
          {resume.location && <span>📍 {resume.location}</span>}
          {resume.linkedin && <span>🔗 {resume.linkedin}</span>}
          {resume.website && <span>🌐 {resume.website}</span>}
        </div>
      </div>

      <div style={{ padding: '20px 28px' }}>
        {/* Summary */}
        {summarySection && summarySection.items[0] && (
          <div style={{ marginBottom: '20px' }}>
            <SectionTitle title={summarySection.title} accent={accent} />
            <p style={{ fontSize: '8.5pt', color: '#374151', lineHeight: '1.7' }}>
              {highlight(summarySection.items[0].text as string || '')}
            </p>
          </div>
        )}

        {/* Experience with timeline */}
        {experienceSections.map(sec => (
          <div key={sec.id} style={{ marginBottom: '20px' }}>
            <SectionTitle title={sec.title} accent={accent} />
            <div style={{ position: 'relative', paddingLeft: '20px' }}>
              {/* Vertical timeline bar */}
              <div style={{ position: 'absolute', left: '6px', top: '4px', bottom: '4px', width: '3px', background: accent, borderRadius: '2px' }} />
              {sec.items.map((item, idx) => (
                <div key={item.id} style={{ position: 'relative', marginBottom: idx < sec.items.length - 1 ? '16px' : 0 }}>
                  {/* Timeline dot */}
                  <div style={{ position: 'absolute', left: '-18px', top: '4px', width: '10px', height: '10px', borderRadius: '50%', background: accent, border: '2px solid #fff', boxShadow: `0 0 0 2px ${accent}` }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <strong style={{ fontSize: '9.5pt', color: '#111' }}>{highlight(item.role as string || '')}</strong>
                      <p style={{ fontSize: '8.5pt', color: '#555', margin: '1px 0 4px' }}>
                        {highlight(item.company as string || '')}{item.location ? ` · ${item.location}` : ''}
                      </p>
                    </div>
                    <span style={{ fontSize: '7.5pt', color: accent, fontWeight: 600, whiteSpace: 'nowrap', marginLeft: '8px', background: `${accent}15`, padding: '2px 8px', borderRadius: '8px' }}>
                      {item.duration as string}
                    </span>
                  </div>
                  {Array.isArray(item.bullets) && (
                    <ul style={{ paddingLeft: '14px', margin: 0 }}>
                      {(item.bullets as string[]).map((b, i) => (
                        <li key={i} style={{ fontSize: '8pt', color: '#374151', marginBottom: '3px' }}>{highlight(b)}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}

        {/* Skills */}
        {skillsSections.map(sec => (
          <div key={sec.id} style={{ marginBottom: '20px' }}>
            <SectionTitle title={sec.title} accent={accent} />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {sec.items.map(item => (
                <span key={item.id} style={{ fontSize: '8.5pt', background: `${accent}18`, color: accent, padding: '3px 10px', borderRadius: '12px', fontWeight: 500 }}>
                  {item.name as string}{item.level ? ` · ${item.level}` : ''}
                </span>
              ))}
            </div>
          </div>
        ))}

        {/* Education */}
        {educationSections.map(sec => (
          <div key={sec.id} style={{ marginBottom: '20px' }}>
            <SectionTitle title={sec.title} accent={accent} />
            {sec.items.map(item => (
              <div key={item.id} style={{ marginBottom: '10px', display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: '#f8fafc', borderRadius: '6px', borderLeft: `3px solid ${accent}` }}>
                <div>
                  <p style={{ fontWeight: 700, fontSize: '9pt' }}>{item.degree as string}</p>
                  <p style={{ fontSize: '8pt', color: '#64748b' }}>{item.institution as string}{item.gpa ? ` · GPA ${item.gpa}` : ''}</p>
                </div>
                <span style={{ fontSize: '8pt', color: '#94a3b8' }}>{item.year as string}</span>
              </div>
            ))}
          </div>
        ))}

        {/* Other sections */}
        {otherSections.map(sec => (
          <div key={sec.id} style={{ marginBottom: '20px' }}>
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
  );
}

function SectionTitle({ title, accent }: { title: string; accent: string }) {
  return (
    <h2 style={{ fontSize: '10pt', fontWeight: 700, color: '#1a1a1a', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '10px', paddingLeft: '10px', borderLeft: `4px solid ${accent}` }}>
      {title}
    </h2>
  );
}
