import React, { useState, useEffect } from 'react';
import { ResumeData, BuilderSettings, createDefaultResumeData } from '../types/resume';
import Toolbar from '../components/builder/Toolbar';
import LeftPanel from '../components/builder/LeftPanel';
import RightPanel from '../components/builder/RightPanel';
// import { generateAtsResume } from '../api/skillsync'; // Optional: if we want to extract/parse

// Basic stop words for simple keyword extraction
const STOP_WORDS = new Set([
    'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has', 'he',
    'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the', 'to', 'was', 'were', 'will', 'with',
    'experience', 'years', 'working', 'ability', 'required', 'preferred'
]);

export default function ResumeBuilderPage() {
    const [resume, setResume] = useState<ResumeData>(createDefaultResumeData());
    const [settings, setSettings] = useState<BuilderSettings>({
        template: 'double-column',
        font: 'inter',
        accentColor: '#2563eb',
    });

    const [originalData, setOriginalData] = useState<ResumeData | null>(null);
    const [compareMode, setCompareMode] = useState(false);
    const [keywordHighlights, setKeywordHighlights] = useState<string[]>([]);
    const [missingKeywords, setMissingKeywords] = useState<string[]>([]);

    // Simple window prompt for PDF for now
    const handleDownloadPdf = () => {
        window.print();
    };

    const handleMatchJd = (text: string) => {
        if (!text.trim()) {
            setKeywordHighlights([]);
            setMissingKeywords([]);
            return;
        }

        // Very naive extraction: tokenize, lowercase, remove stop words
        const words = text.toLowerCase()
            .replace(/[^\w\s]/g, '')
            .split(/\s+/)
            .filter(w => w.length > 2 && !STOP_WORDS.has(w));

        // Frequency map
        const freqs: Record<string, number> = {};
        for (const w of words) freqs[w] = (freqs[w] || 0) + 1;

        // Top 20 keywords
        const keywords = Object.entries(freqs)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 20)
            .map(e => e[0]);

        setKeywordHighlights(keywords);

        // Compute missing keywords by scanning the entire resume JSON stringification
        const resumeText = JSON.stringify(resume).toLowerCase();
        const missing = keywords.filter(kw => !resumeText.includes(kw));
        setMissingKeywords(missing);

        // Save snapshot for "Before/After" if not already set
        if (!originalData) {
            setOriginalData(JSON.parse(JSON.stringify(resume)));
        }
    };

    // Re-eval missing keywords when resume changes
    useEffect(() => {
        if (keywordHighlights.length > 0) {
            const resumeText = JSON.stringify(resume).toLowerCase();
            const missing = keywordHighlights.filter(kw => !resumeText.includes(kw));
            setMissingKeywords(missing);
        }
    }, [resume, keywordHighlights]);

    const handleNew = () => {
        if (window.confirm("Are you sure? All unsaved progress will be lost.")) {
            setResume(createDefaultResumeData());
            setOriginalData(null);
            setCompareMode(false);
            setKeywordHighlights([]);
            setMissingKeywords([]);
        }
    };

    return (
        <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: '#0d1117', color: '#fff', fontFamily: "var(--font-family, 'Inter', sans-serif)", '--accent': settings.accentColor } as React.CSSProperties}>
            <Toolbar
                settings={settings}
                onChangeSettings={setSettings}
                resume={resume}
                compareMode={compareMode}
                onToggleCompare={() => setCompareMode(!compareMode)}
                hasOriginal={!!originalData}
                onMatchJd={handleMatchJd}
                onDownloadPdf={handleDownloadPdf}
                onNew={handleNew}
            />

            <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
                <LeftPanel
                    resume={resume}
                    onChange={setResume}
                />
                <RightPanel
                    resume={resume}
                    settings={settings}
                    compareMode={compareMode}
                    originalResume={originalData}
                    keywordHighlights={keywordHighlights}
                    missingKeywords={missingKeywords}
                />
            </div>
        </div>
    );
}
