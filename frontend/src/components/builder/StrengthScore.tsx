import React, { useState, useMemo } from 'react';
import { ResumeData, StrengthBreakdown } from '../../types/resume';

const ACTION_VERBS = ['led', 'built', 'drove', 'shipped', 'reduced', 'increased', 'improved', 'managed', 'created', 'designed', 'developed', 'implemented', 'launched', 'optimized', 'delivered', 'achieved', 'generated', 'streamlined', 'spearheaded', 'established', 'transformed', 'accelerated', 'collaborated', 'coordinated', 'executed', 'facilitated', 'mentored', 'negotiated', 'oversaw', 'partnered'];

export function useStrengthScore(resume: ResumeData): StrengthBreakdown {
  return useMemo(() => {
    const expSections = resume.sections.filter(s => s.type === 'experience' && s.visible);
    const allBullets: string[] = expSections.flatMap(sec =>
      sec.items.flatMap(item => (Array.isArray(item.bullets) ? item.bullets as string[] : []))
    );

    // 1. Action verbs (0-25)
    const verbCount = allBullets.filter(b => {
      const firstWord = b.trim().split(/\s+/)[0]?.toLowerCase() || '';
      return ACTION_VERBS.some(v => firstWord.startsWith(v));
    }).length;
    const actionScore = allBullets.length > 0 ? Math.round((verbCount / allBullets.length) * 25) : 0;

    // 2. Quantification (0-25)
    const quantCount = allBullets.filter(b => /\d+%?|\d+x|\$\d+|\d+\s*(million|billion|k\b)/i.test(b)).length;
    const quantScore = allBullets.length > 0 ? Math.round((quantCount / allBullets.length) * 25) : 0;

    // 3. Completeness (0-25)
    const summarySection = resume.sections.find(s => s.type === 'summary');
    const hasSummary = !!(summarySection?.items?.[0] && (summarySection.items[0].text as string)?.trim().length > 10);
    const hasName = resume.name.trim().length > 0;
    const hasEmail = resume.email.trim().length > 0;
    const hasExp = expSections.some(s => s.items.length > 0);
    const completeness = [hasName, hasEmail, hasSummary, hasExp].filter(Boolean).length;
    const completenessScore = Math.round((completeness / 4) * 25);

    // 4. Content depth (0-25)
    const summaryText = (summarySection?.items?.[0]?.text as string) || '';
    const wordCount = summaryText.trim().split(/\s+/).filter(Boolean).length;
    const summaryGood = wordCount >= 40 && wordCount <= 100;
    const bulletsPerExp = expSections.map(sec =>
      sec.items.reduce((sum, item) => sum + (Array.isArray(item.bullets) ? (item.bullets as string[]).length : 0), 0)
    );
    const avgBullets = bulletsPerExp.length > 0 ? bulletsPerExp.reduce((a, b) => a + b, 0) / bulletsPerExp.length : 0;
    const depthScore = Math.round(((summaryGood ? 0.5 : 0) + (avgBullets >= 2 ? 0.5 : avgBullets / 4)) * 25);

    const total = actionScore + quantScore + completenessScore + depthScore;

    return {
      total,
      dimensions: [
        { label: 'Action Verbs', score: actionScore, max: 25, tip: `${verbCount}/${allBullets.length} bullets start with strong action verbs` },
        { label: 'Quantification', score: quantScore, max: 25, tip: `${quantCount}/${allBullets.length} bullets include numbers or metrics` },
        { label: 'Completeness', score: completenessScore, max: 25, tip: `${completeness}/4 key fields filled (name, email, summary, experience)` },
        { label: 'Content Depth', score: depthScore, max: 25, tip: summaryGood ? `Summary is ${wordCount} words (ideal). Avg ${avgBullets.toFixed(1)} bullets/role` : `Summary needs 40-100 words (currently ${wordCount}). Avg ${avgBullets.toFixed(1)} bullets/role` },
      ],
    };
  }, [resume]);
}

interface Props {
  breakdown: StrengthBreakdown;
}

export default function StrengthScore({ breakdown }: Props) {
  const [showTooltip, setShowTooltip] = useState(false);
  const { total, dimensions } = breakdown;

  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const strokeDash = (total / 100) * circumference;

  const color = total >= 75 ? '#22c55e' : total >= 50 ? '#f59e0b' : '#ef4444';

  return (
    <div style={{ position: 'relative', display: 'inline-flex' }}>
      <button
        onClick={() => setShowTooltip(v => !v)}
        style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', padding: '4px 8px', borderRadius: '8px', transition: 'background 0.15s' }}
        title="Resume Strength Score"
      >
        <svg width="36" height="36" viewBox="0 0 40 40" style={{ transform: 'rotate(-90deg)' }}>
          <circle cx="20" cy="20" r={radius} fill="none" stroke="#e5e7eb" strokeWidth="4" />
          <circle
            cx="20" cy="20" r={radius}
            fill="none"
            stroke={color}
            strokeWidth="4"
            strokeDasharray={`${strokeDash} ${circumference}`}
            strokeLinecap="round"
            style={{ transition: 'stroke-dasharray 0.6s ease' }}
          />
        </svg>
        <span style={{ fontSize: '12px', fontWeight: 700, color, minWidth: '28px' }}>{total}</span>
        <span style={{ fontSize: '11px', color: '#9ca3af' }}>/ 100</span>
      </button>

      {showTooltip && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 49 }} onClick={() => setShowTooltip(false)} />
          <div style={{ position: 'absolute', top: '100%', right: 0, zIndex: 50, background: '#1e293b', color: '#f1f5f9', borderRadius: '10px', padding: '14px 16px', width: '280px', boxShadow: '0 8px 32px rgba(0,0,0,0.3)', marginTop: '6px' }}>
            <p style={{ fontSize: '12px', fontWeight: 700, marginBottom: '10px', color: '#f8fafc' }}>Resume Strength: {total}/100</p>
            {dimensions.map(dim => (
              <div key={dim.label} style={{ marginBottom: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 600 }}>{dim.label}</span>
                  <span style={{ fontSize: '11px', color: dim.score >= 20 ? '#4ade80' : dim.score >= 12 ? '#fbbf24' : '#f87171' }}>{dim.score}/{dim.max}</span>
                </div>
                <div style={{ height: '4px', background: '#334155', borderRadius: '2px' }}>
                  <div style={{ height: '100%', borderRadius: '2px', background: dim.score >= 20 ? '#4ade80' : dim.score >= 12 ? '#fbbf24' : '#f87171', width: `${(dim.score / dim.max) * 100}%`, transition: 'width 0.4s ease' }} />
                </div>
                <p style={{ fontSize: '10px', color: '#94a3b8', marginTop: '2px' }}>{dim.tip}</p>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
