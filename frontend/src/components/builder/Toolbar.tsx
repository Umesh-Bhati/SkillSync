import React, { useState } from 'react';
import { BuilderSettings, TEMPLATE_LABELS, FONT_LABELS, TemplateId, FontId, ResumeData } from '../../types/resume';
import { useStrengthScore } from './StrengthScore';

interface Props {
    settings: BuilderSettings;
    onChangeSettings: (settings: BuilderSettings) => void;
    resume: ResumeData;
    compareMode: boolean;
    onToggleCompare: () => void;
    hasOriginal: boolean;
    onMatchJd: (jdContext: string) => void;
    onDownloadPdf: () => void;
    onNew: () => void;
}

export default function Toolbar({
    settings,
    onChangeSettings,
    resume,
    compareMode,
    onToggleCompare,
    hasOriginal,
    onMatchJd,
    onDownloadPdf,
    onNew,
}: Props) {
    const [jdModalOpen, setJdModalOpen] = useState(false);
    const [jdText, setJdText] = useState('');

    const score = useStrengthScore(resume);

    // SVG ring logic
    const scorePercent = (score.total / 100) * 100;
    const radius = 10;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (scorePercent / 100) * circumference;
    const scoreColor = score.total < 50 ? '#ef4444' : score.total < 75 ? '#f59e0b' : '#22c55e';

    const btnStyle: React.CSSProperties = {
        background: '#1f2937', color: '#e5e7eb', border: '1px solid #374151', padding: '6px 12px', borderRadius: '6px', fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 500, transition: 'background 0.2s', outline: 'none'
    };

    const selectStyle: React.CSSProperties = {
        ...btnStyle,
        cursor: 'pointer',
        appearance: 'none',
    };

    return (
        <>
            <div style={{ height: '56px', background: '#111827', borderBottom: '1px solid #1f2937', padding: '0 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 50 }}>

                {/* Left: Branding */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <span style={{ fontSize: '18px', fontWeight: 700, color: '#60a5fa', letterSpacing: '-0.5px' }}>SkillSync</span>
                    <div style={{ width: '1px', height: '24px', background: '#374151' }} />

                    <select
                        value={settings.template}
                        onChange={e => onChangeSettings({ ...settings, template: e.target.value as TemplateId })}
                        style={selectStyle}
                    >
                        {Object.entries(TEMPLATE_LABELS).map(([id, label]) => <option key={id} value={id}>{label} Template</option>)}
                    </select>

                    <select
                        value={settings.font}
                        onChange={e => onChangeSettings({ ...settings, font: e.target.value as FontId })}
                        style={selectStyle}
                    >
                        {Object.entries(FONT_LABELS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                    </select>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: '8px' }}>
                        {['#2563eb', '#16a34a', '#d97706', '#dc2626', '#4f46e5', '#db2777', '#475569'].map(color => (
                            <button
                                key={color}
                                onClick={() => onChangeSettings({ ...settings, accentColor: color })}
                                style={{ width: '18px', height: '18px', borderRadius: '50%', background: color, border: settings.accentColor === color ? '2px solid #fff' : '2px solid transparent', cursor: 'pointer', padding: 0 }}
                                title={color}
                            />
                        ))}
                    </div>
                </div>

                {/* Right: Actions */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    {/* Match JD */}
                    <button style={btnStyle} onClick={() => setJdModalOpen(true)}>
                        🎯 Match JD
                    </button>

                    {/* Strength Score */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#1f2937', padding: '4px 12px', border: '1px solid #374151', borderRadius: '6px' }} title={`Completeness: ${score.dimensions[0].score}/25&#10;Quantification: ${score.dimensions[1].score}/25&#10;Action Verbs: ${score.dimensions[2].score}/25&#10;Content Depth: ${score.dimensions[3].score}/25`}>
                        <svg width="24" height="24" viewBox="0 0 24 24">
                            <circle cx="12" cy="12" r={radius} fill="none" stroke="#374151" strokeWidth="4" />
                            <circle cx="12" cy="12" r={radius} fill="none" stroke={scoreColor} strokeWidth="4" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset} strokeLinecap="round" transform="rotate(-90 12 12)" style={{ transition: 'stroke-dashoffset 0.5s ease-in-out' }} />
                        </svg>
                        <span style={{ color: scoreColor, fontWeight: 700, fontSize: '13px' }}>{score.total}</span>
                    </div>

                    {hasOriginal && (
                        <button style={{ ...btnStyle, background: compareMode ? '#374151' : '#1f2937' }} onClick={onToggleCompare}>
                            {compareMode ? '✕ Exit Compare' : '⇄ Before/After'}
                        </button>
                    )}

                    <button style={{ ...btnStyle, background: '#e11d48', color: '#fff', border: 'none' }} onClick={onDownloadPdf}>
                        📥 PDF
                    </button>

                    <button style={{ ...btnStyle, background: 'transparent', border: '1px dashed #4b5563' }} onClick={onNew}>
                        + New
                    </button>
                </div>
            </div>

            {jdModalOpen && (
                <>
                    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 100, backdropFilter: 'blur(2px)' }} onClick={() => setJdModalOpen(false)} />
                    <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', background: '#1f2937', padding: '24px', borderRadius: '12px', zIndex: 101, width: '500px', maxWidth: '90vw', border: '1px solid #374151', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)' }}>
                        <h3 style={{ margin: '0 0 16px', color: '#f3f4f6', fontSize: '18px' }}>Paste Job Description</h3>
                        <textarea
                            value={jdText}
                            onChange={e => setJdText(e.target.value)}
                            placeholder="Paste the full job description here..."
                            style={{ width: '100%', height: '200px', background: '#111827', border: '1px solid #374151', color: '#e5e7eb', borderRadius: '8px', padding: '12px', fontSize: '14px', resize: 'vertical', display: 'block', outline: 'none', boxSizing: 'border-box' }}
                        />
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px' }}>
                            <button style={{ ...btnStyle, background: 'transparent' }} onClick={() => setJdModalOpen(false)}>Cancel</button>
                            <button
                                style={{ ...btnStyle, background: '#2563eb', color: '#fff', border: 'none' }}
                                onClick={() => {
                                    onMatchJd(jdText);
                                    setJdModalOpen(false);
                                }}
                            >
                                Match Keywords
                            </button>
                        </div>
                    </div>
                </>
            )}
        </>
    );
}
