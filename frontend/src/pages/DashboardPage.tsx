import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getProfile, listJobs, listApplications, getUserPlan, type Job, type UserPlanInfo } from '../api/skillsync';

export default function DashboardPage() {
    const [profile, setProfile] = useState<Record<string, unknown> | null>(null);
    const [recentJobs, setRecentJobs] = useState<Job[]>([]);
    const [appCount, setAppCount] = useState(0);
    const [plan, setPlan] = useState<UserPlanInfo | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function load() {
            setLoading(true);
            try {
                const [profileRes, jobsRes, appsRes, planRes] = await Promise.allSettled([
                    getProfile(),
                    listJobs(),
                    listApplications(),
                    getUserPlan(),
                ]);
                if (profileRes.status === 'fulfilled') setProfile(profileRes.value.profile);
                if (jobsRes.status === 'fulfilled') setRecentJobs(jobsRes.value.jobs.slice(0, 5));
                if (appsRes.status === 'fulfilled') setAppCount(appsRes.value.count);
                if (planRes.status === 'fulfilled') setPlan(planRes.value);
            } catch { /* ignore */ }
            setLoading(false);
        }
        load();
    }, []);

    const stats = [
        {
            label: 'Skills Detected',
            value: profile ? (profile.skills as string[])?.length || 0 : '—',
            icon: '🎯',
            color: 'from-indigo-600 to-blue-600',
        },
        {
            label: 'Jobs Found',
            value: recentJobs.length > 0 ? recentJobs.length + '+' : '—',
            icon: '💼',
            color: 'from-purple-600 to-pink-600',
        },
        {
            label: 'Applications',
            value: appCount || '—',
            icon: '📨',
            color: 'from-emerald-600 to-teal-600',
        },
        {
            label: 'Plan',
            value: plan?.plan === 'pro' ? 'Pro' : 'Free',
            icon: '⚡',
            color: 'from-amber-600 to-orange-600',
        },
    ];

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-gray-400">Loading your dashboard...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
                    Welcome back{profile?.name ? `, ${profile.name}` : ''} 👋
                </h1>
                <p className="text-gray-400 mt-2">Here's your job search overview</p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {stats.map((stat) => (
                    <div
                        key={stat.label}
                        className="backdrop-blur-lg bg-white/5 border border-white/10 rounded-2xl p-5 hover:border-white/20 transition-all duration-300 group"
                    >
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-2xl">{stat.icon}</span>
                            <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${stat.color} opacity-20 group-hover:opacity-40 transition-opacity`} />
                        </div>
                        <p className="text-2xl font-bold text-white">{stat.value}</p>
                        <p className="text-sm text-gray-400 mt-1">{stat.label}</p>
                    </div>
                ))}
            </div>

            {/* Quick Actions */}
            <div>
                <h2 className="text-xl font-semibold mb-4 text-white">Quick Actions</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <Link
                        to="/dashboard/jobs"
                        className="group backdrop-blur-lg bg-gradient-to-br from-indigo-600/10 to-purple-600/10 border border-indigo-500/20 rounded-2xl p-6 hover:border-indigo-500/40 hover:shadow-lg hover:shadow-indigo-600/10 transition-all duration-300"
                    >
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center mb-4 shadow-lg shadow-indigo-600/20 group-hover:scale-110 transition-transform">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                            </svg>
                        </div>
                        <h3 className="text-lg font-semibold text-white mb-1">Search Jobs</h3>
                        <p className="text-sm text-gray-400">AI-powered job matching based on your skills</p>
                    </Link>

                    <Link
                        to="/app"
                        className="group backdrop-blur-lg bg-gradient-to-br from-emerald-600/10 to-teal-600/10 border border-emerald-500/20 rounded-2xl p-6 hover:border-emerald-500/40 hover:shadow-lg hover:shadow-emerald-600/10 transition-all duration-300"
                    >
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 flex items-center justify-center mb-4 shadow-lg shadow-emerald-600/20 group-hover:scale-110 transition-transform">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" viewBox="0 0 20 20" fill="currentColor">
                                <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                                <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm9.707 5.707a1 1 0 00-1.414-1.414L9 12.586l-1.293-1.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                        </div>
                        <h3 className="text-lg font-semibold text-white mb-1">Analyze Resume</h3>
                        <p className="text-sm text-gray-400">Check your resume match score against a job</p>
                    </Link>

                    <Link
                        to="/dashboard/interviews"
                        className="group backdrop-blur-lg bg-gradient-to-br from-amber-600/10 to-orange-600/10 border border-amber-500/20 rounded-2xl p-6 hover:border-amber-500/40 hover:shadow-lg hover:shadow-amber-600/10 transition-all duration-300"
                    >
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-600 to-orange-600 flex items-center justify-center mb-4 shadow-lg shadow-amber-600/20 group-hover:scale-110 transition-transform">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd" />
                            </svg>
                        </div>
                        <h3 className="text-lg font-semibold text-white mb-1">Mock Interview</h3>
                        <p className="text-sm text-gray-400">Practice with AI-generated interview questions</p>
                    </Link>
                </div>
            </div>

            {/* Recent Jobs */}
            {recentJobs.length > 0 && (
                <div>
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-semibold text-white">Recent Jobs</h2>
                        <Link to="/dashboard/jobs" className="text-sm text-indigo-400 hover:text-indigo-300 transition-colors">
                            View all →
                        </Link>
                    </div>
                    <div className="space-y-3">
                        {recentJobs.map((job) => (
                            <Link
                                key={job.jobId}
                                to={`/dashboard/jobs/${job.jobId}`}
                                className="block backdrop-blur-lg bg-white/5 border border-white/10 rounded-xl p-4 hover:border-indigo-500/30 hover:bg-white/[0.07] transition-all duration-200"
                            >
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h3 className="font-semibold text-white">{job.title}</h3>
                                        <p className="text-sm text-gray-400">{job.company} · {job.location}</p>
                                    </div>
                                    {job.matchScore && (
                                        <span className={`text-sm font-bold px-3 py-1 rounded-full ${job.matchScore >= 80 ? 'bg-emerald-500/20 text-emerald-400' :
                                                job.matchScore >= 60 ? 'bg-amber-500/20 text-amber-400' :
                                                    'bg-red-500/20 text-red-400'
                                            }`}>
                                            {job.matchScore}% match
                                        </span>
                                    )}
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            )}

            {/* Empty State */}
            {!profile && recentJobs.length === 0 && (
                <div className="text-center py-16 backdrop-blur-lg bg-white/5 border border-white/10 rounded-2xl">
                    <div className="text-6xl mb-4">🚀</div>
                    <h3 className="text-xl font-semibold text-white mb-2">Get Started</h3>
                    <p className="text-gray-400 max-w-md mx-auto mb-6">
                        Upload your resume to let our AI agents find the best jobs, tailor your resume, and prepare you for interviews.
                    </p>
                    <Link
                        to="/app"
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-medium hover:shadow-lg hover:shadow-purple-600/20 transition-all"
                    >
                        Upload Resume
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                    </Link>
                </div>
            )}
        </div>
    );
}
