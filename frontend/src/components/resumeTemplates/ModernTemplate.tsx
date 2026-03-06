interface EditableResume {
    name: string;
    email: string;
    phone: string;
    summary: string;
    skills: string[];
    experience: Array<{ company: string; role: string; duration: string; highlights: string[] }>;
    education: Array<{ institution: string; degree: string; year: string }>;
    certifications: string[];
    atsScore: number;
    keywordsMatched: string[];
    changes: string[];
}

export function ModernTemplate({ resume }: { resume: EditableResume }) {
    return (
        <div style={{ fontFamily: "'Inter', 'Helvetica Neue', sans-serif", color: '#1a1a2e' }} className="flex min-h-full">
            {/* Left accent bar */}
            <div className="w-1.5 bg-indigo-600 flex-shrink-0 rounded-l" />

            <div className="flex-1 p-8 sm:p-10">
                {/* Header */}
                <div className="mb-6">
                    <h1 className="text-3xl font-bold tracking-tight text-gray-900">{resume.name}</h1>
                    <p className="text-sm text-indigo-600 mt-1 font-medium">
                        {[resume.email, resume.phone].filter(Boolean).join('  ·  ')}
                    </p>
                </div>

                {/* Summary */}
                {resume.summary && (
                    <div className="mb-5">
                        <h2 className="text-[11px] font-bold text-indigo-600 uppercase tracking-[0.15em] mb-2">Summary</h2>
                        <p className="text-sm text-gray-700 leading-relaxed">{resume.summary}</p>
                    </div>
                )}

                {/* Skills */}
                {resume.skills.length > 0 && (
                    <div className="mb-5">
                        <h2 className="text-[11px] font-bold text-indigo-600 uppercase tracking-[0.15em] mb-2">Skills</h2>
                        <div className="flex flex-wrap gap-1.5">
                            {resume.skills.map((skill, i) => (
                                <span key={i} className="text-xs px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100">
                                    {skill}
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                {/* Experience */}
                {resume.experience.length > 0 && (
                    <div className="mb-5">
                        <h2 className="text-[11px] font-bold text-indigo-600 uppercase tracking-[0.15em] mb-3">Experience</h2>
                        {resume.experience.map((exp, i) => (
                            <div key={i} className="mb-4 last:mb-0">
                                <div className="flex justify-between items-baseline">
                                    <h3 className="text-sm font-bold text-gray-900">{exp.role}</h3>
                                    <span className="text-xs text-gray-500 whitespace-nowrap ml-2">{exp.duration}</span>
                                </div>
                                <p className="text-xs text-indigo-600 font-medium mt-0.5">{exp.company}</p>
                                <ul className="mt-2 space-y-1">
                                    {exp.highlights.map((h, j) => (
                                        <li key={j} className="text-sm text-gray-700 flex items-start gap-2">
                                            <span className="text-indigo-400 mt-1 text-[8px]">▶</span>
                                            <span>{h}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>
                )}

                {/* Education */}
                {resume.education.length > 0 && (
                    <div className="mb-5">
                        <h2 className="text-[11px] font-bold text-indigo-600 uppercase tracking-[0.15em] mb-2">Education</h2>
                        {resume.education.map((edu, i) => (
                            <div key={i} className="mb-2 last:mb-0">
                                <div className="flex justify-between items-baseline">
                                    <h3 className="text-sm font-bold text-gray-900">{edu.degree}</h3>
                                    <span className="text-xs text-gray-500">{edu.year}</span>
                                </div>
                                <p className="text-xs text-gray-500">{edu.institution}</p>
                            </div>
                        ))}
                    </div>
                )}

                {/* Certifications */}
                {resume.certifications.length > 0 && (
                    <div>
                        <h2 className="text-[11px] font-bold text-indigo-600 uppercase tracking-[0.15em] mb-2">Certifications</h2>
                        <ul className="space-y-0.5">
                            {resume.certifications.map((cert, i) => (
                                <li key={i} className="text-sm text-gray-700 flex items-center gap-2">
                                    <span className="text-indigo-400">✓</span> {cert}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </div>
    );
}
