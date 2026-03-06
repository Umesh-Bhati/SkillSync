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

export function ClassicTemplate({ resume }: { resume: EditableResume }) {
    return (
        <div style={{ fontFamily: "'Georgia', 'Times New Roman', serif", color: '#1a1a1a' }} className="p-8 sm:p-10">
            {/* Header — centered, formal */}
            <div className="text-center mb-5">
                <h1 className="text-2xl font-bold tracking-widest uppercase text-gray-900">{resume.name}</h1>
                <div className="mt-1 text-xs text-gray-600 tracking-wide">
                    {[resume.email, resume.phone].filter(Boolean).join('  |  ')}
                </div>
                <div className="mt-3 border-t-2 border-b border-gray-800 py-0.5" />
            </div>

            {/* Summary */}
            {resume.summary && (
                <div className="mb-5">
                    <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-700 text-center mb-2">Professional Summary</h2>
                    <p className="text-sm text-gray-700 leading-relaxed text-center italic">{resume.summary}</p>
                    <div className="border-b border-gray-300 mt-3" />
                </div>
            )}

            {/* Skills */}
            {resume.skills.length > 0 && (
                <div className="mb-5">
                    <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-700 mb-1.5">Core Competencies</h2>
                    <div className="border-b border-gray-800 mb-2" />
                    <p className="text-sm text-gray-700">{resume.skills.join(' · ')}</p>
                </div>
            )}

            {/* Experience */}
            {resume.experience.length > 0 && (
                <div className="mb-5">
                    <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-700 mb-1.5">Professional Experience</h2>
                    <div className="border-b border-gray-800 mb-3" />
                    {resume.experience.map((exp, i) => (
                        <div key={i} className="mb-4 last:mb-0">
                            <div className="flex justify-between items-baseline">
                                <h3 className="text-sm font-bold text-gray-900">{exp.role}</h3>
                                <span className="text-xs text-gray-600 whitespace-nowrap ml-2">{exp.duration}</span>
                            </div>
                            <p className="text-xs text-gray-600 italic">{exp.company}</p>
                            <ul className="mt-1.5 space-y-0.5">
                                {exp.highlights.map((h, j) => (
                                    <li key={j} className="text-sm text-gray-700 flex items-start gap-2">
                                        <span className="text-gray-500 mt-0.5 flex-shrink-0">•</span>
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
                    <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-700 mb-1.5">Education</h2>
                    <div className="border-b border-gray-800 mb-2" />
                    {resume.education.map((edu, i) => (
                        <div key={i} className="mb-2 last:mb-0 flex justify-between items-baseline">
                            <div>
                                <h3 className="text-sm font-bold text-gray-900">{edu.degree}</h3>
                                <p className="text-xs text-gray-600 italic">{edu.institution}</p>
                            </div>
                            <span className="text-xs text-gray-600 ml-2">{edu.year}</span>
                        </div>
                    ))}
                </div>
            )}

            {/* Certifications */}
            {resume.certifications.length > 0 && (
                <div>
                    <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-700 mb-1.5">Certifications</h2>
                    <div className="border-b border-gray-800 mb-2" />
                    <ul className="space-y-0.5">
                        {resume.certifications.map((cert, i) => (
                            <li key={i} className="text-sm text-gray-700">• {cert}</li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}
