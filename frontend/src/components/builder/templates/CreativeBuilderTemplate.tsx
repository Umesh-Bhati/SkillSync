import React from 'react';
import { ResumeData, BuilderSettings, FONT_MAP } from '../../../types/resume';

interface Props {
  resume: ResumeData;
  settings: BuilderSettings;
  keywordHighlights?: string[];
}

export default function CreativeBuilderTemplate({ resume, settings, keywordHighlights = [] }: Props) {
  const fontFamily = FONT_MAP[settings.font] || "'Lato', sans-serif";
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
  const personalitySections = resume.sections.filter(s =>
    s.visible && ['life_philosophy', 'books', 'interests', 'quotes', 'my_time', 'strengths'].includes(s.type)
  );
  const rightSections = resume.sections.filter(s =>
    s.visible && !['summary', 'experience', 'education', 'skills', 'life_philosophy', 'books', 'interests', 'quotes', 'my_time', 'strengths'].includes(s.type)
  );

  const darkenColor = (hex: string) => {
    const num = parseInt(hex.replace('#', ''), 16);
    const r = Math.max(0, (num >> 16) - 40);
    const g = Math.max(0, ((num >> 8) & 0xff) - 40);
    const b = Math.max(0, (num & 0xff) - 40);
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  };

  return (
    <div style={{ fontFamily, display: 'flex', width: '100%', minHeight: '100%', fontSize: '9pt', lineHeight: '1.4' }}>
      {/* Full-height left panel */}
      <div style={{ width: '38%', background: accent, color: '#fff', padding: '0', flexShrink: 0, display: 'flex', flexDirection: 'column' }}>
        {/* Photo slot */}
        <div style={{ background: darkenColor(accent), padding: '28px 20px', textAlign: 'center' }}>
          <div style={{ width: '72px', height: '72px', borderRadius: '50%', background: 'rgba(255,255,255,0.2)', border: '3px solid rgba(255,255,255,0.6)', margin: '0 auto 12px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24pt', color: 'rgba(255,255,255,0.5)' }}>
            👤
          </div>
          <h1 style={{ fontSize: '14pt', fontWeight: 800, marginBottom: '2px', lineHeight: 1.2 }}>{resume.name || 'Your Name'}</h1>
          {resume.jobTitle && <p style={{ fontSize: '9pt', opacity: 0.85 }}>{resume.jobTitle}</p>}
        </div>

        <div style={{ padding: '20px', flex: 1 }}>
          {/* Contact */}
          <div style={{ marginBottom: '18px' }}>
            <h3 style={{ fontSize: '7.5pt', fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '8px', opacity: 0.7 }}>Contact</h3>
            {resume.email && <p style={{ fontSize: '8pt', marginBottom: '4px', wordBreak: 'break-all' }}>✉ {resume.email}</p>}
            {resume.phone && <p style={{ fontSize: '8pt', marginBottom: '4px' }}>📱 {resume.phone}</p>}
            {resume.location && <p style={{ fontSize: '8pt', marginBottom: '4px' }}>📍 {resume.location}</p>}
            {resume.linkedin && <p style={{ fontSize: '8pt', marginBottom: '4px', wordBreak: 'break-all' }}>🔗 {resume.linkedin}</p>}
          </div>

          {/* Skills */}
          {skillsSections.map(sec => (
            <div key={sec.id} style={{ marginBottom: '18px' }}>
              <h3 style={{ fontSize: '7.5pt', fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '8px', opacity: 0.7 }}>{sec.title}</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                {sec.items.map(item => (
                  <span key={item.id} style={{ fontSize: '7.5pt', background: 'rgba(255,255,255,0.2)', padding: '2px 8px', borderRadius: '10px' }}>
                    {item.name as string}
                  </span>
                ))}
              </div>
            </div>
          ))}

          {/* Personality sections */}
          {personalitySections.map(sec => (
            <div key={sec.id} style={{ marginBottom: '18px' }}>
              <h3 style={{ fontSize: '7.5pt', fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '8px', opacity: 0.7 }}>{sec.title}</h3>
              {sec.items.slice(0, 4).map(item => {
                if (sec.type === 'my_time') {
                  return (
                    <div key={item.id} style={{ marginBottom: '6px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '8pt', marginBottom: '2px' }}>
                        <span>{item.hobby as string}</span>
                        <span style={{ opacity: 0.7 }}>{item.percentage as number}%</span>
                      </div>
                      <div style={{ height: '3px', background: 'rgba(255,255,255,0.3)', borderRadius: '2px' }}>
                        <div style={{ height: '100%', background: '#fff', borderRadius: '2px', width: `${item.percentage as number}%` }} />
                      </div>
                    </div>
                  );
                }
                return (
                  <p key={item.id} style={{ fontSize: '8pt', marginBottom: '4px', opacity: 0.9 }}>
                    {sec.type === 'quotes' ? `"${item.text}"` : (item.text || item.name || item.title) as string}
                    {item.author ? ` — ${item.author}` : ''}
                  </p>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Right content */}
      <div style={{ flex: 1, padding: '24px 22px', background: '#fff' }}>
        {summarySection && summarySection.items[0] && (
          <Section title={summarySection.title} accent={accent}>
            <p style={{ fontSize: '8.5pt', color: '#374151', lineHeight: '1.6' }}>
              {highlight(summarySection.items[0].text as string || '')}
            </p>
          </Section>
        )}

        {experienceSections.map(sec => (
          <Section key={sec.id} title={sec.title} accent={accent}>
            {sec.items.map(item => (
              <div key={item.id} style={{ marginBottom: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <strong style={{ fontSize: '9pt', color: '#111' }}>{highlight(item.role as string || '')}</strong>
                  <span style={{ fontSize: '7.5pt', color: '#888' }}>{item.duration as string}</span>
                </div>
                <p style={{ fontSize: '8pt', color: accent, fontWeight: 600, marginBottom: '4px' }}>{highlight(item.company as string || '')}</p>
                {Array.isArray(item.bullets) && (
                  <ul style={{ paddingLeft: '14px', margin: 0 }}>
                    {(item.bullets as string[]).map((b, i) => (
                      <li key={i} style={{ fontSize: '8pt', marginBottom: '3px', color: '#374151' }}>{highlight(b)}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </Section>
        ))}

        {educationSections.map(sec => (
          <Section key={sec.id} title={sec.title} accent={accent}>
            {sec.items.map(item => (
              <div key={item.id} style={{ marginBottom: '8px', display: 'flex', justifyContent: 'space-between' }}>
                <div>
                  <strong style={{ fontSize: '9pt' }}>{item.degree as string}</strong>
                  <p style={{ fontSize: '8pt', color: '#555' }}>{item.institution as string}</p>
                </div>
                <span style={{ fontSize: '7.5pt', color: '#888' }}>{item.year as string}</span>
              </div>
            ))}
          </Section>
        ))}

        {rightSections.map(sec => (
          <Section key={sec.id} title={sec.title} accent={accent}>
            {sec.items.map(item => (
              <p key={item.id} style={{ fontSize: '8.5pt', color: '#374151', marginBottom: '4px' }}>
                {(item.text || item.name || item.title) as string}
              </p>
            ))}
          </Section>
        ))}
      </div>
    </div>
  );
}

function Section({ title, accent, children }: { title: string; accent: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: '18px' }}>
      <h2 style={{ fontSize: '9pt', fontWeight: 800, color: accent, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '8px', paddingBottom: '3px', borderBottom: `2px solid ${accent}` }}>
        {title}
      </h2>
      {children}
    </div>
  );
}
