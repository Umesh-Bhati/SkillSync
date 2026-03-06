import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { generateAtsResume } from '../api/skillsync';
import { ModernTemplate, ClassicTemplate, CreativeTemplate, ExecutiveTemplate } from '../components/resumeTemplates';

// ─── Editable resume state type ────────────────────────────────────────────────
type TemplateId = 'modern' | 'classic' | 'creative' | 'executive';

interface EditableResume {
    name: string;
    email: string;
    phone: string;
    summary: string;
    skills: string[];
    experience: Array<{
        company: string;
        role: string;
        duration: string;
        highlights: string[];
    }>;
    education: Array<{
        institution: string;
        degree: string;
        year: string;
    }>;
    certifications: string[];
    atsScore: number;
    keywordsMatched: string[];
    changes: string[];
}

const TEMPLATES: Array<{ id: TemplateId; label: string; desc: string; icon: string }> = [
    { id: 'modern', label: 'Modern', desc: 'Tech / Engineering', icon: '⚡' },
    { id: 'classic', label: 'Classic', desc: 'Finance / Law', icon: '🏛️' },
    { id: 'creative', label: 'Creative', desc: 'Design / Marketing', icon: '🎨' },
    { id: 'executive', label: 'Executive', desc: 'Leadership / Senior', icon: '👔' },
];

