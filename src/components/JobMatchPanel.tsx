import React from 'react';
import {
  Target,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Plus,
  Cpu,
  ClipboardPaste,
} from 'lucide-react';
import type { AtsScoreReport } from '../types/resume';

interface JobMatchPanelProps {
  jobDescription: string;
  onJobDescriptionChange: (jd: string) => void;
  onLoadSampleJd: () => void;
  originalReport: AtsScoreReport;
  optimizedReport: AtsScoreReport;
  semanticStatus: 'idle' | 'loading' | 'ready' | 'fallback';
  onAddMissingSkill: (skill: string) => void;
}

function scoreColor(score: number): string {
  if (score >= 80) return 'text-emerald-600';
  if (score >= 60) return 'text-amber-600';
  return 'text-rose-600';
}

function scoreBg(score: number): string {
  if (score >= 80) return 'bg-emerald-50 border-emerald-200';
  if (score >= 60) return 'bg-amber-50 border-amber-200';
  return 'bg-rose-50 border-rose-200';
}

export const JobMatchPanel: React.FC<JobMatchPanelProps> = ({
  jobDescription,
  onJobDescriptionChange,
  onLoadSampleJd,
  originalReport,
  optimizedReport,
  semanticStatus,
  onAddMissingSkill,
}) => {
  const delta = optimizedReport.overallScore - originalReport.overallScore;

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
            2
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Job Description Match &amp; Local ATS Score
            </h2>
            <p className="text-xs text-slate-500">
              Paste a LinkedIn or job board description — scored 100% locally in your browser
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full border ${
              semanticStatus === 'ready'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : semanticStatus === 'loading'
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                  : 'bg-slate-50 text-slate-600 border-slate-200'
            }`}
          >
            <Cpu className="w-3 h-3" />
            {semanticStatus === 'ready'
              ? 'Local AI Ready (MiniLM-L6-v2)'
              : semanticStatus === 'loading'
                ? 'Loading Local AI Model...'
                : 'Fast Local TF-IDF Engine'}
          </span>

          <button
            type="button"
            onClick={onLoadSampleJd}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            <ClipboardPaste className="w-3.5 h-3.5 text-indigo-600" />
            <span>Load Sample JD</span>
          </button>
        </div>
      </div>

      <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Job Description Input */}
        <div className="lg:col-span-5 flex flex-col">
          <label htmlFor="jd-input" className="text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5 text-indigo-600" />
            <span>Target Job Description</span>
          </label>
          <textarea
            id="jd-input"
            value={jobDescription}
            onChange={(e) => onJobDescriptionChange(e.target.value)}
            placeholder="Paste the full LinkedIn / Indeed job description here to unlock Missing Hard vs. Soft Skills analysis and Semantic Match scoring..."
            className="w-full flex-1 min-h-[210px] rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs text-slate-800 leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition resize-y"
          />
        </div>

        {/* Right: Before vs After Score + Breakdown + Skills Gap */}
        <div className="lg:col-span-7 space-y-4">
          {/* Before vs After Score Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className={`rounded-xl border p-3.5 ${scoreBg(originalReport.overallScore)}`}>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                Original CV Score
              </p>
              <div className="mt-1 flex items-baseline gap-1">
                <span className={`text-3xl font-extrabold ${scoreColor(originalReport.overallScore)}`}>
                  {originalReport.overallScore}
                </span>
                <span className="text-xs text-slate-500">/100</span>
              </div>
              <p className="text-[11px] text-slate-600 mt-1">Before ATS restructuring</p>
            </div>

            <div className={`rounded-xl border p-3.5 ${scoreBg(optimizedReport.overallScore)}`}>
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  Optimized CV Score
                </p>
                {delta > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-600 text-white">
                    <TrendingUp className="w-3 h-3" /> +{delta}
                  </span>
                )}
              </div>
              <div className="mt-1 flex items-baseline gap-1">
                <span className={`text-3xl font-extrabold ${scoreColor(optimizedReport.overallScore)}`}>
                  {optimizedReport.overallScore}
                </span>
                <span className="text-xs text-slate-500">/100</span>
              </div>
              <p className="text-[11px] text-slate-600 mt-1">Live updates as you edit</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                Score Breakdown
              </p>
              <div className="flex justify-between text-xs">
                <span className="text-slate-600">ATS Format</span>
                <span className="font-bold text-slate-900">{optimizedReport.formatScore}%</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-600">Keyword Match</span>
                <span className="font-bold text-slate-900">{optimizedReport.keywordScore}%</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-600">Semantic AI</span>
                <span className="font-bold text-indigo-700">{optimizedReport.semanticScore}%</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-600">Bullet Impact</span>
                <span className="font-bold text-slate-900">{optimizedReport.impactScore}%</span>
              </div>
            </div>
          </div>

          {/* Hard Skills vs Soft Skills Gap */}
          {jobDescription.trim() && (
            <div className="rounded-xl border border-slate-200 p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900">
                  LinkedIn Job Match Report (Click missing skills to add)
                </h3>
                <span className="text-[11px] font-semibold text-indigo-700">
                  {optimizedReport.keywords.keywordCoveragePercent}% coverage
                </span>
              </div>

              <div className="space-y-2">
                <div>
                  <p className="text-[11px] font-semibold text-slate-500 mb-1.5">
                    Hard Skills ({optimizedReport.keywords.matchedHardSkills.length} matched ·{' '}
                    {optimizedReport.keywords.missingHardSkills.length} missing)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {optimizedReport.keywords.matchedHardSkills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200"
                      >
                        <CheckCircle2 className="w-3 h-3" /> {skill}
                      </span>
                    ))}
                    {optimizedReport.keywords.missingHardSkills.map((skill) => (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => onAddMissingSkill(skill)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition cursor-pointer"
                        title={`Add "${skill}" to your Technical Skills`}
                      >
                        <Plus className="w-3 h-3" /> {skill}
                      </button>
                    ))}
                  </div>
                </div>

                {(optimizedReport.keywords.matchedSoftSkills.length > 0 ||
                  optimizedReport.keywords.missingSoftSkills.length > 0) && (
                  <div>
                    <p className="text-[11px] font-semibold text-slate-500 mb-1.5">
                      Soft Skills ({optimizedReport.keywords.matchedSoftSkills.length} matched ·{' '}
                      {optimizedReport.keywords.missingSoftSkills.length} missing)
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {optimizedReport.keywords.matchedSoftSkills.map((skill) => (
                        <span
                          key={skill}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-sky-50 text-sky-700 border border-sky-200"
                        >
                          <CheckCircle2 className="w-3 h-3" /> {skill}
                        </span>
                      ))}
                      {optimizedReport.keywords.missingSoftSkills.map((skill) => (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => onAddMissingSkill(skill)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition cursor-pointer"
                        >
                          <Plus className="w-3 h-3" /> {skill}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ATS Format Audit Checklist */}
          <div className="rounded-xl border border-slate-200 p-3.5">
            <h3 className="text-xs font-bold text-slate-900 mb-2">ATS Format &amp; Impact Audit</h3>
            <ul className="space-y-1.5">
              {optimizedReport.checks.map((check) => (
                <li key={check.id} className="flex items-start gap-2 text-xs">
                  {check.severity === 'pass' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : check.severity === 'warning' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <span className="font-semibold text-slate-800">{check.label}: </span>
                    <span className="text-slate-600">{check.detail}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};
