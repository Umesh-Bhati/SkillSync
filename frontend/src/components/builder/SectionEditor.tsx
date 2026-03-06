import React, { useState } from 'react';
import { ResumeSection, ResumeSectionItem } from '../../types/resume';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080';

interface Props {
  section: ResumeSection;
  onChange: (updated: ResumeSection) => void;
}

function nanoid() {
  return Math.random().toString(36).slice(2, 10);
}

function updateItem(section: ResumeSection, id: string, patch: Partial<ResumeSectionItem>): ResumeSection {
  return { ...section, items: section.items.map(it => it.id === id ? { ...it, ...patch } : it) };
}

function removeItem(section: ResumeSection, id: string): ResumeSection {
  return { ...section, items: section.items.filter(it => it.id !== id) };
}

function addItem(section: ResumeSection, item: ResumeSectionItem): ResumeSection {
  return { ...section, items: [...section.items, item] };
}

// ─── Input components ─────────────────────────────────────────────────────────

function Field({ label, value, onChange, multiline = false, rows = 3 }: {
  label: string; value: string; onChange: (v: string) => void; multiline?: boolean; rows?: number;
}) {
  const base: React.CSSProperties = {
    width: '100%', fontSize: '13px', padding: '7px 10px', borderRadius: '6px',
    border: '1px solid #374151', background: '#1f2937', color: '#f9fafb',
    outline: 'none', boxSizing: 'border-box', resize: multiline ? 'vertical' : 'none',
    fontFamily: 'inherit',
  };
  return (
    <div style={{ marginBottom: '8px' }}>
      <label style={{ fontSize: '11px', color: '#9ca3af', display: 'block', marginBottom: '3px' }}>{label}</label>
      {multiline
        ? <textarea style={base} rows={rows} value={value} onChange={e => onChange(e.target.value)} />
        : <input style={base} value={value} onChange={e => onChange(e.target.value)} />
      }
    </div>
  );
}

function AddBtn({ onClick, label = '+ Add' }: { onClick: () => void; label?: string }) {
  return (
    <button onClick={onClick} style={{ fontSize: '12px', color: '#60a5fa', background: 'none', border: '1px dashed #374151', borderRadius: '6px', padding: '5px 12px', cursor: 'pointer', width: '100%', marginTop: '4px' }}>
      {label}
    </button>
  );
}

function DeleteBtn({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} style={{ fontSize: '11px', color: '#9ca3af', background: 'none', border: 'none', cursor: 'pointer', padding: '2px 6px' }} title="Remove">✕</button>
  );
}

// ─── AI Bullet Enhancer ───────────────────────────────────────────────────────

