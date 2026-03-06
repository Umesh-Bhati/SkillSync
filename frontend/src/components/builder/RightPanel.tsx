import React from 'react';
import { ResumeData, BuilderSettings, TemplateId } from '../../types/resume';
import {
    DoubleColumnTemplate,
    IvyLeagueTemplate,
    ModernBuilderTemplate,
    CreativeBuilderTemplate,
    ElegantTemplate,
    TimelineTemplate,
} from './templates';

interface Props {
    resume: ResumeData;
    settings: BuilderSettings;
    compareMode: boolean;
    originalResume: ResumeData | null;
    keywordHighlights: string[];
    missingKeywords: string[];
}

export default function RightPanel({
    resume,
    settings,
    compareMode,
    originalResume,
    keywordHighlights,
    missingKeywords,
}: Props) {
    const renderTemplate = (data: ResumeData, isOriginal: boolean = false) => {
        const props = {
            resume: data,
            settings,
            keywordHighlights: isOriginal ? [] : keywordHighlights,
        };

        let content;
        switch (settings.template) {
            case 'double-column':
                content = <DoubleColumnTemplate {...props} />;
                break;
            case 'ivy-league':
                content = <IvyLeagueTemplate {...props} />;
                break;
            case 'modern':
                content = <ModernBuilderTemplate {...props} />;
                break;
            case 'creative':
                content = <CreativeBuilderTemplate {...props} />;
                break;
            case 'elegant':
                content = <ElegantTemplate {...props} />;
                break;
            case 'timeline':
                content = <TimelineTemplate {...props} />;
                break;
            default:
                content = <DoubleColumnTemplate {...props} />;
        }

        return (
            <div
                className="a4-template-wrapper"
                style={{
                    width: '800px', // Fixed width for A4 scale
                    minHeight: '1131px', // A4 aspect ratio
                    background: '#ffffff',
                    boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
                    position: 'relative',
                    opacity: isOriginal ? 0.8 : 1,
                    filter: isOriginal ? 'grayscale(30%)' : 'none',
                    transformOrigin: 'top center',
                    // Scaling could be handled by parent container using CSS transform or similar flex logic
                    margin: '0 auto',
                    pointerEvents: isOriginal ? 'none' : 'auto',
                    color: '#000', // Ensuring text inside template is visible against white bg
                }}
            >
                {isOriginal && (
                    <div style={{
                        position: 'absolute',
                        top: 10,
                        left: 10,
                        background: 'rgba(0,0,0,0.6)',
                        color: '#fff',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '12px',
                        fontWeight: 'bold',
                        zIndex: 10,
                    }}>
                        Original Snapshot
                    </div>
                )}
                {content}
            </div>
        );
    };

    return (
        <div style={{ flex: 1, background: '#f3f4f6', overflowY: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '40px 20px', gap: '40px' }}>

            {/* Template View */}
            <div style={{ display: 'flex', gap: '20px', width: '100%', justifyContent: 'center' }}>
                {compareMode && originalResume && (
                    <div style={{ transform: 'scale(0.8)', transformOrigin: 'top center', marginBottom: '-220px' }}>
                        {renderTemplate(originalResume, true)}
                    </div>
                )}
                <div style={{ transform: compareMode ? 'scale(0.8)' : 'scale(1)', transformOrigin: 'top center', marginBottom: compareMode ? '-220px' : '0', transition: 'transform 0.3s' }}>
                    {renderTemplate(resume, false)}
                </div>
            </div>

            {/* Missing Keywords Panel */}
            {missingKeywords.length > 0 && !compareMode && (
                <div style={{ width: '800px', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px', padding: '16px', marginTop: '20px' }}>
                    <h4 style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#92400e', fontWeight: 600 }}>Missing JD Keywords</h4>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {missingKeywords.map((kw, i) => (
                            <span key={i} style={{ background: '#fef3c7', color: '#b45309', padding: '4px 10px', borderRadius: '16px', fontSize: '12px', border: '1px solid #fde68a' }}>
                                {kw}
                            </span>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
