import React from 'react';
import { HelpCircle, ShieldCheck, ChevronDown, Github, Code2, Cpu } from 'lucide-react';

const FAQS = [
  {
    q: 'Is CVForge ATS really free and 100% private?',
    a: 'Yes. CVForge ATS is 100% free, open source under the MIT License, requires zero API keys or accounts, and runs completely inside your browser. Your phone number, email, photo, and resume never touch a third-party server.',
  },
  {
    q: 'Why do Canva and 2-column resumes fail ATS bots?',
    a: 'Many Applicant Tracking Systems read PDF text strictly left-to-right across the full page width, scrambling sidebar skills into your work experience. CVForge ATS exposes this in ATS X-Ray view and automatically repairs 2-column PDFs into a clean single-column structure.',
  },
  {
    q: 'How does local AI job matching work without API keys?',
    a: 'CVForge ATS runs the quantized Xenova/all-MiniLM-L6-v2 neural model directly in your browser using Transformers.js inside a Web Worker, paired with an instant local TF-IDF and Hard/Soft Skill matcher.',
  },
  {
    q: 'Are exported PDFs genuine text-selectable ATS PDFs?',
    a: 'Yes. Unlike html2canvas screenshot builders that produce unreadable image PDFs, CVForge ATS renders real vector text PDFs with @react-pdf/renderer across Executive Slate, Modern Indigo, and Harvard Classic templates.',
  },
  {
    q: 'What is Optional Local Ollama?',
    a: 'Ollama is a free open-source tool to run local LLMs (like Llama 3 or Gemma) on your own computer without cloud API keys. If Ollama is running on localhost:11434, you can optionally use it to rewrite bullets — otherwise our built-in zero-setup STAR/XYZ Impact Booster works 100% offline.',
  },
  {
    q: 'How can developers contribute on GitHub?',
    a: 'Fork github.com/chirananimnaka/cvforge-ats, run npm install && npm run dev in 30 seconds with zero setup, add new templates or parser improvements, and open a Pull Request.',
  },
];

export const AeoFaqSection: React.FC = () => {
  const [openIdx, setOpenIdx] = React.useState<number | null>(0);

  return (
    <section
      aria-labelledby="faq-heading"
      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden transition-colors duration-300"
    >
      <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <HelpCircle className="w-4 h-4" />
          </div>
          <div>
            <h2 id="faq-heading" className="text-sm font-bold text-slate-900 dark:text-white">
              Frequently Asked Questions &amp; Privacy Architecture
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Transparent, verifiable open-source engineering — built for job seekers &amp; engineers
            </p>
          </div>
        </div>

        <a
          href="https://github.com/chirananimnaka/cvforge-ats"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
        >
          <Github className="w-3.5 h-3.5" />
          <span>Inspect Source Code</span>
        </a>
      </div>

      {/* E-E-A-T Trust Strip */}
      <div className="px-5 py-3.5 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="flex items-center gap-2.5 text-xs">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span className="text-slate-700 dark:text-slate-300">
            <strong>Zero Data Collection:</strong> Auditable client-side architecture
          </span>
        </div>
        <div className="flex items-center gap-2.5 text-xs">
          <Cpu className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
          <span className="text-slate-700 dark:text-slate-300">
            <strong>Real Local AI:</strong> Transformers.js + Web Workers
          </span>
        </div>
        <div className="flex items-center gap-2.5 text-xs">
          <Code2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <span className="text-slate-700 dark:text-slate-300">
            <strong>MIT Open Source:</strong> Built by Chirana Nimnaka
          </span>
        </div>
      </div>

      {/* Accordion Q&A */}
      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {FAQS.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <article key={item.q} className="px-5">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {item.q}
                </h3>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-indigo-600 dark:text-indigo-400' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <p className="pb-4 text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-4xl">
                  {item.a}
                </p>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
};