function BulletRow({ bullet, role, company, onUpdate }: {
  bullet: string; role: string; company: string; onUpdate: (v: string) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [original, setOriginal] = useState<string | null>(null);
  const [undoTimer, setUndoTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  async function enhance() {
    if (!bullet.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/enhance-bullet`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bullet, role, company }),
      });
      const data = await res.json();
      if (data.enhanced) {
        setOriginal(bullet);
        onUpdate(data.enhanced);
        const t = setTimeout(() => setOriginal(null), 5000);
        setUndoTimer(t);
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }

  function undo() {
    if (original !== null) {
      onUpdate(original);
      setOriginal(null);
      if (undoTimer) clearTimeout(undoTimer);
    }
  }

  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '4px', marginBottom: '6px' }}>
      <textarea
        value={bullet}
        onChange={e => onUpdate(e.target.value)}
        rows={2}
        style={{ flex: 1, fontSize: '12px', padding: '5px 8px', borderRadius: '6px', border: '1px solid #374151', background: '#111827', color: '#f9fafb', resize: 'vertical', fontFamily: 'inherit' }}
      />
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
        <button
          onClick={enhance}
          disabled={loading}
          style={{ fontSize: '12px', background: '#1d4ed8', color: '#fff', border: 'none', borderRadius: '4px', padding: '3px 6px', cursor: loading ? 'wait' : 'pointer', whiteSpace: 'nowrap' }}
          title="AI Enhance"
        >
          {loading ? '⏳' : '✨'}
        </button>
        {original !== null && (
          <button onClick={undo} style={{ fontSize: '10px', background: '#374151', color: '#fbbf24', border: 'none', borderRadius: '4px', padding: '2px 4px', cursor: 'pointer' }} title="Undo">↩</button>
        )}
      </div>
    </div>
  );
}

// ─── Section editors ─────────────────────────────────────────────────────────

function SummaryEditor({ section, onChange }: Props) {
  const text = (section.items[0]?.text as string) || '';
  const update = (v: string) => {
    const items = section.items.length > 0
      ? [{ ...section.items[0], text: v }]
      : [{ id: nanoid(), text: v }];
    onChange({ ...section, items });
  };
  return <Field label="Summary" value={text} onChange={update} multiline rows={5} />;
}

function ExperienceEditor({ section, onChange }: Props) {
  return (
    <div>
      {section.items.map(item => (
        <div key={item.id} style={{ border: '1px solid #374151', borderRadius: '8px', padding: '12px', marginBottom: '10px', background: '#111827' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <DeleteBtn onClick={() => onChange(removeItem(section, item.id))} />
          </div>
          <Field label="Job Title" value={item.role as string || ''} onChange={v => onChange(updateItem(section, item.id, { role: v }))} />
          <Field label="Company" value={item.company as string || ''} onChange={v => onChange(updateItem(section, item.id, { company: v }))} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <Field label="Duration" value={item.duration as string || ''} onChange={v => onChange(updateItem(section, item.id, { duration: v }))} />
            <Field label="Location" value={item.location as string || ''} onChange={v => onChange(updateItem(section, item.id, { location: v }))} />
          </div>
          <div style={{ marginTop: '6px' }}>
            <label style={{ fontSize: '11px', color: '#9ca3af', display: 'block', marginBottom: '4px' }}>Bullets (✨ = AI enhance)</label>
            {((item.bullets as string[]) || []).map((b, i) => (
              <BulletRow
                key={i}
                bullet={b}
                role={item.role as string || ''}
                company={item.company as string || ''}
                onUpdate={v => {
                  const bullets = [...((item.bullets as string[]) || [])];
                  bullets[i] = v;
                  onChange(updateItem(section, item.id, { bullets }));
                }}
              />
            ))}
            <button
              onClick={() => {
                const bullets = [...((item.bullets as string[]) || []), ''];
                onChange(updateItem(section, item.id, { bullets }));
              }}
              style={{ fontSize: '11px', color: '#60a5fa', background: 'none', border: 'none', cursor: 'pointer', padding: '2px 0' }}
            >
              + Add bullet
            </button>
          </div>
        </div>
      ))}
      <AddBtn label="+ Add Experience" onClick={() => onChange(addItem(section, { id: nanoid(), role: '', company: '', duration: '', location: '', bullets: [] }))} />
    </div>
  );
}

function EducationEditor({ section, onChange }: Props) {
  return (
    <div>
      {section.items.map(item => (
        <div key={item.id} style={{ border: '1px solid #374151', borderRadius: '8px', padding: '12px', marginBottom: '10px', background: '#111827' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <DeleteBtn onClick={() => onChange(removeItem(section, item.id))} />
          </div>
          <Field label="Degree" value={item.degree as string || ''} onChange={v => onChange(updateItem(section, item.id, { degree: v }))} />
          <Field label="Institution" value={item.institution as string || ''} onChange={v => onChange(updateItem(section, item.id, { institution: v }))} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <Field label="Year" value={item.year as string || ''} onChange={v => onChange(updateItem(section, item.id, { year: v }))} />
            <Field label="GPA (optional)" value={item.gpa as string || ''} onChange={v => onChange(updateItem(section, item.id, { gpa: v }))} />
          </div>
        </div>
      ))}
      <AddBtn label="+ Add Education" onClick={() => onChange(addItem(section, { id: nanoid(), degree: '', institution: '', year: '', gpa: '' }))} />
    </div>
  );
}

function SkillsEditor({ section, onChange }: Props) {
  const [input, setInput] = useState('');
  const addSkill = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    onChange(addItem(section, { id: nanoid(), name: trimmed, level: '' }));
    setInput('');
  };
  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '10px' }}>
        {section.items.map(item => (
          <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#1e3a5f', borderRadius: '6px', padding: '3px 8px' }}>
            <span style={{ fontSize: '12px', color: '#93c5fd' }}>{item.name as string}</span>
            <select
              value={item.level as string || ''}
              onChange={e => onChange(updateItem(section, item.id, { level: e.target.value }))}
              style={{ fontSize: '10px', background: 'transparent', border: 'none', color: '#60a5fa', cursor: 'pointer' }}
            >
              <option value="">—</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Expert">Expert</option>
            </select>
            <button onClick={() => onChange(removeItem(section, item.id))} style={{ fontSize: '10px', color: '#6b7280', background: 'none', border: 'none', cursor: 'pointer' }}>✕</button>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: '6px' }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addSkill(); } }}
          placeholder="Type skill, press Enter"
          style={{ flex: 1, fontSize: '13px', padding: '6px 10px', borderRadius: '6px', border: '1px solid #374151', background: '#1f2937', color: '#f9fafb', outline: 'none' }}
        />
        <button onClick={addSkill} style={{ fontSize: '12px', background: '#1d4ed8', color: '#fff', border: 'none', borderRadius: '6px', padding: '6px 12px', cursor: 'pointer' }}>Add</button>
      </div>
    </div>
  );
}

function LanguagesEditor({ section, onChange }: Props) {
  return (
    <div>
      {section.items.map(item => (
        <div key={item.id} style={{ display: 'flex', gap: '6px', marginBottom: '6px', alignItems: 'center' }}>
          <input
            placeholder="Language"
            value={item.language as string || ''}
            onChange={e => onChange(updateItem(section, item.id, { language: e.target.value }))}
            style={{ flex: 1, fontSize: '13px', padding: '6px 10px', borderRadius: '6px', border: '1px solid #374151', background: '#1f2937', color: '#f9fafb', outline: 'none' }}
          />
          <select
            value={item.proficiency as string || ''}
            onChange={e => onChange(updateItem(section, item.id, { proficiency: e.target.value }))}
            style={{ fontSize: '12px', padding: '6px 8px', borderRadius: '6px', border: '1px solid #374151', background: '#1f2937', color: '#f9fafb' }}
          >
            <option value="">Level</option>
            <option>Native</option>
            <option>Fluent</option>
            <option>Advanced</option>
            <option>Intermediate</option>
            <option>Basic</option>
          </select>
          <DeleteBtn onClick={() => onChange(removeItem(section, item.id))} />
        </div>
      ))}
      <AddBtn onClick={() => onChange(addItem(section, { id: nanoid(), language: '', proficiency: '' }))} />
    </div>
  );
}

function CertificationsEditor({ section, onChange }: Props) {
  return (
    <div>
      {section.items.map(item => (
        <div key={item.id} style={{ display: 'flex', gap: '6px', marginBottom: '6px', alignItems: 'center' }}>
          <input
            placeholder="Certification name"
            value={item.text as string || ''}
            onChange={e => onChange(updateItem(section, item.id, { text: e.target.value }))}
            style={{ flex: 1, fontSize: '13px', padding: '6px 10px', borderRadius: '6px', border: '1px solid #374151', background: '#1f2937', color: '#f9fafb', outline: 'none' }}
          />
          <DeleteBtn onClick={() => onChange(removeItem(section, item.id))} />
        </div>
      ))}
      <AddBtn onClick={() => onChange(addItem(section, { id: nanoid(), text: '' }))} />
    </div>
  );
}

function ProjectsEditor({ section, onChange }: Props) {
  return (
    <div>
      {section.items.map(item => (
        <div key={item.id} style={{ border: '1px solid #374151', borderRadius: '8px', padding: '12px', marginBottom: '10px', background: '#111827' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <DeleteBtn onClick={() => onChange(removeItem(section, item.id))} />
          </div>
          <Field label="Project Name" value={item.name as string || ''} onChange={v => onChange(updateItem(section, item.id, { name: v }))} />
          <Field label="URL (optional)" value={item.url as string || ''} onChange={v => onChange(updateItem(section, item.id, { url: v }))} />
          <Field label="Description" value={item.description as string || ''} onChange={v => onChange(updateItem(section, item.id, { description: v }))} multiline rows={2} />
        </div>
      ))}
      <AddBtn label="+ Add Project" onClick={() => onChange(addItem(section, { id: nanoid(), name: '', url: '', description: '' }))} />
    </div>
  );
}

function AwardsEditor({ section, onChange }: Props) {
  return (
    <div>
      {section.items.map(item => (
        <div key={item.id} style={{ border: '1px solid #374151', borderRadius: '8px', padding: '12px', marginBottom: '10px', background: '#111827' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <DeleteBtn onClick={() => onChange(removeItem(section, item.id))} />
          </div>
          <Field label="Title" value={item.title as string || ''} onChange={v => onChange(updateItem(section, item.id, { title: v }))} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <Field label="Organization" value={item.org as string || ''} onChange={v => onChange(updateItem(section, item.id, { org: v }))} />
            <Field label="Date" value={item.date as string || ''} onChange={v => onChange(updateItem(section, item.id, { date: v }))} />
          </div>
          <Field label="Description" value={item.description as string || ''} onChange={v => onChange(updateItem(section, item.id, { description: v }))} multiline />
        </div>
      ))}
      <AddBtn label="+ Add Award" onClick={() => onChange(addItem(section, { id: nanoid(), title: '', org: '', date: '', description: '' }))} />
    </div>
  );
}

function TagListEditor({ section, onChange, placeholder }: Props & { placeholder: string }) {
  const [input, setInput] = useState('');
  const addTag = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    onChange(addItem(section, { id: nanoid(), text: trimmed }));
    setInput('');
  };
  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '10px' }}>
        {section.items.map(item => (
          <span key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#374151', borderRadius: '6px', padding: '3px 8px' }}>
            <span style={{ fontSize: '12px', color: '#d1d5db' }}>{item.text as string}</span>
            <button onClick={() => onChange(removeItem(section, item.id))} style={{ fontSize: '10px', color: '#6b7280', background: 'none', border: 'none', cursor: 'pointer' }}>✕</button>
          </span>
        ))}
      </div>
      <div style={{ display: 'flex', gap: '6px' }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }}
          placeholder={placeholder}
          style={{ flex: 1, fontSize: '13px', padding: '6px 10px', borderRadius: '6px', border: '1px solid #374151', background: '#1f2937', color: '#f9fafb', outline: 'none' }}
        />
        <button onClick={addTag} style={{ fontSize: '12px', background: '#374151', color: '#d1d5db', border: 'none', borderRadius: '6px', padding: '6px 12px', cursor: 'pointer' }}>Add</button>
      </div>
    </div>
  );
}

function BooksEditor({ section, onChange }: Props) {
  return (
    <div>
      {section.items.map(item => (
        <div key={item.id} style={{ display: 'flex', gap: '6px', marginBottom: '6px', alignItems: 'center' }}>
          <input placeholder="Book title" value={item.title as string || ''} onChange={e => onChange(updateItem(section, item.id, { title: e.target.value }))}
            style={{ flex: 2, fontSize: '13px', padding: '6px 10px', borderRadius: '6px', border: '1px solid #374151', background: '#1f2937', color: '#f9fafb', outline: 'none' }} />
          <input placeholder="Author" value={item.author as string || ''} onChange={e => onChange(updateItem(section, item.id, { author: e.target.value }))}
            style={{ flex: 1, fontSize: '13px', padding: '6px 10px', borderRadius: '6px', border: '1px solid #374151', background: '#1f2937', color: '#f9fafb', outline: 'none' }} />
          <DeleteBtn onClick={() => onChange(removeItem(section, item.id))} />
        </div>
      ))}
      <AddBtn label="+ Add Book" onClick={() => onChange(addItem(section, { id: nanoid(), title: '', author: '' }))} />
    </div>
  );
}

function QuotesEditor({ section, onChange }: Props) {
  return (
    <div>
      {section.items.map(item => (
        <div key={item.id} style={{ border: '1px solid #374151', borderRadius: '8px', padding: '10px', marginBottom: '8px', background: '#111827' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <DeleteBtn onClick={() => onChange(removeItem(section, item.id))} />
          </div>
          <Field label="Quote" value={item.text as string || ''} onChange={v => onChange(updateItem(section, item.id, { text: v }))} multiline rows={2} />
          <Field label="Attribution" value={item.author as string || ''} onChange={v => onChange(updateItem(section, item.id, { author: v }))} />
        </div>
      ))}
      <AddBtn label="+ Add Quote" onClick={() => onChange(addItem(section, { id: nanoid(), text: '', author: '' }))} />
    </div>
  );
}

function MyTimeEditor({ section, onChange }: Props) {
  return (
    <div>
      {section.items.map(item => (
        <div key={item.id} style={{ display: 'flex', gap: '8px', marginBottom: '8px', alignItems: 'center' }}>
          <input
            placeholder="Hobby/Activity"
            value={item.hobby as string || ''}
            onChange={e => onChange(updateItem(section, item.id, { hobby: e.target.value }))}
            style={{ flex: 1, fontSize: '13px', padding: '6px 10px', borderRadius: '6px', border: '1px solid #374151', background: '#1f2937', color: '#f9fafb', outline: 'none' }}
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <input
              type="range" min="0" max="100" value={item.percentage as number || 0}
              onChange={e => onChange(updateItem(section, item.id, { percentage: parseInt(e.target.value) }))}
              style={{ width: '80px' }}
            />
            <span style={{ fontSize: '12px', color: '#9ca3af', minWidth: '30px' }}>{item.percentage as number || 0}%</span>
          </div>
          <DeleteBtn onClick={() => onChange(removeItem(section, item.id))} />
        </div>
      ))}
      <AddBtn label="+ Add Activity" onClick={() => onChange(addItem(section, { id: nanoid(), hobby: '', percentage: 20 }))} />
    </div>
  );
}

function VolunteerEditor({ section, onChange }: Props) {
  return (
    <div>
      {section.items.map(item => (
        <div key={item.id} style={{ border: '1px solid #374151', borderRadius: '8px', padding: '12px', marginBottom: '10px', background: '#111827' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <DeleteBtn onClick={() => onChange(removeItem(section, item.id))} />
          </div>
          <Field label="Role" value={item.role as string || ''} onChange={v => onChange(updateItem(section, item.id, { role: v }))} />
          <Field label="Organization" value={item.organization as string || ''} onChange={v => onChange(updateItem(section, item.id, { organization: v }))} />
          <Field label="Duration" value={item.duration as string || ''} onChange={v => onChange(updateItem(section, item.id, { duration: v }))} />
          <Field label="Description" value={item.description as string || ''} onChange={v => onChange(updateItem(section, item.id, { description: v }))} multiline />
        </div>
      ))}
      <AddBtn label="+ Add Volunteer Work" onClick={() => onChange(addItem(section, { id: nanoid(), role: '', organization: '', duration: '', description: '' }))} />
    </div>
  );
}

function PublicationsEditor({ section, onChange }: Props) {
  return (
    <div>
      {section.items.map(item => (
        <div key={item.id} style={{ border: '1px solid #374151', borderRadius: '8px', padding: '10px', marginBottom: '8px', background: '#111827' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <DeleteBtn onClick={() => onChange(removeItem(section, item.id))} />
          </div>
          <Field label="Title" value={item.title as string || ''} onChange={v => onChange(updateItem(section, item.id, { title: v }))} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <Field label="Publisher" value={item.publisher as string || ''} onChange={v => onChange(updateItem(section, item.id, { publisher: v }))} />
            <Field label="Year" value={item.year as string || ''} onChange={v => onChange(updateItem(section, item.id, { year: v }))} />
          </div>
        </div>
      ))}
      <AddBtn label="+ Add Publication" onClick={() => onChange(addItem(section, { id: nanoid(), title: '', publisher: '', year: '' }))} />
    </div>
  );
}

function CoursesEditor({ section, onChange }: Props) {
  return (
    <div>
      {section.items.map(item => (
        <div key={item.id} style={{ border: '1px solid #374151', borderRadius: '8px', padding: '10px', marginBottom: '8px', background: '#111827' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <DeleteBtn onClick={() => onChange(removeItem(section, item.id))} />
          </div>
          <Field label="Course Name" value={item.name as string || ''} onChange={v => onChange(updateItem(section, item.id, { name: v }))} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <Field label="Institution" value={item.institution as string || ''} onChange={v => onChange(updateItem(section, item.id, { institution: v }))} />
            <Field label="Year" value={item.year as string || ''} onChange={v => onChange(updateItem(section, item.id, { year: v }))} />
          </div>
        </div>
      ))}
      <AddBtn label="+ Add Course" onClick={() => onChange(addItem(section, { id: nanoid(), name: '', institution: '', year: '' }))} />
    </div>
  );
}

// ─── Main SectionEditor ───────────────────────────────────────────────────────

export default function SectionEditor({ section, onChange }: Props) {
  switch (section.type) {
    case 'summary':
      return <SummaryEditor section={section} onChange={onChange} />;
    case 'experience':
      return <ExperienceEditor section={section} onChange={onChange} />;
    case 'education':
      return <EducationEditor section={section} onChange={onChange} />;
    case 'skills':
      return <SkillsEditor section={section} onChange={onChange} />;
    case 'languages':
      return <LanguagesEditor section={section} onChange={onChange} />;
    case 'certifications':
      return <CertificationsEditor section={section} onChange={onChange} />;
    case 'projects':
      return <ProjectsEditor section={section} onChange={onChange} />;
    case 'awards':
    case 'achievements':
      return <AwardsEditor section={section} onChange={onChange} />;
    case 'life_philosophy':
      return <Field label="Your life philosophy" value={(section.items[0]?.text as string) || ''} onChange={v => onChange({ ...section, items: [{ id: section.items[0]?.id || nanoid(), text: v }] })} multiline rows={4} />;
    case 'books':
      return <BooksEditor section={section} onChange={onChange} />;
    case 'interests':
      return <TagListEditor section={section} onChange={onChange} placeholder="Add an interest, press Enter" />;
    case 'quotes':
      return <QuotesEditor section={section} onChange={onChange} />;
    case 'my_time':
      return <MyTimeEditor section={section} onChange={onChange} />;
    case 'strengths':
      return <TagListEditor section={section} onChange={onChange} placeholder="Add a strength, press Enter" />;
    case 'volunteer':
      return <VolunteerEditor section={section} onChange={onChange} />;
    case 'publications':
      return <PublicationsEditor section={section} onChange={onChange} />;
    case 'courses':
      return <CoursesEditor section={section} onChange={onChange} />;
    default:
      return <p style={{ color: '#6b7280', fontSize: '13px' }}>No editor for this section type.</p>;
  }
}
