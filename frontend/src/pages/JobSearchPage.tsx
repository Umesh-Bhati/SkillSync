import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { searchJobs, listJobs, uploadResume, type Job } from '../api/skillsync';

export default function JobSearchPage() {
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(false);
    const [searching, setSearching] = useState(false);
    const [searchDone, setSearchDone] = useState(false);
    const [roles, setRoles] = useState('');
    const [locations, setLocations] = useState('');
    const [resumeFile, setResumeFile] = useState<File | null>(null);
    const [uploadStatus, setUploadStatus] = useState('');

    useEffect(() => {
        loadJobs();
    }, []);

    async function loadJobs() {
        setLoading(true);
        try {
            const res = await listJobs();
            setJobs(res.jobs);
        } catch { /* first time, no jobs yet */ }
        setLoading(false);
    }

    async function handleSearch() {
        setSearching(true);
        setSearchDone(false);
        try {
            const options: { preferredRoles?: string[]; preferredLocations?: string[] } = {};
            if (roles.trim()) options.preferredRoles = roles.split(',').map(r => r.trim());
            if (locations.trim()) options.preferredLocations = locations.split(',').map(l => l.trim());
            const res = await searchJobs(options);
            setJobs(res.jobs);
            setSearchDone(true);
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Search failed');
        }
        setSearching(false);
    }

    async function handleUpload() {
        if (!resumeFile) return;
        setUploadStatus('Uploading & parsing...');
        try {
            await uploadResume(resumeFile);
            setUploadStatus('✅ Resume uploaded! Now search for jobs.');
        } catch {
            setUploadStatus('❌ Upload failed');
        }
    }

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">Job Search</h1>
                <p className="text-gray-400 mt-2">Let our AI agents crawl the web and find the best matching jobs for you</p>
            </div>

            {/* Upload Resume First */}
            <div className="backdrop-blur-lg bg-white/5 border border-white/10 rounded-2xl p-6">
                <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-600 to-teal-600 flex items-center justify-center text-sm">1</span>
                    Upload Your Resume
                </h2>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    <label className="flex-1 w-full cursor-pointer">
                        <div className="border-2 border-dashed border-white/20 rounded-xl p-4 text-center hover:border-indigo-500/40 transition-colors">
                            <input
                                type="file"
                                accept=".pdf,.doc,.docx"
                                className="hidden"
                                onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                            />
                            <p className="text-gray-400 text-sm">
                                {resumeFile ? `📄 ${resumeFile.name}` : 'Click to select resume (PDF, DOC)'}
                            </p>
                        </div>
                    </label>
                    <button
                        onClick={handleUpload}
                        disabled={!resumeFile}
                        className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-medium disabled:opacity-50 hover:shadow-lg hover:shadow-emerald-600/20 transition-all whitespace-nowrap"
                    >
                        Upload & Parse
                    </button>
                </div>
                {uploadStatus && <p className="mt-3 text-sm text-gray-300">{uploadStatus}</p>}
            </div>

            {/* Search */}
            <div className="backdrop-blur-lg bg-white/5 border border-white/10 rounded-2xl p-6">
                <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center text-sm">2</span>
                    Search for Jobs
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                    <div>
                        <label className="block text-sm text-gray-400 mb-1">Preferred Roles</label>
                        <input
                            type="text"
                            value={roles}
                            onChange={(e) => setRoles(e.target.value)}
                            placeholder="e.g. Frontend Developer, React Engineer"
                            className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-gray-600 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 transition-all"
                        />
                    </div>
                    <div>
                        <label className="block text-sm text-gray-400 mb-1">Preferred Locations</label>
                        <input
                            type="text"
                            value={locations}
                            onChange={(e) => setLocations(e.target.value)}
                            placeholder="e.g. Remote, Bangalore, US"
                            className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-gray-600 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 transition-all"
                        />
                    </div>
                </div>
                <button
                    onClick={handleSearch}
                    disabled={searching}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-medium disabled:opacity-70 hover:shadow-lg hover:shadow-purple-600/20 transition-all flex items-center justify-center gap-2"
                >
                    {searching ? (
                        <>
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            AI Agent Searching...
                        </>
                    ) : (
                        <>
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                            </svg>
                            Search Jobs with AI
                        </>
                    )}
                </button>
                {searchDone && (
                    <p className="mt-3 text-sm text-emerald-400">✅ Found {jobs.length} matching jobs!</p>
                )}
            </div>

            {/* Results */}
            {loading ? (
                <div className="text-center py-12">
                    <div className="w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin mx-auto" />
                </div>
            ) : jobs.length > 0 ? (
                <div>
                    <h2 className="text-xl font-semibold text-white mb-4">Found {jobs.length} Jobs</h2>
                    <div className="space-y-3">
                        {jobs.map((job) => (
                            <Link
                                key={job.jobId}
                                to={`/dashboard/jobs/${job.jobId}`}
                                className="block backdrop-blur-lg bg-white/5 border border-white/10 rounded-xl p-5 hover:border-indigo-500/30 hover:bg-white/[0.07] transition-all duration-200 group"
                            >
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div className="flex-1">
                                        <h3 className="text-lg font-semibold text-white group-hover:text-indigo-400 transition-colors">{job.title}</h3>
                                        <div className="flex flex-wrap items-center gap-2 mt-1">
                                            <span className="text-sm text-gray-400">{job.company}</span>
                                            <span className="text-gray-600">·</span>
                                            <span className="text-sm text-gray-400">{job.location}</span>
                                            {job.remote && (
                                                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400">Remote</span>
                                            )}
                                            {job.salary && (
                                                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400">{job.salary}</span>
                                            )}
                                        </div>
                                        <p className="text-sm text-gray-500 mt-2 line-clamp-2">{job.description}</p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        {job.matchScore !== undefined && (
                                            <div className={`text-center px-4 py-2 rounded-xl ${job.matchScore >= 80 ? 'bg-emerald-500/10 border border-emerald-500/20' :
                                                    job.matchScore >= 60 ? 'bg-amber-500/10 border border-amber-500/20' :
                                                        'bg-red-500/10 border border-red-500/20'
                                                }`}>
                                                <p className={`text-2xl font-bold ${job.matchScore >= 80 ? 'text-emerald-400' :
                                                        job.matchScore >= 60 ? 'text-amber-400' : 'text-red-400'
                                                    }`}>{job.matchScore}%</p>
                                                <p className="text-xs text-gray-500">match</p>
                                            </div>
                                        )}
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-600 group-hover:text-indigo-400 transition-colors" viewBox="0 0 20 20" fill="currentColor">
                                            <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                                        </svg>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            ) : (
                <div className="text-center py-16 backdrop-blur-lg bg-white/5 border border-white/10 rounded-2xl">
                    <div className="text-5xl mb-4">🔍</div>
                    <h3 className="text-lg font-semibold text-white mb-2">No jobs yet</h3>
                    <p className="text-gray-400">Upload your resume and search to find AI-matched jobs</p>
                </div>
            )}
        </div>
    );
}
