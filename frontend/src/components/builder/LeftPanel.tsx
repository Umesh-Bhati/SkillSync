import React, { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragStartEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ResumeData, ResumeSection, SectionType, SECTION_LABELS } from '../../types/resume';
import SectionEditor from './SectionEditor';

interface Props {
  resume: ResumeData;
  onChange: (updated: ResumeData) => void;
}

const ALL_SECTION_TYPES: SectionType[] = [
  'summary', 'experience', 'education', 'skills', 'languages',
  'certifications', 'projects', 'awards', 'achievements',
  'life_philosophy', 'books', 'interests', 'quotes',
  'my_time', 'strengths', 'volunteer', 'publications', 'courses',
];

function nanoid() {
  return Math.random().toString(36).slice(2, 10);
}

// ─── Contact header editor ───────────────────────────────────────────────────

function ContactEditor({ resume, onChange }: Props) {
  const field = (label: string, key: keyof ResumeData, placeholder: string) => (
    <div style={{ marginBottom: '6px' }}>
      <label style={{ fontSize: '11px', color: '#9ca3af', display: 'block', marginBottom: '2px' }}>{label}</label>
      <input
        value={resume[key] as string}
        onChange={e => onChange({ ...resume, [key]: e.target.value })}
        placeholder={placeholder}
        style={{ width: '100%', fontSize: '13px', padding: '6px 10px', borderRadius: '6px', border: '1px solid #374151', background: '#1f2937', color: '#f9fafb', outline: 'none', boxSizing: 'border-box' }}
      />
    </div>
  );
  return (
    <div style={{ padding: '14px 16px', borderBottom: '1px solid #1f2937' }}>
      <h3 style={{ fontSize: '12px', fontWeight: 700, color: '#d1d5db', marginBottom: '10px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>Contact Info</h3>
      {field('Full Name', 'name', 'Your full name')}
      {field('Job Title / Headline', 'jobTitle', 'e.g. Senior Software Engineer')}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        <div>{field('Email', 'email', 'you@email.com')}</div>
        <div>{field('Phone', 'phone', '+1 (555) 000-0000')}</div>
      </div>
      {field('Location', 'location', 'City, Country')}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        <div>{field('LinkedIn', 'linkedin', 'linkedin.com/in/...')}</div>
        <div>{field('Website', 'website', 'yoursite.com')}</div>
      </div>
    </div>
  );
}

// ─── Sortable section row ─────────────────────────────────────────────────────

function SortableSectionRow({ section, expanded, onToggle, onSectionChange, onVisibilityChange, onRemove }: {
  section: ResumeSection;
  expanded: boolean;
  onToggle: () => void;
  onSectionChange: (s: ResumeSection) => void;
  onVisibilityChange: (visible: boolean) => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    borderBottom: '1px solid #1a2030',
  };

  return (
    <div ref={setNodeRef} style={style}>
      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'center', padding: '10px 16px', cursor: 'pointer', background: expanded ? '#111827' : 'transparent', transition: 'background 0.15s' }}>
        {/* Drag handle */}
        <span
          {...listeners}
          {...attributes}
          style={{ cursor: 'grab', color: '#4b5563', marginRight: '8px', fontSize: '14px', flexShrink: 0 }}
          onClick={e => e.stopPropagation()}
        >
          ⠿
        </span>

        {/* Visibility toggle */}
        <button
          onClick={e => { e.stopPropagation(); onVisibilityChange(!section.visible); }}
          style={{ background: 'none', border: 'none', cursor: 'pointer', marginRight: '6px', fontSize: '12px', color: section.visible ? '#60a5fa' : '#4b5563', flexShrink: 0 }}
          title={section.visible ? 'Hide section' : 'Show section'}
        >
          {section.visible ? '👁' : '👁‍🗨'}
        </button>

        {/* Title */}
        <span onClick={onToggle} style={{ flex: 1, fontSize: '13px', fontWeight: 600, color: section.visible ? '#e5e7eb' : '#6b7280', cursor: 'pointer' }}>
          {section.title}
        </span>

        {/* Actions */}
        <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
          <button onClick={onToggle} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', fontSize: '12px', padding: '2px 4px' }}>
            {expanded ? '▲' : '▼'}
          </button>
          <button
            onClick={e => { e.stopPropagation(); onRemove(); }}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', fontSize: '12px', padding: '2px 4px' }}
            title="Remove section"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Expanded editor */}
      {expanded && (
        <div style={{ padding: '0 16px 14px', background: '#0d1117' }}>
          {/* Editable title */}
          <input
            value={section.title}
            onChange={e => onSectionChange({ ...section, title: e.target.value })}
            style={{ width: '100%', fontSize: '12px', padding: '5px 8px', borderRadius: '5px', border: '1px solid #374151', background: '#1f2937', color: '#9ca3af', outline: 'none', marginBottom: '10px', boxSizing: 'border-box' }}
            placeholder="Section heading"
          />
          <SectionEditor section={section} onChange={onSectionChange} />
        </div>
      )}
    </div>
  );
}

