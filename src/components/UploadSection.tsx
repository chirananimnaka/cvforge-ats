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
} from 'lucide-react';
import type { ExtractedImage, ParsedDocument, ResumeData } from '../types/resume';
import { resumeToPlainText } from '../engines/resumeStructurer';

interface UploadSectionProps {
  parsedDoc: ParsedDocument | null;
  resume: ResumeData | null;
  isParsing: boolean;
  parseError: string | null;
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
  onFileSelected,
  onLoadSample,
  onSelectPhoto,
  onToggleShowPhoto,
  onUploadCustomPhoto,
}) => {
  const [dragActive, setDragActive] = React.useState(false);
  const [showXray, setShowXray] = React.useState(true);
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
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadCustomPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
            1
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Upload Existing CV &amp; ATS X-Ray Inspection
            </h2>
            <p className="text-xs text-slate-500">
              Supports PDF &amp; DOCX · Automatically extracts your text and profile photo locally
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {parsedDoc && (
            <button
              type="button"
              onClick={() => setShowXray((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              <ScanEye className="w-3.5 h-3.5 text-indigo-600" />
              <span>{showXray ? 'Hide ATS X-Ray' : 'Show ATS X-Ray'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition cursor-pointer"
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
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center transition cursor-pointer ${
              dragActive
                ? 'border-indigo-500 bg-indigo-50/70'
                : 'border-slate-300 hover:border-indigo-400 hover:bg-slate-50/80'
            }`}
          >
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 mx-auto flex items-center justify-center mb-3">
              <UploadCloud className="w-6 h-6" />
            </div>
            <p className="text-base font-semibold text-slate-900">
              {isParsing ? 'Extracting text & profile photo locally...' : 'Drop your old CV here (PDF or DOCX)'}
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Works with Canva PDFs, Word DOCX resumes, and LinkedIn exports. All parsing happens
              inside your browser — nothing is ever uploaded to any server.
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shadow-sm transition cursor-pointer"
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
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-indigo-700 border border-indigo-200 text-xs font-semibold hover:bg-indigo-50 transition cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Try with Sample Messy CV</span>
              </button>
            </div>
          </div>

          {parseError && (
            <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{parseError}</span>
            </div>
          )}
        </div>
      )}

      {/* Loaded State: Extracted Photo Bar + ATS X-Ray Side-by-Side */}
      {parsedDoc && resume && (
        <div className="p-5 space-y-5">
          {/* File Summary & Automatic Photo Slot */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center bg-slate-50 rounded-xl p-4 border border-slate-200/80">
            <div className="lg:col-span-6 flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 truncate">{parsedDoc.fileName}</p>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                    {parsedDoc.pageCount} page{parsedDoc.pageCount > 1 ? 's' : ''}
                  </span>
                  {parsedDoc.hasMultiColumnRisk ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                      <AlertTriangle className="w-3 h-3" /> Multi-Column / Canva Risk Detected
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3" /> Clean Single-Column Reading Order
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Profile Photo Extraction Slot */}
            <div className="lg:col-span-6 flex flex-wrap items-center justify-between gap-3 lg:border-l lg:border-slate-200 lg:pl-4">
              <div className="flex items-center gap-3">
                {resume.photoDataUrl ? (
                  <img
                    src={resume.photoDataUrl}
                    alt="Extracted CV profile"
                    className={`w-12 h-12 rounded-xl object-cover border-2 ${
                      resume.showPhoto ? 'border-indigo-500' : 'border-slate-300 opacity-45 grayscale'
                    }`}
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-slate-200/80 text-slate-500 flex items-center justify-center border border-dashed border-slate-300">
                    <Camera className="w-5 h-5" />
                  </div>
                )}
                <div>
                  <p className="text-xs font-semibold text-slate-800">
                    {resume.photoDataUrl
                      ? 'Profile Photo Auto-Placed in CV Header'
                      : 'No Photo Found in Uploaded CV'}
                  </p>
                  <p className="text-[11px] text-slate-500">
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
                        ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {resume.showPhoto ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{resume.showPhoto ? 'Photo On' : 'Photo Off'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1.5 rounded-lg bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 transition cursor-pointer"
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

              {/* If multiple images were extracted from the CV, let user pick */}
              {parsedDoc.extractedImages.length > 1 && (
                <div className="w-full flex items-center gap-2 pt-2 border-t border-slate-200/70">
                  <span className="text-[11px] text-slate-500">Extracted images:</span>
                  {parsedDoc.extractedImages.map((img: ExtractedImage) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => onSelectPhoto(img.dataUrl)}
                      className={`rounded-lg overflow-hidden border-2 cursor-pointer ${
                        resume.photoDataUrl === img.dataUrl ? 'border-indigo-600' : 'border-transparent'
                      }`}
                    >
                      <img src={img.dataUrl} alt="Extracted option" className="w-8 h-8 object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ATS X-Ray Side-by-Side View */}
          {showXray && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-xl border border-amber-200/80 bg-amber-50/30 overflow-hidden">
                <div className="px-3.5 py-2.5 bg-amber-50 border-b border-amber-200/70 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <ScanEye className="w-4 h-4 text-amber-700" />
                    <span className="text-xs font-bold text-amber-900">
                      ATS X-Ray: Raw Text Bot Sees (Old CV)
                    </span>
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-700">
                    Before
                  </span>
                </div>
                <pre className="p-3.5 text-[11px] leading-relaxed font-mono text-slate-700 max-h-56 overflow-y-auto whitespace-pre-wrap">
                  {parsedDoc.rawText || 'No selectable text detected in this document.'}
                </pre>
              </div>

              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/20 overflow-hidden">
                <div className="px-3.5 py-2.5 bg-emerald-50 border-b border-emerald-200/70 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    <span className="text-xs font-bold text-emerald-900">
                      Clean ATS-Safe Linear Structure (New CV)
                    </span>
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                    After
                  </span>
                </div>
                <pre className="p-3.5 text-[11px] leading-relaxed font-mono text-slate-700 max-h-56 overflow-y-auto whitespace-pre-wrap">
                  {resumeToPlainText(resume)}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
