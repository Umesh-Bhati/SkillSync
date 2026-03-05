import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { tailorResumeForJob, applyToJob, prepareInterview, type TailorResult, type ApplicationResult } from '../api/skillsync';

export default function JobDetailPage() {
    const { jobId } = useParams<{ jobId: string }>();
    const [tailoring, setTailoring] = useState(false);
    const [tailorResult, setTailorResult] = useState<TailorResult | null>(null);
    const [applying, setApplying] = useState(false);
    const [appResult, setAppResult] = useState<ApplicationResult | null>(null);
    const [preparingInterview, setPreparingInterview] = useState(false);
    const [activeTab, setActiveTab] = useState<'tailor' | 'apply' | 'interview'>('tailor');

    async function handleTailor() {
        if (!jobId) return;
        setTailoring(true);
        try {
            const res = await tailorResumeForJob(jobId);
            setTailorResult(res);
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Tailoring failed');
        }
        setTailoring(false);
    }

    async function handleApply() {
        if (!jobId) return;
        setApplying(true);
        try {
            const res = await applyToJob(jobId);
            setAppResult(res);
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Application failed');
        }
        setApplying(false);
    }

    async function handlePrepareInterview() {
        if (!jobId) return;
        setPreparingInterview(true);
        try {
            const res = await prepareInterview(jobId);
            // Navigate to interview session
            window.location.href = `/dashboard/interviews/${res.session.sessionId}`;
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Failed to prepare interview');
            setPreparingInterview(false);
        }
    }

    const tabs = [
        { key: 'tailor' as const, label: '✏️ Tailor Resume', desc: 'Optimize your resume for this job' },
        { key: 'apply' as const, label: '📨 Auto Apply', desc: 'Let AI apply for you' },
        { key: 'interview' as const, label: '🎤 Mock Interview', desc: 'Practice interview questions' },
    ];

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-3">
                <Link to="/dashboard/jobs" className="text-gray-400 hover:text-white transition-colors">
                    ← Back to Jobs
                </Link>
            </div>

            <h1 className="text-2xl font-bold text-white">Job Actions</h1>
            <p className="text-gray-400">Use AI agents to tailor your resume, apply, or practice interviews for this job</p>

            {/* Tab Buttons */}
            <div className="flex flex-wrap gap-3">
                {tabs.map((tab) => (
                    <button
                        key={tab.key}
                        onClick={() => setActiveTab(tab.key)}
                        className={`px-5 py-3 rounded-xl font-medium transition-all duration-200 ${activeTab === tab.key
                                ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-purple-600/20'
                                : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 border border-white/10'
                            }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Tailor Resume Tab */}
            {activeTab === 'tailor' && (
                <div className="backdrop-blur-lg bg-white/5 border border-white/10 rounded-2xl p-6 space-y-6">
                    <div>
                        <h2 className="text-xl font-semibold text-white mb-2">Resume Tailoring Agent</h2>
                        <p className="text-gray-400">Our AI will analyze the job description and optimize your resume for ATS systems.</p>
                    </div>
                    <button
                        onClick={handleTailor}
                        disabled={tailoring}
                        className="px-8 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-medium disabled:opacity-70 hover:shadow-lg hover:shadow-purple-600/20 transition-all flex items-center gap-2"
                    >
                        {tailoring ? (
                            <>
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                Tailoring Resume...
                            </>
                        ) : '✏️ Tailor My Resume'}
                    </button>

                    {tailorResult && (
                        <div className="space-y-4">
                            <div className="flex items-center gap-4">
                                <div className="text-center px-6 py-4 rounded-2xl bg-gradient-to-br from-emerald-600/20 to-teal-600/20 border border-emerald-500/30">
                                    <p className="text-4xl font-bold text-emerald-400">{tailorResult.atsScore}%</p>
                                    <p className="text-xs text-gray-400 mt-1">ATS Score</p>
                                </div>
                                <div className="flex-1">
                                    <h3 className="font-semibold text-white">Keywords Added</h3>
                                    <div className="flex flex-wrap gap-2 mt-2">
                                        {tailorResult.keywordsAdded.map((kw) => (
                                            <span key={kw} className="text-xs px-2 py-1 rounded-full bg-indigo-500/20 text-indigo-400">{kw}</span>
                                        ))}
                                    </div>
                                </div>
                            </div>
                            <div>
                                <h3 className="font-semibold text-white mb-2">Changes Made</h3>
                                <ul className="space-y-1">
                                    {tailorResult.changes.map((c, i) => (
                                        <li key={i} className="text-sm text-gray-400 flex items-start gap-2">
                                            <span className="text-emerald-400 mt-0.5">✓</span> {c}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            {tailorResult.coverLetter && (
                                <div>
                                    <h3 className="font-semibold text-white mb-2">Cover Letter</h3>
                                    <div className="bg-black/30 rounded-xl p-4 text-sm text-gray-300 whitespace-pre-wrap">
                                        {tailorResult.coverLetter}
                                    </div>
                                </div>
                            )}
                            <a
                                href={tailorResult.tailoredResumeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 text-white font-medium hover:bg-emerald-700 transition-colors"
                            >
                                📄 Download Tailored Resume
                            </a>
                        </div>
                    )}
                </div>
            )}

            {/* Apply Tab */}
            {activeTab === 'apply' && (
                <div className="backdrop-blur-lg bg-white/5 border border-white/10 rounded-2xl p-6 space-y-6">
                    <div>
                        <h2 className="text-xl font-semibold text-white mb-2">Auto-Apply Agent</h2>
                        <p className="text-gray-400">Our AI will generate a tailored application and submit it on your behalf.</p>
                    </div>
                    <button
                        onClick={handleApply}
                        disabled={applying}
                        className="px-8 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-medium disabled:opacity-70 hover:shadow-lg hover:shadow-emerald-600/20 transition-all flex items-center gap-2"
                    >
                        {applying ? (
                            <>
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                Applying...
                            </>
                        ) : '📨 Auto Apply'}
                    </button>

                    {appResult && (
                        <div className={`p-5 rounded-xl border ${appResult.status === 'applied' ? 'bg-emerald-500/10 border-emerald-500/30' :
                                appResult.status === 'manual_required' ? 'bg-amber-500/10 border-amber-500/30' :
                                    'bg-red-500/10 border-red-500/30'
                            }`}>
                            <p className="font-semibold text-white">{appResult.message}</p>
                            <p className="text-sm text-gray-400 mt-1">Status: <span className="capitalize font-medium text-white">{appResult.status.replace('_', ' ')}</span></p>
                            {appResult.nextSteps && <p className="text-sm text-gray-400 mt-2">Next steps: {appResult.nextSteps}</p>}
                        </div>
                    )}
                </div>
            )}

            {/* Interview Tab */}
            {activeTab === 'interview' && (
                <div className="backdrop-blur-lg bg-white/5 border border-white/10 rounded-2xl p-6 space-y-6">
                    <div>
                        <h2 className="text-xl font-semibold text-white mb-2">Mock Interview Agent</h2>
                        <p className="text-gray-400">Practice with AI-generated interview questions tailored to this job.</p>
                    </div>
                    <button
                        onClick={handlePrepareInterview}
                        disabled={preparingInterview}
                        className="px-8 py-3 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 text-white font-medium disabled:opacity-70 hover:shadow-lg hover:shadow-amber-600/20 transition-all flex items-center gap-2"
                    >
                        {preparingInterview ? (
                            <>
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                Preparing Questions...
                            </>
                        ) : '🎤 Start Mock Interview'}
                    </button>
                </div>
            )}
        </div>
    );
}