export default function AtsResumePage() {
    const [resumeFile, setResumeFile] = useState<File | null>(null);
    const [jobDescription, setJobDescription] = useState('');
    const [loading, setLoading] = useState(false);
    const [resume, setResume] = useState<EditableResume | null>(null);
    const [error, setError] = useState('');
    const [copiedNotice, setCopiedNotice] = useState(false);
    const [selectedTemplate, setSelectedTemplate] = useState<TemplateId>('classic');
    const [aiPickedTemplate, setAiPickedTemplate] = useState<TemplateId | null>(null);
    const previewRef = useRef<HTMLDivElement>(null);

    async function handleGenerate() {
        if (!resumeFile) return setError('Please upload your resume');
        if (jobDescription.trim().length < 20) return setError('Please paste a complete job description');
        setError('');
        setLoading(true);
        try {
            const res = await generateAtsResume(resumeFile, jobDescription);
            const suggested = (res.resume.suggestedTemplate as TemplateId) || 'classic';
            setAiPickedTemplate(suggested);
            setSelectedTemplate(suggested);
            setResume({
                ...res.resume,
                phone: res.resume.phone || '',
                certifications: res.resume.certifications || [],
            });
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
        }
        setLoading(false);
    }

    // ─── Resume field updaters ──────────────────────────────────────────────────
    function updateField<K extends keyof EditableResume>(key: K, value: EditableResume[K]) {
        setResume(prev => prev ? { ...prev, [key]: value } : prev);
    }

    function updateExperience(index: number, field: string, value: string | string[]) {
        setResume(prev => {
            if (!prev) return prev;
            const exp = [...prev.experience];
            exp[index] = { ...exp[index], [field]: value };
            return { ...prev, experience: exp };
        });
    }

    function addExperience() {
        setResume(prev => {
            if (!prev) return prev;
            return {
                ...prev,
                experience: [...prev.experience, { company: 'Company', role: 'Role', duration: 'Duration', highlights: ['Achievement'] }],
            };
        });
    }

    function removeExperience(index: number) {
        setResume(prev => {
            if (!prev) return prev;
            return { ...prev, experience: prev.experience.filter((_, i) => i !== index) };
        });
    }

    function updateHighlight(expIndex: number, hlIndex: number, value: string) {
        setResume(prev => {
            if (!prev) return prev;
            const exp = [...prev.experience];
            const highlights = [...exp[expIndex].highlights];
            highlights[hlIndex] = value;
            exp[expIndex] = { ...exp[expIndex], highlights };
            return { ...prev, experience: exp };
        });
    }

    function addHighlight(expIndex: number) {
        setResume(prev => {
            if (!prev) return prev;
            const exp = [...prev.experience];
            exp[expIndex] = { ...exp[expIndex], highlights: [...exp[expIndex].highlights, 'New achievement'] };
            return { ...prev, experience: exp };
        });
    }

    function removeHighlight(expIndex: number, hlIndex: number) {
        setResume(prev => {
            if (!prev) return prev;
            const exp = [...prev.experience];
            exp[expIndex] = { ...exp[expIndex], highlights: exp[expIndex].highlights.filter((_, i) => i !== hlIndex) };
            return { ...prev, experience: exp };
        });
    }

    function updateEducation(index: number, field: string, value: string) {
        setResume(prev => {
            if (!prev) return prev;
            const edu = [...prev.education];
            edu[index] = { ...edu[index], [field]: value };
            return { ...prev, education: edu };
        });
    }

    function addEducation() {
        setResume(prev => {
            if (!prev) return prev;
            return { ...prev, education: [...prev.education, { institution: 'University', degree: 'Degree', year: '2024' }] };
        });
    }

    function removeEducation(index: number) {
        setResume(prev => {
            if (!prev) return prev;
            return { ...prev, education: prev.education.filter((_, i) => i !== index) };
        });
    }

    function handleSkillsChange(value: string) {
        updateField('skills', value.split(',').map(s => s.trim()).filter(Boolean));
    }

    function handleCertsChange(value: string) {
        updateField('certifications', value.split(',').map(s => s.trim()).filter(Boolean));
    }

    function copyResumeText() {
        if (!resume) return;
        navigator.clipboard.writeText(formatResumeAsText(resume));
        setCopiedNotice(true);
        setTimeout(() => setCopiedNotice(false), 2000);
    }

    async function downloadResume() {
        if (!resume || !previewRef.current) return;
        const html2pdf = (await import('html2pdf.js')).default;
        const filename = `${resume.name.replace(/\s+/g, '_')}_ATS_Resume.pdf`;
        html2pdf()
            .set({
                margin: 0,
                filename,
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: { scale: 2, useCORS: true },
                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
            })
            .from(previewRef.current)
            .save();
    }

    // ─── Render ─────────────────────────────────────────────────────────────────
    return (
        <div className="min-h-screen bg-[#080510] text-white font-sans relative overflow-hidden">
            {/* Background */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
                <div className="absolute top-1/4 -left-32 w-[500px] h-[500px] bg-indigo-600/15 rounded-full blur-3xl" />
                <div className="absolute bottom-1/3 -right-32 w-[600px] h-[600px] bg-purple-600/15 rounded-full blur-3xl" />
            </div>

            {/* Header */}
            <header className="border-b border-white/10 backdrop-blur-md bg-black/20 sticky top-0 z-50">
                <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-3 flex justify-between items-center">
                    <Link to="/" className="flex items-center gap-2">
                        <div className="w-9 h-9 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-600/20">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" viewBox="0 0 20 20" fill="currentColor">
                                <path d="M5 3a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2H5zM5 11a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2H5zM11 5a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V5zM14 11a1 1 0 011 1v1h1a1 1 0 110 2h-1v1a1 1 0 11-2 0v-1h-1a1 1 0 110-2h1v-1a1 1 0 011-1z" />
                            </svg>
                        </div>
                        <span className="text-lg font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-purple-400">SkillSync</span>
                    </Link>
                    {resume && (
                        <div className="flex items-center gap-2">
                            <button onClick={copyResumeText} className="hidden sm:flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-gray-300 hover:bg-white/10 transition-all">
                                {copiedNotice ? '✅ Copied!' : '📋 Copy'}
                            </button>
                            <button onClick={downloadResume} className="hidden sm:flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-gray-300 hover:bg-white/10 transition-all">
                                📥 Download PDF
                            </button>
                            <button
                                onClick={() => { setResume(null); }}
                                className="px-4 py-2 rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 text-sm text-white font-medium hover:shadow-lg transition-all"
                            >
                                + New
                            </button>
                        </div>
                    )}
                </div>
            </header>

            <main className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6">
                {!resume ? (
                    /* ─── INPUT SECTION ───────────────────────────────────────────── */
                    <div className="max-w-3xl mx-auto space-y-8">
                        {/* Hero */}
                        <div className="text-center">
                            <h1 className="text-4xl sm:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white via-indigo-200 to-purple-300 mb-3">
                                ATS Resume Builder
                            </h1>
                            <p className="text-gray-400 text-lg">
                                Upload your resume + paste JD → AI builds an <span className="text-indigo-400 font-medium">ATS-optimized resume</span> → <span className="text-emerald-400 font-medium">you edit & perfect it</span>
                            </p>
                        </div>

                        {/* Steps */}
                        <div className="grid grid-cols-3 gap-3">
                            {[
                                { icon: '📄', title: 'Upload', desc: 'Your resume' },
                                { icon: '🤖', title: 'AI Generates', desc: 'ATS-optimized' },
                                { icon: '✏️', title: 'You Edit', desc: 'Human in the loop' },
                            ].map((s) => (
                                <div key={s.title} className="text-center backdrop-blur-lg bg-white/5 border border-white/10 rounded-xl p-4">
                                    <div className="text-2xl mb-1">{s.icon}</div>
                                    <h3 className="font-semibold text-white text-sm">{s.title}</h3>
                                    <p className="text-xs text-gray-500">{s.desc}</p>
                                </div>
                            ))}
                        </div>

                        {/* Upload */}
                        <div className="backdrop-blur-lg bg-white/5 border border-white/10 rounded-2xl p-6">
                            <label className="block cursor-pointer">
                                <div className={`border-2 border-dashed rounded-xl p-8 text-center transition-all hover:border-indigo-500/40 ${resumeFile ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-white/20'
                                    }`}>
                                    <input type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={(e) => { setResumeFile(e.target.files?.[0] || null); setError(''); }} />
                                    {resumeFile ? (
                                        <div className="flex items-center justify-center gap-3">
                                            <span className="text-3xl">📄</span>
                                            <div className="text-left">
                                                <p className="text-white font-medium">{resumeFile.name}</p>
                                                <p className="text-xs text-gray-400">{(resumeFile.size / 1024).toFixed(0)} KB · Click to change</p>
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                            <div className="text-4xl mb-2">📤</div>
                                            <p className="text-gray-400">Click to upload your resume</p>
                                            <p className="text-xs text-gray-600 mt-1">PDF or DOCX</p>
                                        </>
                                    )}
                                </div>
                            </label>
                        </div>

                        {/* JD */}
                        <div className="backdrop-blur-lg bg-white/5 border border-white/10 rounded-2xl p-6">
                            <h2 className="text-lg font-semibold text-white mb-3">Job Description</h2>
                            <textarea
                                value={jobDescription}
                                onChange={(e) => { setJobDescription(e.target.value); setError(''); }}
                                placeholder="Paste the full job description here..."
                                rows={8}
                                className="w-full bg-black/30 border border-white/10 rounded-xl p-4 text-gray-300 placeholder:text-gray-600 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 transition-all resize-none"
                            />
                        </div>

                        {error && <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">{error}</div>}

                        <button
                            onClick={handleGenerate}
                            disabled={loading || !resumeFile || jobDescription.length < 20}
                            className="w-full py-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-lg font-semibold disabled:opacity-50 hover:shadow-xl hover:shadow-purple-600/20 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-3"
                        >
                            {loading ? (
                                <>
                                    <div className="w-6 h-6 border-[3px] border-white/30 border-t-white rounded-full animate-spin" />
                                    <span>AI is crafting your resume...</span>
                                </>
                            ) : (
                                <><span className="text-xl">✨</span> Generate ATS Resume</>
                            )}
                        </button>
                    </div>
                ) : (
                    /* ─── EDITOR + PREVIEW ────────────────────────────────────────── */
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                        {/* LEFT: Editor Panel */}
                        <div className="space-y-4 order-2 xl:order-1">
                            <div className="flex items-center justify-between">
                                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                                    ✏️ Editor
                                    <span className="text-xs font-normal text-gray-500">click any field to edit</span>
                                </h2>
                            </div>

                            {/* ATS Score & Keywords */}
                            <div className="backdrop-blur-lg bg-white/5 border border-white/10 rounded-xl p-4">
                                <div className="flex items-center gap-4">
                                    <div className={`w-16 h-16 rounded-xl flex items-center justify-center text-2xl font-bold ${resume.atsScore >= 80 ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' :
                                        resume.atsScore >= 60 ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30' :
                                            'bg-red-500/15 text-red-400 border border-red-500/30'
                                        }`}>{resume.atsScore}%</div>
                                    <div className="flex-1">
                                        <p className="text-sm font-medium text-white">ATS Match Score</p>
                                        <div className="flex flex-wrap gap-1 mt-1">
                                            {resume.keywordsMatched.slice(0, 8).map((kw) => (
                                                <span key={kw} className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400">{kw}</span>
                                            ))}
                                            {resume.keywordsMatched.length > 8 && (
                                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-gray-400">+{resume.keywordsMatched.length - 8}</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Name & Contact */}
                            <EditorSection title="Contact">
                                <EditorField label="Full Name" value={resume.name} onChange={(v) => updateField('name', v)} />
                                <div className="grid grid-cols-2 gap-3">
                                    <EditorField label="Email" value={resume.email} onChange={(v) => updateField('email', v)} />
                                    <EditorField label="Phone" value={resume.phone} onChange={(v) => updateField('phone', v)} />
                                </div>
                            </EditorSection>

                            {/* Summary */}
                            <EditorSection title="Professional Summary">
                                <textarea
                                    value={resume.summary}
                                    onChange={(e) => updateField('summary', e.target.value)}
                                    rows={4}
                                    className="w-full bg-black/30 border border-white/10 rounded-lg p-3 text-sm text-gray-300 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 transition-all resize-none"
                                />
                            </EditorSection>

                            {/* Skills */}
                            <EditorSection title="Skills">
                                <textarea
                                    value={resume.skills.join(', ')}
                                    onChange={(e) => handleSkillsChange(e.target.value)}
                                    rows={2}
                                    placeholder="Comma-separated skills"
                                    className="w-full bg-black/30 border border-white/10 rounded-lg p-3 text-sm text-gray-300 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 transition-all resize-none"
                                />
                                <p className="text-[10px] text-gray-600">Separate skills with commas</p>
                            </EditorSection>

                            {/* Experience */}
                            <EditorSection
                                title="Experience"
                                action={<button onClick={addExperience} className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">+ Add</button>}
                            >
                                {resume.experience.map((exp, i) => (
                                    <div key={i} className="bg-black/20 border border-white/5 rounded-lg p-3 space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs text-gray-500">Experience {i + 1}</span>
                                            {resume.experience.length > 1 && (
                                                <button onClick={() => removeExperience(i)} className="text-xs text-red-400/60 hover:text-red-400 transition-colors">Remove</button>
                                            )}
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                            <input value={exp.role} onChange={(e) => updateExperience(i, 'role', e.target.value)} className="bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:border-indigo-500 transition-all" placeholder="Role" />
                                            <input value={exp.company} onChange={(e) => updateExperience(i, 'company', e.target.value)} className="bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:border-indigo-500 transition-all" placeholder="Company" />
                                        </div>
                                        <input value={exp.duration} onChange={(e) => updateExperience(i, 'duration', e.target.value)} className="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-gray-400 focus:border-indigo-500 transition-all" placeholder="Duration" />

                                        <div className="space-y-1">
                                            <div className="flex items-center justify-between">
                                                <span className="text-[10px] text-gray-500 uppercase tracking-wider">Bullet Points</span>
                                                <button onClick={() => addHighlight(i)} className="text-[10px] text-indigo-400 hover:text-indigo-300">+ Add bullet</button>
                                            </div>
                                            {exp.highlights.map((h, j) => (
                                                <div key={j} className="flex items-start gap-1">
                                                    <span className="text-indigo-400/50 mt-2 text-xs">•</span>
                                                    <textarea
                                                        value={h}
                                                        onChange={(e) => updateHighlight(i, j, e.target.value)}
                                                        rows={2}
                                                        className="flex-1 bg-black/30 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-gray-300 focus:border-indigo-500 transition-all resize-none"
                                                    />
                                                    {exp.highlights.length > 1 && (
                                                        <button onClick={() => removeHighlight(i, j)} className="text-red-400/40 hover:text-red-400 text-xs mt-1">✕</button>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </EditorSection>

                            {/* Education */}
                            <EditorSection
                                title="Education"
                                action={<button onClick={addEducation} className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">+ Add</button>}
                            >
                                {resume.education.map((edu, i) => (
                                    <div key={i} className="bg-black/20 border border-white/5 rounded-lg p-3 space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs text-gray-500">Education {i + 1}</span>
                                            {resume.education.length > 1 && (
                                                <button onClick={() => removeEducation(i)} className="text-xs text-red-400/60 hover:text-red-400 transition-colors">Remove</button>
                                            )}
                                        </div>
                                        <input value={edu.degree} onChange={(e) => updateEducation(i, 'degree', e.target.value)} className="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:border-indigo-500 transition-all" placeholder="Degree" />
                                        <div className="grid grid-cols-2 gap-2">
                                            <input value={edu.institution} onChange={(e) => updateEducation(i, 'institution', e.target.value)} className="bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-gray-300 focus:border-indigo-500 transition-all" placeholder="Institution" />
                                            <input value={edu.year} onChange={(e) => updateEducation(i, 'year', e.target.value)} className="bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-gray-300 focus:border-indigo-500 transition-all" placeholder="Year" />
                                        </div>
                                    </div>
                                ))}
                            </EditorSection>

                            {/* Certifications */}
                            <EditorSection title="Certifications">
                                <textarea
                                    value={resume.certifications.join(', ')}
                                    onChange={(e) => handleCertsChange(e.target.value)}
                                    rows={2}
                                    placeholder="Comma-separated certifications"
                                    className="w-full bg-black/30 border border-white/10 rounded-lg p-3 text-sm text-gray-300 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 transition-all resize-none"
                                />
                            </EditorSection>
                        </div>

                        {/* RIGHT: Live Preview */}
                        <div className="order-1 xl:order-2">
                            <div className="sticky top-16">
                                <div className="flex items-center justify-between mb-3">
                                    <h2 className="text-lg font-bold text-white flex items-center gap-2">
                                        👁 Live Preview
                                    </h2>
                                    <div className="flex items-center gap-2">
                                        <button onClick={copyResumeText} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-gray-400 hover:text-white hover:bg-white/10 transition-all">
                                            {copiedNotice ? '✅ Copied!' : '📋 Copy'}
                                        </button>
                                        <button onClick={downloadResume} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-gray-400 hover:text-white hover:bg-white/10 transition-all">
                                            📥 Download PDF
                                        </button>
                                    </div>
                                </div>

                                {/* Template Picker */}
                                <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
                                    {TEMPLATES.map((t) => (
                                        <button
                                            key={t.id}
                                            onClick={() => setSelectedTemplate(t.id)}
                                            className={`flex-shrink-0 flex flex-col items-start gap-0.5 px-3 py-2 rounded-xl border transition-all text-left ${
                                                selectedTemplate === t.id
                                                    ? 'border-indigo-500 bg-indigo-500/10 text-white'
                                                    : 'border-white/10 bg-white/5 text-gray-400 hover:border-white/20 hover:text-white'
                                            }`}
                                        >
                                            <div className="flex items-center gap-1.5">
                                                <span className="text-sm">{t.icon}</span>
                                                <span className="text-xs font-semibold">{t.label}</span>
                                                {aiPickedTemplate === t.id && (
                                                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-600 text-white font-bold">AI Pick</span>
                                                )}
                                            </div>
                                            <span className="text-[10px] text-gray-500">{t.desc}</span>
                                        </button>
                                    ))}
                                </div>

                                {/* Resume Preview (paper-like) */}
                                <div
                                    ref={previewRef}
                                    className="bg-white text-gray-900 rounded-lg shadow-2xl shadow-black/50 max-h-[80vh] overflow-y-auto"
                                >
                                    {selectedTemplate === 'modern' && <ModernTemplate resume={resume} />}
                                    {selectedTemplate === 'classic' && <ClassicTemplate resume={resume} />}
                                    {selectedTemplate === 'creative' && <CreativeTemplate resume={resume} />}
                                    {selectedTemplate === 'executive' && <ExecutiveTemplate resume={resume} />}
                                </div>

                                {/* Changes */}
                                {resume.changes.length > 0 && (
                                    <details className="mt-4">
                                        <summary className="cursor-pointer text-xs text-gray-500 hover:text-gray-300 transition-colors">
                                            {resume.changes.length} changes made by AI ▾
                                        </summary>
                                        <ul className="mt-2 space-y-1 bg-white/5 border border-white/10 rounded-lg p-3">
                                            {resume.changes.map((c, i) => (
                                                <li key={i} className="text-xs text-gray-400 flex items-start gap-1.5">
                                                    <span className="text-indigo-400">✓</span> {c}
                                                </li>
                                            ))}
                                        </ul>
                                    </details>
                                )}
                            </div>
                        </div>

                        {/* Mobile action buttons */}
                        <div className="xl:hidden fixed bottom-0 left-0 right-0 bg-black/80 backdrop-blur-md border-t border-white/10 p-3 flex gap-2 z-40">
                            <button onClick={copyResumeText} className="flex-1 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm font-medium flex items-center justify-center gap-2">
                                {copiedNotice ? '✅ Copied!' : '📋 Copy'}
                            </button>
                            <button onClick={downloadResume} className="flex-1 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-medium flex items-center justify-center gap-2">
                                📥 Download PDF
                            </button>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}

// ─── Reusable Editor Components ────────────────────────────────────────────────

function EditorSection({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
    return (
        <div className="backdrop-blur-lg bg-white/5 border border-white/10 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-indigo-400 uppercase tracking-wider">{title}</h3>
                {action}
            </div>
            {children}
        </div>
    );
}

function EditorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
    return (
        <div>
            <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">{label}</label>
            <input
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 transition-all"
            />
        </div>
    );
}

// ─── Format resume as plain text ───────────────────────────────────────────────

function formatResumeAsText(r: EditableResume): string {
    const lines: string[] = [];
    lines.push(r.name.toUpperCase());
    lines.push([r.email, r.phone].filter(Boolean).join(' | '));
    lines.push('');
    if (r.summary) {
        lines.push('PROFESSIONAL SUMMARY');
        lines.push('─'.repeat(50));
        lines.push(r.summary);
        lines.push('');
    }
    if (r.skills.length) {
        lines.push('SKILLS');
        lines.push('─'.repeat(50));
        lines.push(r.skills.join(', '));
        lines.push('');
    }
    if (r.experience.length) {
        lines.push('EXPERIENCE');
        lines.push('─'.repeat(50));
        for (const exp of r.experience) {
            lines.push(`${exp.role} | ${exp.company} | ${exp.duration}`);
            for (const h of exp.highlights) lines.push(`  • ${h}`);
            lines.push('');
        }
    }
    if (r.education.length) {
        lines.push('EDUCATION');
        lines.push('─'.repeat(50));
        for (const edu of r.education) lines.push(`${edu.degree} — ${edu.institution} (${edu.year})`);
        lines.push('');
    }
    if (r.certifications.length) {
        lines.push('CERTIFICATIONS');
        lines.push('─'.repeat(50));
        for (const c of r.certifications) lines.push(`• ${c}`);
    }
    return lines.join('\n');
}
