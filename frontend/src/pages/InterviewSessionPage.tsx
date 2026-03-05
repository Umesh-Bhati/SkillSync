import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getInterviewSession, submitInterviewAnswer, getInterviewSummary, type AnswerEvaluation, type InterviewSummary } from '../api/skillsync';

interface Question {
    questionId: string;
    type: string;
    difficulty: string;
    question: string;
    timeLimit?: number;
}

export default function InterviewSessionPage() {
    const { sessionId } = useParams<{ sessionId: string }>();
    const [questions, setQuestions] = useState<Question[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [answer, setAnswer] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [evaluations, setEvaluations] = useState<Record<string, AnswerEvaluation>>({});
    const [summary, setSummary] = useState<InterviewSummary | null>(null);
    const [loadingSummary, setLoadingSummary] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function load() {
            if (!sessionId) return;
            try {
                const res = await getInterviewSession(sessionId);
                setQuestions((res.session as Record<string, unknown>).questions as Question[] || []);
            } catch { /* session not found */ }
            setLoading(false);
        }
        load();
    }, [sessionId]);

    async function handleSubmit() {
        if (!sessionId || !answer.trim()) return;
        const q = questions[currentIndex];
        setSubmitting(true);
        try {
            const res = await submitInterviewAnswer(sessionId, q.questionId, answer);
            setEvaluations(prev => ({ ...prev, [q.questionId]: res.evaluation }));
            setAnswer('');
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Submission failed');
        }
        setSubmitting(false);
    }

    async function handleFinish() {
        if (!sessionId) return;
        setLoadingSummary(true);
        try {
            const res = await getInterviewSummary(sessionId);
            setSummary(res.summary);
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Failed to get summary');
        }
        setLoadingSummary(false);
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
            </div>
        );
    }

    if (summary) {
        return (
            <div className="space-y-6 max-w-3xl mx-auto">
                <Link to="/dashboard/interviews" className="text-gray-400 hover:text-white transition-colors">← Back to Interviews</Link>
                <div className="text-center py-8">
                    <div className={`inline-flex items-center justify-center w-24 h-24 rounded-full text-4xl font-bold mb-4 ${summary.overallScore >= 80 ? 'bg-emerald-500/20 text-emerald-400 border-2 border-emerald-500/40' :
                        summary.overallScore >= 60 ? 'bg-amber-500/20 text-amber-400 border-2 border-amber-500/40' :
                            'bg-red-500/20 text-red-400 border-2 border-red-500/40'
                        }`}>
                        {summary.overallScore}
                    </div>
                    <h1 className="text-2xl font-bold text-white">{summary.readinessMessage}</h1>
                    <p className={`mt-2 text-sm font-medium ${summary.readyForInterview ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {summary.readyForInterview ? '✅ You\'re ready!' : '📚 Keep practicing'}
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="backdrop-blur-lg bg-emerald-500/5 border border-emerald-500/20 rounded-2xl p-5">
                        <h3 className="font-semibold text-emerald-400 mb-3">💪 Strengths</h3>
                        <ul className="space-y-2">
                            {summary.strengths.map((s, i) => (
                                <li key={i} className="text-sm text-gray-300 flex items-start gap-2">
                                    <span className="text-emerald-400">✓</span> {s}
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div className="backdrop-blur-lg bg-amber-500/5 border border-amber-500/20 rounded-2xl p-5">
                        <h3 className="font-semibold text-amber-400 mb-3">🎯 Improve</h3>
                        <ul className="space-y-2">
                            {summary.areasForImprovement.map((s, i) => (
                                <li key={i} className="text-sm text-gray-300 flex items-start gap-2">
                                    <span className="text-amber-400">→</span> {s}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                <div className="backdrop-blur-lg bg-white/5 border border-white/10 rounded-2xl p-5">
                    <h3 className="font-semibold text-white mb-3">📋 Recommendations</h3>
                    <ul className="space-y-2">
                        {summary.topRecommendations.map((r, i) => (
                            <li key={i} className="text-sm text-gray-300 flex items-start gap-2">
                                <span className="text-indigo-400">{i + 1}.</span> {r}
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        );
    }

    const currentQ = questions[currentIndex];
    const currentEval = currentQ ? evaluations[currentQ.questionId] : null;
    const allAnswered = questions.every(q => evaluations[q.questionId]);

    return (
        <div className="space-y-6 max-w-3xl mx-auto">
            <div className="flex items-center justify-between">
                <Link to="/dashboard/interviews" className="text-gray-400 hover:text-white transition-colors">← Back</Link>
                <span className="text-sm text-gray-400">
                    Question {currentIndex + 1} of {questions.length}
                </span>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                <div
                    className="h-full bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full transition-all duration-500"
                    style={{ width: `${((Object.keys(evaluations).length) / questions.length) * 100}%` }}
                />
            </div>

            {currentQ && (
                <div className="backdrop-blur-lg bg-white/5 border border-white/10 rounded-2xl p-6 space-y-6">
                    {/* Question Header */}
                    <div className="flex items-center gap-3 flex-wrap">
                        <span className={`text-xs px-2 py-1 rounded-full capitalize ${currentQ.difficulty === 'easy' ? 'bg-emerald-500/20 text-emerald-400' :
                            currentQ.difficulty === 'medium' ? 'bg-amber-500/20 text-amber-400' :
                                'bg-red-500/20 text-red-400'
                            }`}>{currentQ.difficulty}</span>
                        <span className="text-xs px-2 py-1 rounded-full bg-indigo-500/20 text-indigo-400 capitalize">{currentQ.type.replace('_', ' ')}</span>
                    </div>

                    <h2 className="text-xl font-semibold text-white leading-relaxed">{currentQ.question}</h2>

                    {/* Answer Input */}
                    {!currentEval ? (
                        <div className="space-y-4">
                            <textarea
                                value={answer}
                                onChange={(e) => setAnswer(e.target.value)}
                                placeholder="Type your answer here..."
                                rows={6}
                                className="w-full bg-black/30 border border-white/10 rounded-xl p-4 text-white placeholder:text-gray-600 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 transition-all resize-none"
                            />
                            <button
                                onClick={handleSubmit}
                                disabled={submitting || !answer.trim()}
                                className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-medium disabled:opacity-70 hover:shadow-lg hover:shadow-purple-600/20 transition-all flex items-center justify-center gap-2"
                            >
                                {submitting ? (
                                    <>
                                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                        Evaluating...
                                    </>
                                ) : 'Submit Answer'}
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {/* Score */}
                            <div className="flex items-center gap-4">
                                <div className={`text-center px-4 py-3 rounded-xl ${currentEval.score >= 8 ? 'bg-emerald-500/10 border border-emerald-500/20' :
                                    currentEval.score >= 6 ? 'bg-amber-500/10 border border-amber-500/20' :
                                        'bg-red-500/10 border border-red-500/20'
                                    }`}>
                                    <p className={`text-3xl font-bold ${currentEval.score >= 8 ? 'text-emerald-400' :
                                        currentEval.score >= 6 ? 'text-amber-400' : 'text-red-400'
                                        }`}>{currentEval.score}/10</p>
                                </div>
                                <p className="text-gray-300 flex-1">{currentEval.feedback}</p>
                            </div>

                            {/* Strengths & Improvements */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-xl p-3">
                                    <h4 className="text-xs font-semibold text-emerald-400 uppercase mb-2">Strengths</h4>
                                    {currentEval.strengths.map((s, i) => (
                                        <p key={i} className="text-sm text-gray-300">✓ {s}</p>
                                    ))}
                                </div>
                                <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-3">
                                    <h4 className="text-xs font-semibold text-amber-400 uppercase mb-2">Improve</h4>
                                    {currentEval.improvements.map((s, i) => (
                                        <p key={i} className="text-sm text-gray-300">→ {s}</p>
                                    ))}
                                </div>
                            </div>

                            {/* Model Answer */}
                            <details className="group">
                                <summary className="cursor-pointer text-sm text-indigo-400 hover:text-indigo-300 transition-colors">
                                    View model answer ▾
                                </summary>
                                <div className="mt-2 bg-black/30 rounded-xl p-4 text-sm text-gray-300 whitespace-pre-wrap">
                                    {currentEval.modelAnswer}
                                </div>
                            </details>
                        </div>
                    )}
                </div>
            )}

            {/* Navigation */}
            <div className="flex items-center justify-between">
                <button
                    onClick={() => setCurrentIndex(Math.max(0, currentIndex - 1))}
                    disabled={currentIndex === 0}
                    className="px-4 py-2 rounded-lg bg-white/5 text-gray-400 hover:text-white disabled:opacity-30 transition-all"
                >
                    ← Previous
                </button>

                {allAnswered ? (
                    <button
                        onClick={handleFinish}
                        disabled={loadingSummary}
                        className="px-6 py-2 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-medium hover:shadow-lg transition-all flex items-center gap-2"
                    >
                        {loadingSummary ? (
                            <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Getting Summary...</>
                        ) : '📊 View Summary'}
                    </button>
                ) : (
                    <button
                        onClick={() => setCurrentIndex(Math.min(questions.length - 1, currentIndex + 1))}
                        disabled={currentIndex === questions.length - 1}
                        className="px-4 py-2 rounded-lg bg-white/5 text-gray-400 hover:text-white disabled:opacity-30 transition-all"
                    >
                        Next →
                    </button>
                )}
            </div>
        </div>
    );
}
