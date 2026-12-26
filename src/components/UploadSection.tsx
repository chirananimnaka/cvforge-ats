import React from 'react';
import {
  UploadCloud,
  FileText,
  ScanEye,
  AlertTriangle,
  CheckCircle2,
  Camera,
  ImagePlus,
  Sparkles,
  Eye,
  EyeOff,
  Copy,
  Check,
} from 'lucide-react';
import type { ExtractedImage, ParsedDocument, ResumeData } from '../types/resume';
import { resumeToPlainText } from '../engines/resumeStructurer';
import { LinkedInEnrichPanel } from './LinkedInEnrichPanel';

interface UploadSectionProps {
  parsedDoc: ParsedDocument | null;
  resume: ResumeData | null;
  isParsing: boolean;
  parseError: string | null;
  linkedinUrl: string;
  onLinkedinUrlChange: (url: string) => void;
  onApplyLinkedinMerge: (merged: ResumeData) => void;
  onFileSelected: (file: File) => void;
  onLoadSample: () => void;
  onSelectPhoto: (dataUrl: string | null) => void;
  onToggleShowPhoto: (show: boolean) => void;
  onUploadCustomPhoto: (dataUrl: string) => void;
}

export const UploadSection: React.FC<UploadSectionProps> = ({
  parsedDoc,
  resume,
  isParsing,
  parseError,
  linkedinUrl,
  onLinkedinUrlChange,
  onApplyLinkedinMerge,
  onFileSelected,
  onLoadSample,
  onSelectPhoto,
  onToggleShowPhoto,
  onUploadCustomPhoto,
}) => {
  const [dragActive, setDragActive] = React.useState(false);
  const [showXray, setShowXray] = React.useState(true);
  const [copied, setCopied] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const photoInputRef = React.useRef<HTMLInputElement>(null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const rawUrl = reader.result;
      // Convert WebP or other formats to PNG via canvas so @react-pdf/renderer always renders it cleanly
      if (/^data:image\/(png|jpe?g);base64,/i.test(rawUrl)) {
        onUploadCustomPhoto(rawUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || 300;
          canvas.height = img.naturalHeight || 300;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0);
            onUploadCustomPhoto(canvas.toDataURL('image/png'));
            return;
          }
        } catch {
          // Fallback
        }
        onUploadCustomPhoto(rawUrl);
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  };

  const cleanPlainText = resume ? resumeToPlainText(resume) : '';
  const wordCount = cleanPlainText ? cleanPlainText.split(/\s+/).filter(Boolean).length : 0;

  const handleCopyCleanText = async () => {
    if (!cleanPlainText) return;
    try {
      await navigator.clipboard.writeText(cleanPlainText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <section
      id="workspace"
      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden animate-fade-up transition-colors duration-300"
    >
      <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shadow-xs">
            1
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Upload Existing CV &amp; ATS X-Ray Inspection
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Supports PDF &amp; DOCX · Automatically extracts your text and profile photo locally
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {parsedDoc && (
            <button
              type="button"
              onClick={() => setShowXray((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              <ScanEye className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>{showXray ? 'Hide ATS X-Ray' : 'Show ATS X-Ray'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white hover:bg-slate-800 dark:hover:bg-indigo-500 transition cursor-pointer"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>{parsedDoc ? 'Upload Another CV' : 'Choose PDF / DOCX'}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onFileSelected(file);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      {/* Initial Dropzone when no file loaded */}
      {!parsedDoc && (
        <div className="p-6">
          <div
            role="button"
            tabIndex={0}
            aria-label="Upload CV file (PDF or DOCX)"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center transition-all cursor-pointer ${
              dragActive
                ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/10 scale-[1.01]'
                : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-slate-50/80 dark:hover:bg-slate-800/50'
            }`}
          >
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 mx-auto flex items-center justify-center mb-3 animate-float-slow">
              <UploadCloud className="w-7 h-7" />
            </div>
            <p className="text-base font-bold text-slate-900 dark:text-white">
              {isParsing
                ? 'Extracting text & profile photo locally...'
                : 'Drop your old CV here (PDF or DOCX)'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 max-w-md mx-auto">
              Works with 2-column Canva PDFs, Word DOCX resumes, and LinkedIn exports. All parsing
              happens inside your browser — nothing is ever uploaded to any server.
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500 shadow-sm hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                <span>Browse CV File</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onLoadSample();
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 text-xs font-semibold hover:bg-indigo-50 dark:hover:bg-slate-700 hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Try with Sample Messy CV</span>
              </button>
            </div>
          </div>

          {parseError && (
            <div className="mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{parseError}</span>
            </div>
          )}

          <div className="mt-4">
            <LinkedInEnrichPanel
              linkedinUrl={linkedinUrl}
              onLinkedinUrlChange={onLinkedinUrlChange}
              resume={resume}
              onApplyMerge={onApplyLinkedinMerge}
            />
          </div>
        </div>
      )}

      {/* Loaded State: Extracted Photo Bar + ATS X-Ray Side-by-Side */}
      {parsedDoc && resume && (
        <div className="p-5 space-y-5">
          {/* File Summary & Automatic Photo Slot */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center bg-slate-50 dark:bg-slate-800/60 rounded-xl p-4 border border-slate-200/80 dark:border-slate-700/70">
            <div className="lg:col-span-6 flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {parsedDoc.fileName}
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                    {parsedDoc.pageCount} page{parsedDoc.pageCount > 1 ? 's' : ''} · {wordCount} words
                  </span>
                  {parsedDoc.hasMultiColumnRisk ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30">
                      <AlertTriangle className="w-3 h-3" /> 2-Column Layout Auto-Repaired
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
                      <CheckCircle2 className="w-3 h-3" /> Clean Single-Column Reading Order
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Profile Photo Extraction Slot */}
            <div className="lg:col-span-6 flex flex-wrap items-center justify-between gap-3 lg:border-l lg:border-slate-200 dark:lg:border-slate-700 lg:pl-4">
              <div className="flex items-center gap-3">
                {resume.photoDataUrl ? (
                  <img
                    src={resume.photoDataUrl}
                    alt="Extracted CV profile"
                    className={`w-12 h-12 rounded-xl object-cover border-2 transition ${
                      resume.showPhoto
                        ? 'border-indigo-500'
                        : 'border-slate-300 dark:border-slate-600 opacity-45 grayscale'
                    }`}
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-slate-200/80 dark:bg-slate-700 text-slate-500 dark:text-slate-400 flex items-center justify-center border border-dashed border-slate-300 dark:border-slate-600">
                    <Camera className="w-5 h-5" />
                  </div>
                )}
                <div>
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {resume.photoDataUrl
                      ? 'Profile Photo Auto-Placed in CV Header'
                      : 'No Photo Found in Uploaded CV'}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {parsedDoc.extractedImages.length > 0
                      ? `${parsedDoc.extractedImages.length} image(s) extracted locally from your CV.`
                      : 'Optional: upload a headshot or keep photo-free for strict ATS.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {resume.photoDataUrl && (
                  <button
                    type="button"
                    onClick={() => onToggleShowPhoto(!resume.showPhoto)}
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border transition cursor-pointer ${
                      resume.showPhoto
                        ? 'bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-500/30'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {resume.showPhoto ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{resume.showPhoto ? 'Photo On' : 'Photo Off'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>{resume.photoDataUrl ? 'Replace' : 'Add Photo'}</span>
                </button>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handlePhotoUpload}
                />
              </div>

              {parsedDoc.extractedImages.length > 1 && (
                <div className="w-full flex items-center gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Extracted images:</span>
                  {parsedDoc.extractedImages.map((img: ExtractedImage) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => onSelectPhoto(img.dataUrl)}
                      className={`rounded-lg overflow-hidden border-2 cursor-pointer ${
                        resume.photoDataUrl === img.dataUrl ? 'border-indigo-500' : 'border-transparent'
                      }`}
                    >
                      <img src={img.dataUrl} alt="Extracted option" className="w-8 h-8 object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Optional LinkedIn Enrichment & Conflict Resolver */}
          <LinkedInEnrichPanel
            linkedinUrl={linkedinUrl}
            onLinkedinUrlChange={onLinkedinUrlChange}
            resume={resume}
            onApplyMerge={onApplyLinkedinMerge}
          />

          {/* ATS X-Ray Side-by-Side View */}
          {showXray && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-xl border border-amber-200/80 dark:border-amber-500/30 bg-amber-50/30 dark:bg-amber-950/20 overflow-hidden">
                <div className="px-3.5 py-2.5 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200/70 dark:border-amber-500/20 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <ScanEye className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                    <span className="text-xs font-bold text-amber-900 dark:text-amber-200">
                      ATS X-Ray: Raw Text Bot Sees (Old CV)
                    </span>
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                    Before
                  </span>
                </div>
                <pre className="p-3.5 text-[11px] leading-relaxed font-mono text-slate-700 dark:text-slate-300 max-h-56 overflow-y-auto whitespace-pre-wrap">
                  {parsedDoc.rawText || 'No selectable text detected in this document.'}
                </pre>
              </div>

              <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/20 dark:bg-emerald-950/20 overflow-hidden">
                <div className="px-3.5 py-2.5 bg-emerald-50 dark:bg-emerald-950/40 border-b border-emerald-200/70 dark:border-emerald-500/20 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    <span className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                      Clean ATS-Safe Linear Structure (New CV)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCleanText}
                    className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-white/80 dark:bg-slate-900/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 hover:bg-white dark:hover:bg-slate-800 transition cursor-pointer"
                  >
                    {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copied ? 'Copied!' : 'Copy ATS Text'}</span>
                  </button>
                </div>
                <pre className="p-3.5 text-[11px] leading-relaxed font-mono text-slate-700 dark:text-slate-300 max-h-56 overflow-y-auto whitespace-pre-wrap">
                  {cleanPlainText}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
