import React from 'react';
import { pdf } from '@react-pdf/renderer';
import {
  Download,
  ExternalLink,
  FileCheck2,
  LayoutTemplate,
  FileJson,
  CheckCircle2,
} from 'lucide-react';
import type { PdfTemplateId, ResumeData, SectionId } from '../types/resume';
import { ResumePdfDocument } from '../pdf/ResumePdfDocument';

interface PdfPreviewExportProps {
  resume: ResumeData;
  template: PdfTemplateId;
  onTemplateChange: (t: PdfTemplateId) => void;
}

export const PdfPreviewExport: React.FC<PdfPreviewExportProps> = ({
  resume,
  template,
  onTemplateChange,
}) => {
  const [isExporting, setIsExporting] = React.useState(false);
  const [exportSuccess, setExportSuccess] = React.useState(false);

  const generatePdfBlob = async (): Promise<Blob> => {
    const doc = <ResumePdfDocument resume={resume} template={template} />;
    return await pdf(doc).toBlob();
  };

  const handleDownloadPdf = async () => {
    setIsExporting(true);
    setExportSuccess(false);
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
    } finally {
      setIsExporting(false);
    }
  };

  const handleOpenPdfTab = async () => {
    setIsExporting(true);
    try {
      const blob = await generatePdfBlob();
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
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

  const isModern = template === 'modern-photo';
  const c = resume.contact;
  const line1 = [c.email, c.phone, c.location].filter(Boolean).join(' • ');
  const line2 = [c.linkedin, c.github, c.website].filter(Boolean).join(' • ');

  const renderPreviewSection = (sec: SectionId) => {
    const headingClass = isModern
      ? 'text-[11px] font-bold uppercase tracking-wider text-blue-900 border-b border-slate-300 pb-0.5 mb-2'
      : 'text-[11px] font-bold uppercase tracking-wide text-black border-b border-black pb-0.5 mb-1.5 font-serif';

    switch (sec) {
      case 'summary':
        if (!resume.summary.trim()) return null;
        return (
          <div key="summary" className="mb-3.5">
            <h4 className={headingClass}>Professional Summary</h4>
            <p className="text-[11px] text-slate-800 leading-relaxed">{resume.summary}</p>
          </div>
        );

      case 'experience':
        if (resume.experience.length === 0) return null;
        return (
          <div key="experience" className="mb-3.5">
            <h4 className={headingClass}>Work Experience</h4>
            <div className="space-y-2.5">
              {resume.experience.map((exp) => (
                <div key={exp.id}>
                  <div className="flex justify-between items-baseline gap-2">
                    <span className="text-[11.5px] font-bold text-slate-900">{exp.role}</span>
                    <span className="text-[10px] text-slate-500 shrink-0">
                      {[exp.startDate, exp.endDate].filter(Boolean).join(' – ')}
                    </span>
                  </div>
                  <p className="text-[10.5px] text-slate-600 mb-1">
                    {[exp.company, exp.location].filter(Boolean).join(' | ')}
                  </p>
                  <ul className="list-disc pl-4 space-y-0.5 text-[10.5px] text-slate-800 leading-snug">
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
          <div key="projects" className="mb-3.5">
            <h4 className={headingClass}>Key Projects</h4>
            <div className="space-y-2">
              {resume.projects.map((p) => (
                <div key={p.id}>
                  <div className="flex justify-between items-baseline gap-2">
                    <span className="text-[11.5px] font-bold text-slate-900">{p.name}</span>
                    {p.link && <span className="text-[10px] text-slate-500">{p.link}</span>}
                  </div>
                  {p.techStack && <p className="text-[10.5px] text-slate-600 mb-0.5">{p.techStack}</p>}
                  <ul className="list-disc pl-4 space-y-0.5 text-[10.5px] text-slate-800 leading-snug">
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
          <div key="skills" className="mb-3.5">
            <h4 className={headingClass}>Technical Skills</h4>
            <div className="space-y-1 text-[10.5px]">
              {resume.skills.map((g) => (
                <p key={g.id}>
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
          <div key="education" className="mb-3.5">
            <h4 className={headingClass}>Education</h4>
            <div className="space-y-1.5">
              {resume.education.map((edu) => (
                <div key={edu.id}>
                  <div className="flex justify-between items-baseline gap-2">
                    <span className="text-[11px] font-bold text-slate-900">{edu.degree}</span>
                    <span className="text-[10px] text-slate-500">{edu.graduationDate}</span>
                  </div>
                  <p className="text-[10.5px] text-slate-600">
                    {[edu.institution, edu.location, edu.gpa ? `GPA: ${edu.gpa}` : '']
                      .filter(Boolean)
                      .join(' | ')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        );

      case 'certifications':
        if (resume.certifications.filter((x) => x.trim()).length === 0) return null;
        return (
          <div key="certifications" className="mb-3.5">
            <h4 className={headingClass}>Certifications</h4>
            <ul className="list-disc pl-4 space-y-0.5 text-[10.5px] text-slate-800">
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
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
      <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
            4
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Live Preview &amp; Export ATS-Safe PDF
            </h2>
            <p className="text-xs text-slate-500">
              100% real selectable vector text PDF (@react-pdf/renderer) — never an image screenshot
            </p>
          </div>
        </div>

        {/* Template Switcher */}
        <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
          <button
            type="button"
            onClick={() => onTemplateChange('modern-photo')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              isModern ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutTemplate className="w-3.5 h-3.5" />
            <span>Modern Executive (Photo)</span>
          </button>
          <button
            type="button"
            onClick={() => onTemplateChange('classic-ats')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              !isModern ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>Harvard / Jake&apos;s Classic</span>
          </button>
        </div>
      </div>

      {/* Export Action Bar */}
      <div className="px-5 py-3 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isExporting}
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 shadow-sm transition cursor-pointer disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            <span>{isExporting ? 'Generating Vector PDF...' : 'Download ATS-Safe PDF'}</span>
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={handleOpenPdfTab}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white text-slate-700 border border-slate-200 text-xs font-semibold hover:bg-slate-100 transition cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Inspect Real PDF</span>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white text-slate-600 border border-slate-200 text-xs font-medium hover:bg-slate-100 transition cursor-pointer"
          >
            <FileJson className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
        </div>

        {exportSuccess && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="w-4 h-4" /> Real text-selectable PDF downloaded!
          </span>
        )}
      </div>

      {/* Live Paper Preview */}
      <div className="p-5 sm:p-7 bg-slate-100/80 flex justify-center">
        <div
          className={`w-full max-w-[740px] bg-white shadow-lg border border-slate-200 rounded-sm p-7 sm:p-10 ${
            isModern ? 'font-sans' : 'font-serif'
          }`}
        >
          {isModern ? (
            <div className="flex items-center justify-between gap-4 border-b-2 border-blue-900 pb-3.5 mb-4">
              <div className="min-w-0">
                <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  {c.fullName || 'Your Full Name'}
                </h3>
                {c.headline && (
                  <p className="text-xs font-bold text-blue-700 mt-0.5">{c.headline}</p>
                )}
                {line1 && <p className="text-[10.5px] text-slate-600 mt-1.5">{line1}</p>}
                {line2 && <p className="text-[10.5px] text-slate-600">{line2}</p>}
              </div>

              {resume.showPhoto && resume.photoDataUrl && (
                <img
                  src={resume.photoDataUrl}
                  alt="Candidate profile"
                  className="w-20 h-20 rounded-lg object-cover border-2 border-slate-200 shadow-xs shrink-0"
                />
              )}
            </div>
          ) : (
            <div className="text-center border-b border-black pb-2.5 mb-4">
              <h3 className="text-2xl font-bold text-black tracking-wide">
                {c.fullName || 'Your Full Name'}
              </h3>
              {c.headline && <p className="text-xs italic text-slate-700 mt-0.5">{c.headline}</p>}
              <p className="text-[10.5px] text-slate-800 mt-1">
                {[line1, line2].filter(Boolean).join(' • ')}
              </p>
            </div>
          )}

          {resume.sectionOrder.map((sec) => renderPreviewSection(sec))}
        </div>
      </div>
    </section>
  );
};
