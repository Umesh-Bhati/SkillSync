import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { listApplications } from '../api/skillsync';

interface Application {
    applicationId: string;
    jobTitle?: string;
    company?: string;
    status: string;
    appliedAt?: string;
    [key: string]: unknown;
}

export default function ApplicationsPage() {
    const [applications, setApplications] = useState<Application[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function load() {
            try {
                const res = await listApplications();
                setApplications(res.applications as Application[]);
            } catch { /* no apps yet */ }
            setLoading(false);
        }
        load();
    }, []);

    const statusColors: Record<string, string> = {
        applied: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
        pending: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
        manual_required: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
        failed: 'bg-red-500/20 text-red-400 border-red-500/30',
        interview: 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30',
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">Applications</h1>
                <p className="text-gray-400 mt-2">Track all your job applications</p>
            </div>

            {applications.length > 0 ? (
                <div className="space-y-3">
                    {applications.map((app) => (
                        <div
                            key={app.applicationId}
                            className="backdrop-blur-lg bg-white/5 border border-white/10 rounded-xl p-5 hover:border-white/20 transition-all"
                        >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div>
                                    <h3 className="text-lg font-semibold text-white">{app.jobTitle || 'Job Application'}</h3>
                                    {app.company && <p className="text-sm text-gray-400">{app.company}</p>}
                                    {app.appliedAt && (
                                        <p className="text-xs text-gray-500 mt-1">Applied {new Date(app.appliedAt).toLocaleDateString()}</p>
                                    )}
                                </div>
                                <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${statusColors[app.status] || 'bg-gray-500/20 text-gray-400 border-gray-500/30'}`}>
                                    {app.status.replace('_', ' ')}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="text-center py-16 backdrop-blur-lg bg-white/5 border border-white/10 rounded-2xl">
                    <div className="text-5xl mb-4">📋</div>
                    <h3 className="text-lg font-semibold text-white mb-2">No applications yet</h3>
                    <p className="text-gray-400 mb-6">Find jobs and let our AI agent apply for you</p>
                    <Link
                        to="/dashboard/jobs"
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-medium hover:shadow-lg hover:shadow-purple-600/20 transition-all"
                    >
                        Search Jobs →
                    </Link>
                </div>
            )}
        </div>
    );
}
