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

function strokeColor(score: number): string {
  if (score >= 80) return '#10b981';
  if (score >= 60) return '#f59e0b';
  return '#f43f5e';
}

function scoreTextColor(score: number): string {
  if (score >= 80) return 'text-emerald-600 dark:text-emerald-400';
  if (score >= 60) return 'text-amber-600 dark:text-amber-400';
  return 'text-rose-600 dark:text-rose-400';
}

const RadialScoreGauge: React.FC<{ score: number; label: string; sublabel: string; delta?: number }> = ({
  score,
  label,
  sublabel,
  delta,
}) => {
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.max(0, Math.min(100, score)) / 100) * circumference;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/50 p-3.5 flex items-center gap-3.5 transition-all hover:shadow-sm">
      <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
        <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
          <circle
            cx="40"
            cy="40"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="6.5"
            className="text-slate-200 dark:text-slate-700"
          />
          <circle
            cx="40"
            cy="40"
            r={radius}
            fill="none"
            stroke={strokeColor(score)}
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-xl font-black leading-none ${scoreTextColor(score)}`}>{score}</span>
          <span className="text-[9px] text-slate-400 font-semibold mt-0.5">/100</span>
        </div>
      </div>

      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          {label}
        </p>
        {typeof delta === 'number' && delta > 0 && (
          <span className="mt-1 inline-flex items-center gap-0.5 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 text-white">
            <TrendingUp className="w-3 h-3" /> +{delta} pts
          </span>
        )}
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{sublabel}</p>
      </div>
    </div>
  );
};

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
    <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden animate-fade-up transition-colors duration-300">
      <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shadow-xs">
            2
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Job Description Match &amp; Local ATS Score
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Paste a LinkedIn or job board description — scored 100% locally in your browser
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full border ${
              semanticStatus === 'ready'
                ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                : semanticStatus === 'loading'
                  ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-500/30'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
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
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <ClipboardPaste className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Load Sample JD</span>
          </button>
        </div>
      </div>

      <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Job Description Input */}
        <div className="lg:col-span-5 flex flex-col">
          <label
            htmlFor="jd-input"
            className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5 flex items-center gap-1.5"
          >
            <Target className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Target Job Description</span>
          </label>
          <textarea
            id="jd-input"
            value={jobDescription}
            onChange={(e) => onJobDescriptionChange(e.target.value)}
            placeholder="Paste the full LinkedIn / Indeed job description here to unlock Missing Hard vs. Soft Skills analysis and Semantic Match scoring..."
            className="w-full flex-1 min-h-[220px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 leading-relaxed focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition resize-y"
          />
        </div>

        {/* Right: Animated Radial Gauges + Breakdown + Skills Gap */}
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <RadialScoreGauge
              score={originalReport.overallScore}
              label="Original CV Score"
              sublabel="Before ATS restructuring"
            />
            <RadialScoreGauge
              score={optimizedReport.overallScore}
              label="Optimized CV Score"
              sublabel="Live updates as you edit"
              delta={delta}
            />
          </div>

          {/* Mini 4-Metric Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { label: 'ATS Format', val: optimizedReport.formatScore },
              { label: 'Keyword Match', val: optimizedReport.keywordScore },
              { label: 'Semantic AI', val: optimizedReport.semanticScore },
              { label: 'Bullet Impact', val: optimizedReport.impactScore },
            ].map((m) => (
              <div
                key={m.label}
                className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 px-3 py-2"
              >
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {m.label}
                </p>
                <p className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
                  {m.val}%
                </p>
                <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mt-1 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-indigo-600 dark:bg-sky-400 transition-all duration-500"
                    style={{ width: `${m.val}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Hard Skills vs Soft Skills Gap */}
          {jobDescription.trim() && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  LinkedIn Job Match Report (Click missing skills to add)
                </h3>
                <span className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                  {optimizedReport.keywords.keywordCoveragePercent}% coverage
                </span>
              </div>

              <div className="space-y-2.5">
                <div>
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Hard Skills ({optimizedReport.keywords.matchedHardSkills.length} matched ·{' '}
                    {optimizedReport.keywords.missingHardSkills.length} missing)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {optimizedReport.keywords.matchedHardSkills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30"
                      >
                        <CheckCircle2 className="w-3 h-3" /> {skill}
                      </span>
                    ))}
                    {optimizedReport.keywords.missingHardSkills.map((skill) => (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => onAddMissingSkill(skill)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 hover:bg-rose-100 dark:hover:bg-rose-500/25 hover:-translate-y-0.5 transition cursor-pointer"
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
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                      Soft Skills ({optimizedReport.keywords.matchedSoftSkills.length} matched ·{' '}
                      {optimizedReport.keywords.missingSoftSkills.length} missing)
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {optimizedReport.keywords.matchedSoftSkills.map((skill) => (
                        <span
                          key={skill}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-500/30"
                        >
                          <CheckCircle2 className="w-3 h-3" /> {skill}
                        </span>
                      ))}
                      {optimizedReport.keywords.missingSoftSkills.map((skill) => (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => onAddMissingSkill(skill)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 hover:bg-amber-100 dark:hover:bg-amber-500/25 transition cursor-pointer"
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
          <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 p-3.5">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white mb-2">
              ATS Format &amp; Impact Audit
            </h3>
            <ul className="space-y-1.5">
              {optimizedReport.checks.map((check) => (
                <li key={check.id} className="flex items-start gap-2 text-xs">
                  {check.severity === 'pass' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  ) : check.severity === 'warning' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {check.label}:{' '}
                    </span>
                    <span className="text-slate-600 dark:text-slate-400">{check.detail}</span>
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
