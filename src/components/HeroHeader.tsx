import React from 'react';
import {
  ShieldCheck,
  Sparkles,
  Github,
  Lock,
  Cpu,
  History,
  Save,
  Sun,
  Moon,
  ArrowDown,
  FileCheck2,
  ScanEye,
  Wand2,
  Check,
} from 'lucide-react';
import type { SavedVersion } from '../types/resume';

interface HeroHeaderProps {
  onLoadSample: () => void;
  onSaveVersion: () => void;
  savedVersions: SavedVersion[];
  onLoadVersion: (v: SavedVersion) => void;
  onDeleteVersion: (id: string) => void;
  hasResume: boolean;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  justSaved: boolean;
}

export const HeroHeader: React.FC<HeroHeaderProps> = ({
  onLoadSample,
  onSaveVersion,
  savedVersions,
  onLoadVersion,
  onDeleteVersion,
  hasResume,
  theme,
  onToggleTheme,
  justSaved,
}) => {
  const [showVersions, setShowVersions] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  // Close Saved Snapshots dropdown on outside click or Escape key
  React.useEffect(() => {
    if (!showVersions) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowVersions(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowVersions(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showVersions]);

  return (
    <>
      {/* Compact 64px sticky navbar — never overflows on 390px mobile or wraps on desktop */}
      <nav className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-950/85 backdrop-blur-xl transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
          {/* Brand */}
          <a href="#top" className="flex items-center gap-2 group shrink-0 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-indigo-600 via-blue-600 to-sky-500 text-white flex items-center justify-center shadow-md shadow-indigo-500/20 font-extrabold text-xs sm:text-sm tracking-tight group-hover:scale-105 transition-transform shrink-0">
              CV
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-slate-900 dark:text-white tracking-tight text-sm sm:text-base whitespace-nowrap">
                  CVForge ATS
                </span>
                <span className="hidden lg:inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 whitespace-nowrap">
                  <Lock className="w-3 h-3" /> 100% Local
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden xl:block whitespace-nowrap">
                Privacy-First ATS Resume Optimizer · Zero API Keys
              </p>
            </div>
          </a>

          {/* Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 border border-indigo-200 dark:border-indigo-500/30 transition cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">Try Sample Messy CV</span>
              <span className="md:hidden">Sample</span>
            </button>

            {hasResume && (
              <button
                type="button"
                onClick={onSaveVersion}
                className="inline-flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition cursor-pointer whitespace-nowrap"
                title="Save snapshot locally in browser IndexedDB"
                aria-label="Save local snapshot"
              >
                {justSaved ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : (
                  <Save className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="hidden sm:inline">{justSaved ? 'Saved!' : 'Save'}</span>
              </button>
            )}

            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setShowVersions((s) => !s)}
                aria-expanded={showVersions}
                aria-haspopup="menu"
                aria-label={`Saved local CV versions (${savedVersions.length})`}
                className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition cursor-pointer whitespace-nowrap"
                title="Saved local CV versions"
              >
                <History className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Saved ({savedVersions.length})</span>
              </button>

              {showVersions && (
                <div className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-2rem)] bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 p-3 z-50 animate-fade-up">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                      Local Snapshots (IndexedDB)
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowVersions(false)}
                      className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  {savedVersions.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400 py-3 text-center">
                      No snapshots saved yet. Click &ldquo;Save&rdquo; anytime.
                    </p>
                  ) : (
                    <ul className="space-y-1.5 max-h-60 overflow-y-auto">
                      {savedVersions.map((v) => (
                        <li
                          key={v.id}
                          className="flex items-center justify-between gap-2 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-100 dark:border-slate-800"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onLoadVersion(v);
                              setShowVersions(false);
                            }}
                            className="text-left flex-1 min-w-0 cursor-pointer"
                          >
                            <p className="text-xs font-medium text-slate-800 dark:text-slate-100 truncate">
                              {v.name}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {new Date(v.updatedAt).toLocaleString()}
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteVersion(v.id)}
                            className="text-[11px] text-rose-500 hover:text-rose-400 px-1.5 py-0.5 cursor-pointer"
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

            {/* Dark / Light Mode Toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="p-1.5 sm:p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <a
              href="https://github.com/chirananimnaka/cvforge-ats"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition whitespace-nowrap shrink-0"
              title="Star CVForge ATS on GitHub"
              aria-label="Star CVForge ATS on GitHub"
            >
              <Github className="w-4 h-4 shrink-0" />
              <span className="hidden lg:inline">Star on GitHub</span>
            </a>
          </div>
        </div>
      </nav>

      {/* Non-sticky Hero Banner on homepage (scrolls naturally!) */}
      {!hasResume && (
        <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 text-white border-b border-slate-800/80">
          <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-indigo-500/20 blur-3xl animate-glow-pulse" />
          <div className="pointer-events-none absolute -bottom-24 right-0 w-96 h-96 rounded-full bg-sky-500/20 blur-3xl animate-glow-pulse" />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-10">
              <div className="max-w-2xl animate-fade-up">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-indigo-200 mb-4 backdrop-blur-sm">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>100% Browser-Only · Zero API Keys · Free &amp; Open Source</span>
                </div>

                <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.12]">
                  Turn Your Old CV Into an{' '}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-sky-300 to-emerald-300">
                    Interview-Winning ATS Resume
                  </span>
                </h1>

                <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                  Upload your existing PDF or DOCX resume. CVForge automatically extracts your text
                  and profile photo, exposes hidden Canva/multi-column traps in ATS X-Ray view,
                  matches keywords locally with in-browser AI, and exports a real vector PDF.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <a
                    href="#workspace"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-bold shadow-lg shadow-indigo-500/30 hover:-translate-y-0.5 transition-all"
                  >
                    <span>Optimize My CV Now</span>
                    <ArrowDown className="w-4 h-4" />
                  </a>
                  <button
                    type="button"
                    onClick={onLoadSample}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-sm font-semibold backdrop-blur-sm hover:-translate-y-0.5 transition-all cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>Try Sample Messy CV</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3 w-full lg:w-80 shrink-0 animate-fade-up-delay-1">
                <div className="flex items-start gap-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl p-4 backdrop-blur-md transition">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white">100% Local Privacy</p>
                    <p className="text-[11px] text-slate-300 mt-0.5">
                      Your phone, photo &amp; CV never leave your browser.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl p-4 backdrop-blur-md transition">
                  <div className="w-9 h-9 rounded-xl bg-sky-500/20 text-sky-300 flex items-center justify-center shrink-0">
                    <Cpu className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white">Local AI Matching</p>
                    <p className="text-[11px] text-slate-300 mt-0.5">
                      Transformers.js (MiniLM-L6-v2) runs in a Web Worker.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl p-4 backdrop-blur-md transition sm:col-span-2 lg:col-span-1">
                  <div className="w-9 h-9 rounded-xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center shrink-0">
                    <FileCheck2 className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white">Auto Photo + Vector PDF</p>
                    <p className="text-[11px] text-slate-300 mt-0.5">
                      3 recruiter-ready templates, 100% selectable text PDF.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-10 pt-8 border-t border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-3 animate-fade-up-delay-2">
              {[
                { icon: ScanEye, step: 'Step 1', title: 'Upload & ATS X-Ray', desc: 'Extract text + photo from PDF/DOCX' },
                { icon: Cpu, step: 'Step 2', title: 'Local AI Job Match', desc: 'Score against any JD offline' },
                { icon: Wand2, step: 'Step 3', title: 'Boost & Rearrange', desc: 'Drag sections & STAR/XYZ bullets' },
                { icon: FileCheck2, step: 'Step 4', title: 'Export Real PDF', desc: 'Executive Slate, Indigo & Classic' },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl bg-white/5 border border-white/10 px-3.5 py-3 flex items-start gap-2.5"
                >
                  <item.icon className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                      {item.step}
                    </p>
                    <p className="text-xs font-bold text-white">{item.title}</p>
                    <p className="text-[11px] text-slate-400">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
};