function SectionRowGhost({ section }: { section: ResumeSection }) {
  return (
    <div style={{ padding: '10px 16px', background: '#1d4ed8', borderRadius: '6px', opacity: 0.9, color: '#fff', fontSize: '13px', fontWeight: 600 }}>
      ⠿ {section.title}
    </div>
  );
}

// ─── Add section menu ─────────────────────────────────────────────────────────

function AddSectionMenu({ existingTypes, onAdd }: { existingTypes: SectionType[]; onAdd: (type: SectionType) => void }) {
  const [open, setOpen] = useState(false);
  const available = ALL_SECTION_TYPES.filter(t => !existingTypes.includes(t));

  return (
    <div style={{ position: 'relative', padding: '12px 16px' }}>
      <button
        onClick={() => setOpen(v => !v)}
        style={{ width: '100%', fontSize: '13px', fontWeight: 600, color: '#60a5fa', background: 'none', border: '1px dashed #374151', borderRadius: '8px', padding: '8px', cursor: 'pointer', transition: 'border-color 0.15s' }}
      >
        + Add Section
      </button>
      {open && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 39 }} onClick={() => setOpen(false)} />
          <div style={{ position: 'absolute', bottom: '100%', left: '16px', right: '16px', background: '#1e293b', borderRadius: '10px', padding: '8px', boxShadow: '0 -8px 24px rgba(0,0,0,0.4)', zIndex: 40, maxHeight: '260px', overflowY: 'auto' }}>
            {available.length === 0
              ? <p style={{ fontSize: '12px', color: '#6b7280', padding: '6px 8px' }}>All sections added</p>
              : available.map(type => (
                <button
                  key={type}
                  onClick={() => { onAdd(type); setOpen(false); }}
                  style={{ display: 'block', width: '100%', textAlign: 'left', fontSize: '13px', color: '#d1d5db', background: 'none', border: 'none', padding: '7px 10px', borderRadius: '6px', cursor: 'pointer' }}
                  onMouseEnter={e => (e.currentTarget.style.background = '#334155')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                >
                  {SECTION_LABELS[type]}
                </button>
              ))
            }
          </div>
        </>
      )}
    </div>
  );
}

// ─── LeftPanel ────────────────────────────────────────────────────────────────

export default function LeftPanel({ resume, onChange }: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(resume.sections[0]?.id ?? null);
  const [activeSection, setActiveSection] = useState<ResumeSection | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  function handleDragStart(event: DragStartEvent) {
    const sec = resume.sections.find(s => s.id === event.active.id);
    setActiveSection(sec || null);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveSection(null);
    if (!over || active.id === over.id) return;
    const oldIdx = resume.sections.findIndex(s => s.id === active.id);
    const newIdx = resume.sections.findIndex(s => s.id === over.id);
    onChange({ ...resume, sections: arrayMove(resume.sections, oldIdx, newIdx) });
  }

  function updateSection(updated: ResumeSection) {
    onChange({ ...resume, sections: resume.sections.map(s => s.id === updated.id ? updated : s) });
  }

  function removeSection(id: string) {
    onChange({ ...resume, sections: resume.sections.filter(s => s.id !== id) });
    if (expandedId === id) setExpandedId(null);
  }

  function addSection(type: SectionType) {
    const id = `${type}-${nanoid()}`;
    const newSection: ResumeSection = {
      id,
      type,
      title: SECTION_LABELS[type],
      visible: true,
      items: type === 'summary' ? [{ id: nanoid(), text: '' }] : [],
    };
    onChange({ ...resume, sections: [...resume.sections, newSection] });
    setExpandedId(id);
  }

  return (
    <div style={{ width: '380px', flexShrink: 0, background: '#0d1117', borderRight: '1px solid #1e2a3a', display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto' }}>
      <ContactEditor resume={resume} onChange={onChange} />

      <div style={{ flex: 1 }}>
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
          <SortableContext items={resume.sections.map(s => s.id)} strategy={verticalListSortingStrategy}>
            {resume.sections.map(section => (
              <SortableSectionRow
                key={section.id}
                section={section}
                expanded={expandedId === section.id}
                onToggle={() => setExpandedId(expandedId === section.id ? null : section.id)}
                onSectionChange={updateSection}
                onVisibilityChange={visible => updateSection({ ...section, visible })}
                onRemove={() => removeSection(section.id)}
              />
            ))}
          </SortableContext>
          <DragOverlay>
            {activeSection && <SectionRowGhost section={activeSection} />}
          </DragOverlay>
        </DndContext>
      </div>

      <AddSectionMenu
        existingTypes={resume.sections.map(s => s.type)}
        onAdd={addSection}
      />
    </div>
  );
}
