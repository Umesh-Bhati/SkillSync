import { useState, useEffect } from 'react';
import { getProfile, uploadResume } from '../api/skillsync';

export default function ProfilePage() {
    const [profile, setProfile] = useState<Record<string, unknown> | null>(null);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [resumeFile, setResumeFile] = useState<File | null>(null);

    useEffect(() => {
        async function load() {
            try {
                const res = await getProfile();
                setProfile(res.profile);
            } catch { /* no profile yet */ }
            setLoading(false);
        }
        load();
    }, []);

    async function handleUpload() {
        if (!resumeFile) return;
        setUploading(true);
        try {
            const res = await uploadResume(resumeFile);
            setProfile(res.profile as unknown as Record<string, unknown>);
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Upload failed');
        }
        setUploading(false);
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">Profile</h1>

            {/* Upload Section */}
            <div className="backdrop-blur-lg bg-white/5 border border-white/10 rounded-2xl p-6">
                <h2 className="text-lg font-semibold text-white mb-4">Upload Resume</h2>
                <p className="text-sm text-gray-400 mb-4">Upload your resume and our AI will extract your skills, experience, and preferences.</p>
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
                                {resumeFile ? `📄 ${resumeFile.name}` : 'Click to select resume'}
                            </p>
                        </div>
                    </label>
                    <button
                        onClick={handleUpload}
                        disabled={!resumeFile || uploading}
                        className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-medium disabled:opacity-50 hover:shadow-lg hover:shadow-purple-600/20 transition-all whitespace-nowrap flex items-center gap-2"
                    >
                        {uploading ? (
                            <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Parsing...</>
                        ) : 'Upload & Parse'}
                    </button>
                </div>
            </div>

            {/* Profile Info */}
            {profile ? (
                <div className="space-y-4">
                    <div className="backdrop-blur-lg bg-white/5 border border-white/10 rounded-2xl p-6">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center text-2xl font-bold text-white shadow-lg">
                                {((profile.name as string) || '?')[0]?.toUpperCase()}
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-white">{profile.name as string || 'User'}</h2>
                                <p className="text-sm text-gray-400">{profile.email as string || ''}</p>
                                <p className="text-sm text-gray-500">{(profile.experienceYears as number) || 0} years experience</p>
                            </div>
                        </div>

                        {/* Skills */}
                        <div>
                            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">Skills ({(profile.skills as string[])?.length || 0})</h3>
                            <div className="flex flex-wrap gap-2">
                                {((profile.skills as string[]) || []).map((skill) => (
                                    <span key={skill} className="px-3 py-1 rounded-full text-sm bg-indigo-500/20 text-indigo-400 border border-indigo-500/20">
                                        {skill}
                                    </span>
                                ))}
                            </div>
                        </div>

                        {/* Preferred Roles */}
                        {(profile.preferredRoles as string[])?.length > 0 && (
                            <div className="mt-6">
                                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">Preferred Roles</h3>
                                <div className="flex flex-wrap gap-2">
                                    {((profile.preferredRoles as string[]) || []).map((role) => (
                                        <span key={role} className="px-3 py-1 rounded-full text-sm bg-purple-500/20 text-purple-400 border border-purple-500/20">
                                            {role}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                <div className="text-center py-16 backdrop-blur-lg bg-white/5 border border-white/10 rounded-2xl">
                    <div className="text-5xl mb-4">👤</div>
                    <h3 className="text-lg font-semibold text-white mb-2">No profile yet</h3>
                    <p className="text-gray-400 mb-6">Upload your resume above to create your profile</p>
                </div>
            )}
        </div>
    );
}
