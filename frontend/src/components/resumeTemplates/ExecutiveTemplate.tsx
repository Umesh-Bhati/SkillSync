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

export function ExecutiveTemplate({ resume }: { resume: EditableResume }) {
    return (
        <div style={{ fontFamily: "'Georgia', 'Palatino', serif", color: '#0d1117' }} className="p-8 sm:p-10">
            {/* Header — bold, commanding */}
            <div className="mb-6">
                <h1 className="text-4xl font-black tracking-tight text-gray-900 uppercase">{resume.name}</h1>
                <div className="flex items-center gap-3 mt-2">
                    <div className="h-[3px] w-12 bg-gray-900" />
                    <p className="text-xs font-semibold tracking-widest text-gray-500 uppercase">
                        {[resume.email, resume.phone].filter(Boolean).join('   |   ')}
                    </p>
                </div>
            </div>

            {/* Summary */}
            {resume.summary && (
                <div className="mb-5 bg-gray-50 border-l-4 border-gray-900 pl-4 py-3">
                    <p className="text-sm text-gray-800 leading-relaxed font-medium">{resume.summary}</p>
                </div>
            )}

            {/* Skills — compact chips */}
            {resume.skills.length > 0 && (
                <div className="mb-5">
                    <div className="flex items-center gap-2 mb-2">
                        <h2 className="text-[11px] font-black uppercase tracking-[0.2em] text-gray-900">Areas of Expertise</h2>
                        <div className="flex-1 h-px bg-gray-900" />
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {resume.skills.map((skill, i) => (
                            <span key={i} className="text-xs font-semibold px-3 py-1 bg-gray-900 text-white">
                                {skill}
                            </span>
                        ))}
                    </div>
                </div>
            )}

            {/* Experience */}
            {resume.experience.length > 0 && (
                <div className="mb-5">
                    <div className="flex items-center gap-2 mb-3">
                        <h2 className="text-[11px] font-black uppercase tracking-[0.2em] text-gray-900">Leadership Experience</h2>
                        <div className="flex-1 h-px bg-gray-900" />
                    </div>
                    {resume.experience.map((exp, i) => (
                        <div key={i} className="mb-5 last:mb-0">
                            <div className="flex justify-between items-start">
                                <div>
                                    <h3 className="text-base font-black text-gray-900 uppercase tracking-wide">{exp.role}</h3>
                                    <p className="text-sm font-bold text-gray-600">{exp.company}</p>
                                </div>
                                <span className="text-xs font-semibold text-gray-500 whitespace-nowrap bg-gray-100 px-2 py-1 ml-4">{exp.duration}</span>
                            </div>
                            <ul className="mt-2 space-y-1.5">
                                {exp.highlights.map((h, j) => (
                                    <li key={j} className="text-sm text-gray-800 flex items-start gap-2">
                                        <span className="text-gray-900 font-black mt-0.5 flex-shrink-0">—</span>
                                        <span>{h}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            )}

            {/* Education + Certifications — side by side if both present */}
            <div className={`grid gap-5 ${resume.certifications.length > 0 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {resume.education.length > 0 && (
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <h2 className="text-[11px] font-black uppercase tracking-[0.2em] text-gray-900">Education</h2>
                            <div className="flex-1 h-px bg-gray-900" />
                        </div>
                        {resume.education.map((edu, i) => (
                            <div key={i} className="mb-2 last:mb-0">
                                <h3 className="text-sm font-bold text-gray-900">{edu.degree}</h3>
                                <p className="text-xs text-gray-600">{edu.institution} · {edu.year}</p>
                            </div>
                        ))}
                    </div>
                )}
                {resume.certifications.length > 0 && (
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <h2 className="text-[11px] font-black uppercase tracking-[0.2em] text-gray-900">Certifications</h2>
                            <div className="flex-1 h-px bg-gray-900" />
                        </div>
                        <ul className="space-y-1">
                            {resume.certifications.map((cert, i) => (
                                <li key={i} className="text-sm text-gray-800 font-medium">▸ {cert}</li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </div>
    );
}
