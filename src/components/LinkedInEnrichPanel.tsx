import React from 'react';
import {
  Linkedin,
  ExternalLink,
  Upload,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  GitMerge,
  ChevronDown,
  ShieldCheck,
} from 'lucide-react';
import type { ResumeData } from '../types/resume';
import {
  analyzeLinkedInDiff,
  mergeLinkedInIntoResume,
  normalizeLinkedInUrl,
  type LinkedInDiffReport,
  type LinkedInMergeSelection,
} from '../engines/linkedinMerger';
import { parsePdfFile } from '../engines/pdfParser';

interface LinkedInEnrichPanelProps {
  linkedinUrl: string;
  onLinkedinUrlChange: (url: string) => void;
  resume: ResumeData | null;
  onApplyMerge: (merged: ResumeData) => void;
}

export const LinkedInEnrichPanel: React.FC<LinkedInEnrichPanelProps> = ({
  linkedinUrl,
  onLinkedinUrlChange,
  resume,
  onApplyMerge,
}) => {
  const [expanded, setExpanded] = React.useState(false);
  const [linkedinText, setLinkedinText] = React.useState('');
  const [isReadingPdf, setIsReadingPdf] = React.useState(false);
  const [pdfName, setPdfName] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [mergedSuccess, setMergedSuccess] = React.useState(false);
  const [selection, setSelection] = React.useState<LinkedInMergeSelection>({
    useLinkedinHeadline: false,
    useLinkedinLocation: false,
    useLinkedinSummary: false,
    addExperience: true,
    addEducation: true,
    addCertifications: true,
    addSkills: true,
  });

  const pdfInputRef = React.useRef<HTMLInputElement>(null);
  const normalizedUrl = normalizeLinkedInUrl(linkedinUrl);

  const diff: LinkedInDiffReport | null = React.useMemo(() => {
    if (!resume || (!linkedinText.trim() && !normalizedUrl)) return null;
    return analyzeLinkedInDiff(resume, linkedinText, linkedinUrl);
  }, [resume, linkedinText, linkedinUrl, normalizedUrl]);

  const handleLinkedinPdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsReadingPdf(true);
    setError(null);
    setMergedSuccess(false);
    try {
      const parsed = await parsePdfFile(file);
      setLinkedinText(parsed.rawText);
      setPdfName(file.name);
      setExpanded(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse LinkedIn PDF locally.');
    } finally {
      setIsReadingPdf(false);
    }
  };

  const handleMerge = () => {
    if (!resume || !diff) return;
    const merged = mergeLinkedInIntoResume(resume, diff, selection);
    onApplyMerge(merged);
    setMergedSuccess(true);
    setTimeout(() => setMergedSuccess(false), 4000);
  };

  return (
    <div className="rounded-xl border border-sky-200/80 dark:border-sky-500/30 bg-sky-50/40 dark:bg-sky-950/20 p-4 space-y-3 transition-colors">
      {/* Top Optional LinkedIn URL Row */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-sky-600 text-white flex items-center justify-center shrink-0">
            <Linkedin className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <span>LinkedIn Profile Sync</span>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                Optional
              </span>
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Add missing certifications, experience, education &amp; skills from LinkedIn
            </p>
          </div>
        </div>

        <div className="flex-1 flex flex-wrap sm:flex-nowrap items-center gap-2">
          <input
            type="url"
            value={linkedinUrl}
            onChange={(e) => onLinkedinUrlChange(e.target.value)}
            placeholder="Optional: https://linkedin.com/in/your-profile"
            aria-label="Optional LinkedIn profile URL"
            className="flex-1 min-w-[200px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 transition"
          />

          {normalizedUrl && (
            <a
              href={`https://${normalizedUrl}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-2 rounded-lg bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-500/30 hover:bg-sky-50 dark:hover:bg-slate-800 transition whitespace-nowrap"
              title="Open your LinkedIn profile to export Save to PDF or copy sections"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Open</span>
            </a>
          )}

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white transition cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{expanded ? 'Hide Sync' : 'Compare & Enrich'}</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${expanded ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {/* Expandable LinkedIn Import + Conflict Detector Drawer */}
      {expanded && (
        <div className="pt-3 border-t border-sky-200/70 dark:border-sky-500/20 space-y-3 animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300 bg-white/80 dark:bg-slate-900/70 rounded-lg px-3 py-2 border border-slate-200/70 dark:border-slate-800">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>
                <strong>100% Browser-Only:</strong> LinkedIn blocks direct scraping, so upload your{' '}
                <strong>LinkedIn &ldquo;Save to PDF&rdquo;</strong> export (<em>More → Save to PDF</em>)
                or paste your LinkedIn Experience, Education, Certifications &amp; Skills below.
              </span>
            </span>

            <button
              type="button"
              disabled={isReadingPdf}
              onClick={() => pdfInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-sky-600 text-white text-[11px] font-semibold hover:bg-slate-800 dark:hover:bg-sky-500 transition cursor-pointer shrink-0"
            >
              <Upload className="w-3 h-3" />
              <span>{isReadingPdf ? 'Reading PDF...' : pdfName ? `Loaded: ${pdfName}` : 'Upload LinkedIn PDF'}</span>
            </button>
            <input
              ref={pdfInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={handleLinkedinPdfUpload}
            />
          </div>

          <textarea
            rows={4}
            value={linkedinText}
            onChange={(e) => {
              setLinkedinText(e.target.value);
              setMergedSuccess(false);
            }}
            placeholder="Or paste your LinkedIn profile text here (Experience, Education, Licenses & certifications, Top Skills)..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 leading-relaxed focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
          />

          {error && (
            <p className="text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" /> {error}
            </p>
          )}

          {!resume && linkedinText.trim() && (
            <p className="text-xs text-amber-700 dark:text-amber-300">
              Upload your CV (PDF/DOCX) above first to compare conflicts and merge missing LinkedIn items!
            </p>
          )}

          {/* Live Conflict & Missing-Item Diff Report */}
          {resume && diff && (linkedinText.trim() || diff.conflicts.length > 0) && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <GitMerge className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>LinkedIn vs. CV Conflict &amp; Missing Data Report</span>
                </h3>
                <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
                    +{diff.totalAdditions} New Item{diff.totalAdditions === 1 ? '' : 's'}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30">
                    {diff.conflicts.length} Conflict{diff.conflicts.length === 1 ? '' : 's'}
                  </span>
                </div>
              </div>

              {/* Missing Additions Checkboxes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {diff.newCertifications.length > 0 && (
                  <label className="flex items-start gap-2 p-2.5 rounded-lg bg-emerald-50/50 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/20 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selection.addCertifications}
                      onChange={(e) => setSelection((s) => ({ ...s, addCertifications: e.target.checked }))}
                      className="mt-0.5 accent-indigo-600"
                    />
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        +{diff.newCertifications.length} New Certification(s)
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                        {diff.newCertifications.join(' · ')}
                      </p>
                    </div>
                  </label>
                )}

                {diff.newExperience.length > 0 && (
                  <label className="flex items-start gap-2 p-2.5 rounded-lg bg-emerald-50/50 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/20 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selection.addExperience}
                      onChange={(e) => setSelection((s) => ({ ...s, addExperience: e.target.checked }))}
                      className="mt-0.5 accent-indigo-600"
                    />
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        +{diff.newExperience.length} New Work Role(s)
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                        {diff.newExperience.map((x) => x.role).join(' · ')}
                      </p>
                    </div>
                  </label>
                )}

                {diff.newEducation.length > 0 && (
                  <label className="flex items-start gap-2 p-2.5 rounded-lg bg-emerald-50/50 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/20 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selection.addEducation}
                      onChange={(e) => setSelection((s) => ({ ...s, addEducation: e.target.checked }))}
                      className="mt-0.5 accent-indigo-600"
                    />
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        +{diff.newEducation.length} New Education Entry
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                        {diff.newEducation.map((x) => x.degree).join(' · ')}
                      </p>
                    </div>
                  </label>
                )}

                {diff.newSkills.length > 0 && (
                  <label className="flex items-start gap-2 p-2.5 rounded-lg bg-emerald-50/50 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/20 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selection.addSkills}
                      onChange={(e) => setSelection((s) => ({ ...s, addSkills: e.target.checked }))}
                      className="mt-0.5 accent-indigo-600"
                    />
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        +{diff.newSkills.length} Missing Skill(s)
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                        {diff.newSkills.join(', ')}
                      </p>
                    </div>
                  </label>
                )}
              </div>

              {/* Field Conflicts Resolver */}
              {diff.conflicts.filter((c) => c.field !== 'linkedin').length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-[11px] font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Conflicts Detected (Choose whether to replace CV value with LinkedIn):</span>
                  </p>
                  {diff.conflicts
                    .filter((c) => c.field !== 'linkedin')
                    .map((conflict) => {
                      const selKey =
                        conflict.field === 'headline'
                          ? 'useLinkedinHeadline'
                          : conflict.field === 'location'
                            ? 'useLinkedinLocation'
                            : 'useLinkedinSummary';
                      const checked = selection[selKey];
                      return (
                        <div
                          key={conflict.field}
                          className="rounded-lg border border-amber-200/80 dark:border-amber-500/30 bg-amber-50/40 dark:bg-amber-950/20 p-2.5 text-[11px] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <p className="font-bold text-slate-800 dark:text-slate-100">{conflict.label}</p>
                            <p className="text-slate-500 dark:text-slate-400 truncate">
                              <strong>CV:</strong> {conflict.cvValue}
                            </p>
                            <p className="text-sky-700 dark:text-sky-300 truncate">
                              <strong>LinkedIn:</strong> {conflict.linkedinValue}
                            </p>
                          </div>
                          <label className="inline-flex items-center gap-1.5 shrink-0 font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                setSelection((s) => ({ ...s, [selKey]: e.target.checked }))
                              }
                              className="accent-sky-600"
                            />
                            <span>Use LinkedIn</span>
                          </label>
                        </div>
                      );
                    })}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleMerge}
                  disabled={diff.totalAdditions === 0 && diff.conflicts.length === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shadow-sm transition cursor-pointer disabled:opacity-50"
                >
                  <GitMerge className="w-3.5 h-3.5" />
                  <span>Merge Selected LinkedIn Data into CV</span>
                </button>

                {mergedSuccess && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" /> LinkedIn data merged! Your CV &amp; ATS score updated.
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
