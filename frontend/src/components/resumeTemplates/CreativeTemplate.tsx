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

export function CreativeTemplate({ resume }: { resume: EditableResume }) {
    return (
        <div style={{ fontFamily: "'Outfit', 'system-ui', sans-serif" }} className="flex min-h-full">
            {/* Left sidebar */}
            <div className="w-48 flex-shrink-0 bg-violet-700 text-white p-6 flex flex-col gap-5">
                {/* Name in sidebar */}
                <div>
                    <h1 className="text-lg font-bold leading-tight">{resume.name}</h1>
                    <div className="w-8 h-0.5 bg-violet-300 mt-2" />
                </div>

                {/* Contact */}
                <div>
                    <h2 className="text-[9px] font-bold uppercase tracking-widest text-violet-300 mb-2">Contact</h2>
                    {resume.email && <p className="text-[10px] text-violet-100 break-all mb-1">{resume.email}</p>}
                    {resume.phone && <p className="text-[10px] text-violet-100">{resume.phone}</p>}
                </div>

                {/* Skills */}
                {resume.skills.length > 0 && (
                    <div>
                        <h2 className="text-[9px] font-bold uppercase tracking-widest text-violet-300 mb-2">Skills</h2>
                        <div className="space-y-1">
                            {resume.skills.map((skill, i) => (
                                <div key={i} className="text-[10px] text-violet-100 flex items-center gap-1.5">
                                    <span className="w-1 h-1 rounded-full bg-violet-300 flex-shrink-0" />
                                    {skill}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Education */}
                {resume.education.length > 0 && (
                    <div>
                        <h2 className="text-[9px] font-bold uppercase tracking-widest text-violet-300 mb-2">Education</h2>
                        {resume.education.map((edu, i) => (
                            <div key={i} className="mb-2 last:mb-0">
                                <p className="text-[10px] font-semibold text-white">{edu.degree}</p>
                                <p className="text-[9px] text-violet-200">{edu.institution}</p>
                                <p className="text-[9px] text-violet-300">{edu.year}</p>
                            </div>
                        ))}
                    </div>
                )}

                {/* Certifications */}
                {resume.certifications.length > 0 && (
                    <div>
                        <h2 className="text-[9px] font-bold uppercase tracking-widest text-violet-300 mb-2">Certifications</h2>
                        {resume.certifications.map((cert, i) => (
                            <p key={i} className="text-[10px] text-violet-100 mb-1">✓ {cert}</p>
                        ))}
                    </div>
                )}
            </div>

            {/* Right main content */}
            <div className="flex-1 p-7 bg-white">
                {/* Summary */}
                {resume.summary && (
                    <div className="mb-5">
                        <div className="flex items-center gap-2 mb-2">
                            <div className="w-3 h-3 rounded-sm bg-violet-600" />
                            <h2 className="text-[11px] font-bold uppercase tracking-[0.15em] text-violet-700">About Me</h2>
                        </div>
                        <p className="text-sm text-gray-700 leading-relaxed">{resume.summary}</p>
                    </div>
                )}

                {/* Experience */}
                {resume.experience.length > 0 && (
                    <div className="mb-5">
                        <div className="flex items-center gap-2 mb-3">
                            <div className="w-3 h-3 rounded-sm bg-violet-600" />
                            <h2 className="text-[11px] font-bold uppercase tracking-[0.15em] text-violet-700">Experience</h2>
                        </div>
                        {resume.experience.map((exp, i) => (
                            <div key={i} className="mb-4 last:mb-0 pl-3 border-l-2 border-violet-100">
                                <div className="flex justify-between items-baseline">
                                    <h3 className="text-sm font-bold text-gray-900">{exp.role}</h3>
                                    <span className="text-xs text-violet-500 whitespace-nowrap ml-2 font-medium">{exp.duration}</span>
                                </div>
                                <p className="text-xs text-violet-600 font-semibold mt-0.5">{exp.company}</p>
                                <ul className="mt-2 space-y-1">
                                    {exp.highlights.map((h, j) => (
                                        <li key={j} className="text-sm text-gray-700 flex items-start gap-1.5">
                                            <span className="text-violet-400 mt-0.5 flex-shrink-0">◆</span>
                                            <span>{h}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
