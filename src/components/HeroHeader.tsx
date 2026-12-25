import React from 'react';
import { ShieldCheck, Sparkles, Github, Lock, Cpu, History, Save } from 'lucide-react';
import type { SavedVersion } from '../types/resume';

interface HeroHeaderProps {
  onLoadSample: () => void;
  onSaveVersion: () => void;
  savedVersions: SavedVersion[];
  onLoadVersion: (v: SavedVersion) => void;
  onDeleteVersion: (id: string) => void;
  hasResume: boolean;
}

export const HeroHeader: React.FC<HeroHeaderProps> = ({
  onLoadSample,
  onSaveVersion,
  savedVersions,
  onLoadVersion,
  onDeleteVersion,
  hasResume,
}) => {
  const [showVersions, setShowVersions] = React.useState(false);

  return (
    <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-md sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-700 text-white flex items-center justify-center shadow-sm font-bold text-sm tracking-tight">
            CV
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 tracking-tight text-base">CVForge ATS</span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <Lock className="w-3 h-3" /> 100% Local
              </span>
            </div>
            <p className="text-[11px] text-slate-500 hidden md:block">
              Privacy-First ATS Resume Optimizer · Zero API Keys
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Try Sample Messy CV</span>
          </button>

          {hasResume && (
            <button
              type="button"
              onClick={onSaveVersion}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white text-slate-700 hover:bg-slate-50 border border-slate-200 transition cursor-pointer"
              title="Save snapshot locally in browser IndexedDB"
            >
              <Save className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Save Snapshot</span>
            </button>
          )}

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowVersions((s) => !s)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white text-slate-700 hover:bg-slate-50 border border-slate-200 transition cursor-pointer"
              title="Saved local CV versions"
            >
              <History className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Saved ({savedVersions.length})</span>
            </button>

            {showVersions && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-xl border border-slate-200 p-3 z-50">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-800">Local Snapshots (IndexedDB)</span>
                  <button
                    type="button"
                    onClick={() => setShowVersions(false)}
                    className="text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                {savedVersions.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3 text-center">
                    No snapshots saved yet. Click &ldquo;Save Snapshot&rdquo; anytime.
                  </p>
                ) : (
                  <ul className="space-y-1.5 max-h-60 overflow-y-auto">
                    {savedVersions.map((v) => (
                      <li
                        key={v.id}
                        className="flex items-center justify-between gap-2 p-2 rounded-lg hover:bg-slate-50 border border-slate-100"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onLoadVersion(v);
                            setShowVersions(false);
                          }}
                          className="text-left flex-1 min-w-0 cursor-pointer"
                        >
                          <p className="text-xs font-medium text-slate-800 truncate">{v.name}</p>
                          <p className="text-[10px] text-slate-400">
                            {new Date(v.updatedAt).toLocaleString()}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteVersion(v.id)}
                          className="text-[11px] text-rose-500 hover:text-rose-700 px-1.5 py-0.5 cursor-pointer"
                        >
                          Delete
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <a
            href="https://github.com/chirananimnaka/cvforge-ats"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
            title="View Open-Source Repository on GitHub"
          >
            <Github className="w-4 h-4" />
            <span className="hidden md:inline">GitHub</span>
          </a>
        </div>
      </div>

      {/* Compact value strip on first view */}
      {!hasResume && (
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-11 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-indigo-200 mb-3">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Your CV never leaves your browser · No accounts · No API keys</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                Turn Your Old CV Into an{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 to-cyan-300">
                  Interview-Winning ATS Resume
                </span>
              </h1>
              <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
                Upload your existing PDF or DOCX resume. CVForge automatically extracts your text and
                profile photo, exposes ATS parsing traps in X-Ray view, scores your match against any
                Job Description locally, and exports a clean, 100% text-selectable PDF.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2.5 w-full lg:w-72 shrink-0">
              <div className="flex items-center gap-2.5 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5">
                <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-xs text-slate-200">100% Browser-Only Privacy</span>
              </div>
              <div className="flex items-center gap-2.5 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5">
                <Cpu className="w-4 h-4 text-cyan-400 shrink-0" />
                <span className="text-xs text-slate-200">Local AI Matching (Transformers.js)</span>
              </div>
              <div className="flex items-center gap-2.5 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5">
                <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="text-xs text-slate-200">Auto Photo Extraction + Real PDF</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
