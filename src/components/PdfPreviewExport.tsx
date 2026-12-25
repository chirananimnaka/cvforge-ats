import React from 'react';
import { pdf } from '@react-pdf/renderer';
import {
  Download,
  ExternalLink,
  FileCheck2,
  LayoutTemplate,
  FileJson,
  Upload,
  CheckCircle2,
  Crown,
} from 'lucide-react';
import type { PdfTemplateId, ResumeData, SectionId } from '../types/resume';
import { ResumePdfDocument } from '../pdf/ResumePdfDocument';

interface PdfPreviewExportProps {
  resume: ResumeData;
  template: PdfTemplateId;
  onTemplateChange: (t: PdfTemplateId) => void;
  onImportJson: (data: ResumeData) => void;
}

export const PdfPreviewExport: React.FC<PdfPreviewExportProps> = ({
  resume,
  template,
  onTemplateChange,
  onImportJson,
}) => {
  const [isExporting, setIsExporting] = React.useState(false);
  const [exportSuccess, setExportSuccess] = React.useState(false);
  const [exportError, setExportError] = React.useState<string | null>(null);
  const jsonInputRef = React.useRef<HTMLInputElement>(null);

  const generatePdfBlob = async (): Promise<Blob> => {
    const doc = <ResumePdfDocument resume={resume} template={template} />;
    return await pdf(doc).toBlob();
  };

  const handleDownloadPdf = async () => {
    setIsExporting(true);
    setExportSuccess(false);
    setExportError(null);
    try {
      const blob = await generatePdfBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const safeName = (resume.contact.fullName || 'Resume').replace(/[^a-zA-Z0-9]+/g, '_');
      a.href = url;
      a.download = `${safeName}_ATS_Optimized_CV.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 3500);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Failed to generate PDF.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleOpenPdfTab = async () => {
    setIsExporting(true);
    setExportError(null);
    // Open tab synchronously to avoid browser popup blockers
    const previewWin = window.open('', '_blank', 'noopener,noreferrer');
    try {
      const blob = await generatePdfBlob();
      const url = URL.createObjectURL(blob);
      if (previewWin) {
        previewWin.location.href = url;
      } else {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      previewWin?.close();
      setExportError(err instanceof Error ? err.message : 'Failed to open PDF preview.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(resume, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(resume.contact.fullName || 'resume').replace(/\s+/g, '_')}_cvforge.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const handleImportJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setExportError(null);
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<ResumeData>;
        if (!parsed || !parsed.contact || typeof parsed.contact !== 'object') {
          throw new Error('Invalid CVForge JSON file.');
        }
        const normalized: ResumeData = {
          contact: {
            fullName: parsed.contact.fullName || '',
            headline: parsed.contact.headline || '',
            email: parsed.contact.email || '',
            phone: parsed.contact.phone || '',
            location: parsed.contact.location || '',
            linkedin: parsed.contact.linkedin || '',
            github: parsed.contact.github || '',
            website: parsed.contact.website || '',
          },
          summary: typeof parsed.summary === 'string' ? parsed.summary : '',
          experience: Array.isArray(parsed.experience) ? parsed.experience : [],
          projects: Array.isArray(parsed.projects) ? parsed.projects : [],
          skills: Array.isArray(parsed.skills) ? parsed.skills : [],
          education: Array.isArray(parsed.education) ? parsed.education : [],
          certifications: Array.isArray(parsed.certifications) ? parsed.certifications : [],
          sectionOrder:
            Array.isArray(parsed.sectionOrder) && parsed.sectionOrder.length > 0
              ? parsed.sectionOrder
              : ['summary', 'experience', 'projects', 'skills', 'education', 'certifications'],
          photoDataUrl: typeof parsed.photoDataUrl === 'string' ? parsed.photoDataUrl : null,
          showPhoto: Boolean(parsed.showPhoto && parsed.photoDataUrl),
        };
        onImportJson(normalized);
      } catch {
        setExportError('Invalid JSON backup file. Please choose a file exported from CVForge ATS.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const isExecutive = template === 'executive-slate';
  const isModern = template === 'modern-photo';
  const c = resume.contact;
  const line1 = [c.email, c.phone, c.location].filter(Boolean).join(' • ');
  const line2 = [c.linkedin, c.github, c.website].filter(Boolean).join(' • ');

  const renderSectionHeading = (title: string) => {
    if (isExecutive) {
      return (
        <div className="flex items-center gap-2 border-b border-slate-200 pb-1 mb-2.5">
          <span className="w-1.5 h-1.5 rounded-full bg-sky-600 shrink-0" />
          <h4 className="text-[11px] font-bold uppercase tracking-widest text-slate-900">
            {title}
          </h4>
        </div>
      );
    }
    if (isModern) {
      return (
        <h4 className="text-[11px] font-bold uppercase tracking-wider text-indigo-800 border-b border-indigo-100 pb-1 mb-2">
          {title}
        </h4>
      );
    }
    return (
      <h4 className="text-[11px] font-bold uppercase tracking-wide text-black border-b border-black pb-0.5 mb-1.5 font-serif">
        {title}
      </h4>
    );
  };

  const renderPreviewSection = (sec: SectionId) => {
    const dateClass = isExecutive
      ? 'text-[10px] font-semibold text-sky-700 shrink-0'
      : isModern
        ? 'text-[10px] font-semibold text-indigo-600 shrink-0'
        : 'text-[10px] italic text-slate-600 shrink-0';

    switch (sec) {
      case 'summary':
        if (!resume.summary.trim()) return null;
        return (
          <div key="summary" className="mb-4">
            {renderSectionHeading('Professional Summary')}
            <p
              className={`text-[11px] text-slate-700 leading-relaxed ${
                isExecutive ? 'bg-slate-50 border-l-[3px] border-sky-600 px-3 py-2 rounded-r' : ''
              }`}
            >
              {resume.summary}
            </p>
          </div>
        );

      case 'experience':
        if (resume.experience.length === 0) return null;
        return (
          <div key="experience" className="mb-4">
            {renderSectionHeading('Work Experience')}
            <div className="space-y-3">
              {resume.experience.map((exp) => (
                <div key={exp.id}>
                  <div className="flex justify-between items-baseline gap-2">
                    <span className="text-[12px] font-bold text-slate-900">{exp.role}</span>
                    <span className={dateClass}>
                      {[exp.startDate, exp.endDate].filter(Boolean).join(' – ')}
                    </span>
                  </div>
                  {(exp.company || exp.location) && (
                    <p className="text-[10.5px] font-medium text-slate-600 mb-1">
                      {[exp.company, exp.location].filter(Boolean).join(' | ')}
                    </p>
                  )}
                  <ul
                    className={`list-disc pl-4 space-y-0.5 text-[10.5px] text-slate-700 leading-snug ${
                      isExecutive
                        ? 'marker:text-sky-600'
                        : isModern
                          ? 'marker:text-indigo-600'
                          : 'marker:text-black'
                    }`}
                  >
                    {exp.bullets
                      .filter((b) => b.trim())
                      .map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        );

      case 'projects':
        if (resume.projects.length === 0) return null;
        return (
          <div key="projects" className="mb-4">
            {renderSectionHeading('Key Projects')}
            <div className="space-y-2.5">
              {resume.projects.map((p) => (
                <div key={p.id}>
                  <div className="flex justify-between items-baseline gap-2">
                    <span className="text-[11.5px] font-bold text-slate-900">{p.name}</span>
                    {p.link && <span className={dateClass}>{p.link}</span>}
                  </div>
                  {p.techStack && (
                    <p className="text-[10.5px] text-slate-600 mb-0.5">{p.techStack}</p>
                  )}
                  <ul className="list-disc pl-4 space-y-0.5 text-[10.5px] text-slate-700 leading-snug">
                    {p.bullets
                      .filter((b) => b.trim())
                      .map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        );

      case 'skills':
        if (resume.skills.length === 0) return null;
        return (
          <div key="skills" className="mb-4">
            {renderSectionHeading('Technical Skills')}
            <div className="space-y-1.5 text-[10.5px]">
              {resume.skills.map((g) => (
                <p key={g.id} className="leading-relaxed">
                  <span className="font-bold text-slate-900">{g.category}: </span>
                  <span className="text-slate-700">{g.items.join(', ')}</span>
                </p>
              ))}
            </div>
          </div>
        );

      case 'education':
        if (resume.education.length === 0) return null;
        return (
          <div key="education" className="mb-4">
            {renderSectionHeading('Education')}
            <div className="space-y-2">
              {resume.education.map((edu) => (
                <div key={edu.id}>
                  <div className="flex justify-between items-baseline gap-2">
                    <span className="text-[11.5px] font-bold text-slate-900">{edu.degree}</span>
                    <span className={dateClass}>{edu.graduationDate}</span>
                  </div>
                  {(edu.institution || edu.location || edu.gpa) && (
                    <p className="text-[10.5px] text-slate-600">
                      {[edu.institution, edu.location, edu.gpa ? `GPA: ${edu.gpa}` : '']
                        .filter(Boolean)
                        .join(' | ')}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        );

      case 'certifications':
        if (resume.certifications.filter((x) => x.trim()).length === 0) return null;
        return (
          <div key="certifications" className="mb-4">
            {renderSectionHeading('Certifications')}
            <ul className="list-disc pl-4 space-y-0.5 text-[10.5px] text-slate-700">
              {resume.certifications
                .filter((x) => x.trim())
                .map((cert, i) => (
                  <li key={i}>{cert}</li>
                ))}
            </ul>
          </div>
        );
    }
  };

  return (
    <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col animate-fade-up transition-colors duration-300">
      <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shadow-xs">
            4
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Live Preview &amp; Export ATS-Safe PDF
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              3 recruiter-grade templates · 100% real vector selectable text PDF
            </p>
          </div>
        </div>

        {/* 3-Template Switcher */}
        <div className="inline-flex flex-wrap rounded-xl bg-slate-100 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700 gap-0.5">
          <button
            type="button"
            onClick={() => onTemplateChange('executive-slate')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              isExecutive
                ? 'bg-slate-900 dark:bg-sky-500 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Crown className="w-3.5 h-3.5" />
            <span>Executive Slate</span>
          </button>
          <button
            type="button"
            onClick={() => onTemplateChange('modern-photo')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              isModern
                ? 'bg-white dark:bg-indigo-600 text-indigo-700 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <LayoutTemplate className="w-3.5 h-3.5" />
            <span>Modern Indigo</span>
          </button>
          <button
            type="button"
            onClick={() => onTemplateChange('classic-ats')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              template === 'classic-ats'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>Harvard Classic</span>
          </button>
        </div>
      </div>

      {/* Export Action Bar */}
      <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isExporting}
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-sm hover:-translate-y-0.5 transition-all cursor-pointer disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            <span>{isExporting ? 'Generating Vector PDF...' : 'Download ATS-Safe PDF'}</span>
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={handleOpenPdfTab}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Inspect Real PDF</span>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <FileJson className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => jsonInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import JSON</span>
          </button>
          <input
            ref={jsonInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleImportJsonFile}
          />
        </div>

        {exportSuccess && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="w-4 h-4" /> Real text-selectable PDF downloaded!
          </span>
        )}
        {exportError && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
            {exportError}
          </span>
        )}
      </div>

      {/* Live Paper Preview (Always crisp white paper for true PDF WYSIWYG accuracy) */}
      <div className="p-5 sm:p-7 bg-slate-100/90 dark:bg-slate-950/70 flex justify-center">
        <div
          className={`w-full max-w-[740px] bg-white text-slate-900 shadow-2xl border border-slate-200 dark:border-slate-700 rounded-sm overflow-hidden transition-all duration-300 ${
            isExecutive || isModern ? 'font-sans' : 'font-serif'
          }`}
        >
          {isExecutive ? (
            <>
              <div className="bg-slate-900 text-white px-8 py-6 flex items-center justify-between gap-5">
                <div className="min-w-0">
                  <h3 className="text-2xl font-extrabold tracking-wide leading-tight">
                    {c.fullName || 'Your Full Name'}
                  </h3>
                  {c.headline && (
                    <p className="text-xs font-bold text-sky-400 mt-1">{c.headline}</p>
                  )}
                  {line1 && <p className="text-[10.5px] text-slate-300 mt-2">{line1}</p>}
                  {line2 && <p className="text-[10.5px] text-slate-300 mt-0.5">{line2}</p>}
                </div>

                {resume.showPhoto && resume.photoDataUrl && (
                  <img
                    src={resume.photoDataUrl}
                    alt="Candidate profile"
                    className="w-20 h-20 rounded-xl object-cover border-2 border-sky-400 shadow-md shrink-0"
                  />
                )}
              </div>
              <div className="p-8">{resume.sectionOrder.map((sec) => renderPreviewSection(sec))}</div>
            </>
          ) : isModern ? (
            <div className="p-8">
              <div className="flex items-center justify-between gap-4 border-l-4 border-indigo-600 pl-4 py-1 mb-5">
                <div className="min-w-0">
                  <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight leading-tight">
                    {c.fullName || 'Your Full Name'}
                  </h3>
                  {c.headline && (
                    <p className="text-xs font-bold text-indigo-600 mt-1">{c.headline}</p>
                  )}
                  {line1 && <p className="text-[10.5px] text-slate-600 mt-1.5">{line1}</p>}
                  {line2 && <p className="text-[10.5px] text-slate-600 mt-0.5">{line2}</p>}
                </div>

                {resume.showPhoto && resume.photoDataUrl && (
                  <img
                    src={resume.photoDataUrl}
                    alt="Candidate profile"
                    className="w-20 h-20 rounded-xl object-cover border-2 border-indigo-200 shadow-xs shrink-0"
                  />
                )}
              </div>
              {resume.sectionOrder.map((sec) => renderPreviewSection(sec))}
            </div>
          ) : (
            <div className="p-8">
              <div className="text-center border-b border-black pb-3 mb-4">
                <h3 className="text-2xl font-bold text-black tracking-wide leading-tight">
                  {c.fullName || 'Your Full Name'}
                </h3>
                {c.headline && (
                  <p className="text-xs italic text-slate-700 mt-1">{c.headline}</p>
                )}
                <p className="text-[10.5px] text-slate-800 mt-1.5">
                  {[line1, line2].filter(Boolean).join(' • ')}
                </p>
              </div>
              {resume.sectionOrder.map((sec) => renderPreviewSection(sec))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
