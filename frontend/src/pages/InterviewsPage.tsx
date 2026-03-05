import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { listInterviewSessions } from '../api/skillsync';

interface Session {
    sessionId: string;
    jobTitle?: string;
    company?: string;
    interviewType?: string;
    createdAt?: string;
    [key: string]: unknown;
}

export default function InterviewsPage() {
    const [sessions, setSessions] = useState<Session[]>([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        async function load() {
            try {
                const res = await listInterviewSessions();
                setSessions(res.sessions as Session[]);
            } catch { /* no sessions yet */ }
            setLoading(false);
        }
        load();
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">Mock Interviews</h1>
                    <p className="text-gray-400 mt-2">Practice with AI-generated interview questions</p>
                </div>
            </div>

            {/* How it works */}
            <div className="backdrop-blur-lg bg-gradient-to-br from-amber-600/5 to-orange-600/5 border border-amber-500/20 rounded-2xl p-6">
                <h2 className="text-lg font-semibold text-white mb-4">How it works</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[
                        { step: '1', title: 'Pick a Job', desc: 'Go to a job listing and click Mock Interview', icon: '💼' },
                        { step: '2', title: 'Answer Questions', desc: 'AI generates role-specific interview questions', icon: '💬' },
                        { step: '3', title: 'Get Feedback', desc: 'Receive detailed AI evaluation and tips', icon: '📊' },
                    ].map((s) => (
                        <div key={s.step} className="flex items-start gap-3">
                            <div className="text-2xl">{s.icon}</div>
                            <div>
                                <h3 className="font-semibold text-white text-sm">{s.title}</h3>
                                <p className="text-xs text-gray-400">{s.desc}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {sessions.length > 0 ? (
                <div className="space-y-3">
                    <h2 className="text-xl font-semibold text-white">Past Sessions</h2>
                    {sessions.map((session) => (
                        <button
                            key={session.sessionId}
                            onClick={() => navigate(`/dashboard/interviews/${session.sessionId}`)}
                            className="w-full text-left backdrop-blur-lg bg-white/5 border border-white/10 rounded-xl p-5 hover:border-amber-500/30 hover:bg-white/[0.07] transition-all duration-200 group"
                        >
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="text-lg font-semibold text-white group-hover:text-amber-400 transition-colors">
                                        {session.jobTitle || 'Interview Session'}
                                    </h3>
                                    <div className="flex items-center gap-2 mt-1">
                                        {session.company && <span className="text-sm text-gray-400">{session.company}</span>}
                                        {session.interviewType && (
                                            <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 capitalize">{session.interviewType}</span>
                                        )}
                                    </div>
                                    {session.createdAt && (
                                        <p className="text-xs text-gray-500 mt-1">{new Date(session.createdAt).toLocaleDateString()}</p>
                                    )}
                                </div>
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-600 group-hover:text-amber-400 transition-colors" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                                </svg>
                            </div>
                        </button>
                    ))}
                </div>
            ) : (
                <div className="text-center py-16 backdrop-blur-lg bg-white/5 border border-white/10 rounded-2xl">
                    <div className="text-5xl mb-4">🎤</div>
                    <h3 className="text-lg font-semibold text-white mb-2">No interview sessions yet</h3>
                    <p className="text-gray-400 mb-6">Start by finding a job, then click "Mock Interview" to practice</p>
                    <Link
                        to="/dashboard/jobs"
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 text-white font-medium hover:shadow-lg hover:shadow-amber-600/20 transition-all"
                    >
                        Find Jobs →
                    </Link>
                </div>
            )}
        </div>
    );
}
