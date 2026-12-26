import React from 'react';
import { HeroHeader } from './components/HeroHeader';
import { UploadSection } from './components/UploadSection';
import { JobMatchPanel } from './components/JobMatchPanel';
import { ResumeEditor } from './components/ResumeEditor';
import { PdfPreviewExport } from './components/PdfPreviewExport';
import { AeoFaqSection } from './components/AeoFaqSection';
import { parsePdfFile } from './engines/pdfParser';
import { parseDocxFile } from './engines/docxParser';
import { evaluateResumeAts } from './engines/atsScorer';
import { resumeToPlainText } from './engines/resumeStructurer';
import { normalizeLinkedInUrl } from './engines/linkedinMerger';
import {
  deleteResumeVersion,
  listResumeVersions,
  loadActiveDraft,
  saveActiveDraft,
  saveResumeVersion,
} from './engines/storage';
import { createSampleParsedDocument, SAMPLE_JOB_DESCRIPTION } from './data/sampleCv';
import type { ParsedDocument, PdfTemplateId, ResumeData, SavedVersion } from './types/resume';

function getInitialTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = localStorage.getItem('cvforge_theme');
    if (saved === 'dark' || saved === 'light') return saved;
    if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Ignore
  }
  return 'light';
}

export function App() {
  const [theme, setTheme] = React.useState<'light' | 'dark'>(getInitialTheme);
  const [parsedDoc, setParsedDoc] = React.useState<ParsedDocument | null>(null);
  const [resume, setResume] = React.useState<ResumeData | null>(null);
  const [linkedinUrl, setLinkedinUrl] = React.useState<string>('');
  const [jobDescription, setJobDescription] = React.useState<string>('');
  const [template, setTemplate] = React.useState<PdfTemplateId>('executive-slate');
  const [isParsing, setIsParsing] = React.useState(false);
  const [parseError, setParseError] = React.useState<string | null>(null);
  const [savedVersions, setSavedVersions] = React.useState<SavedVersion[]>([]);
  const [justSaved, setJustSaved] = React.useState(false);
  const [semanticScore, setSemanticScore] = React.useState<number | null>(null);
  const [semanticStatus, setSemanticStatus] = React.useState<'idle' | 'loading' | 'ready' | 'fallback'>('idle');

  const workerRef = React.useRef<Worker | null>(null);
  const requestIdRef = React.useRef(0);

  // Apply Dark/Light theme class to <html>
  React.useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('cvforge_theme', theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  // Load saved versions & previous draft on mount
  React.useEffect(() => {
    listResumeVersions().then(setSavedVersions);
    const draft = loadActiveDraft();
    if (draft?.resume) {
      setResume(draft.resume);
      setJobDescription(draft.jobDescription || '');
      setParsedDoc({
        fileName: 'Restored_Local_Draft.cv',
        fileType: 'sample',
        rawText: resumeToPlainText(draft.resume),
        pageCount: 1,
        hasMultiColumnRisk: false,
        hasTablesOrGraphicsRisk: false,
        extractedImages: draft.resume.photoDataUrl
          ? [
              {
                id: 'draft-photo',
                dataUrl: draft.resume.photoDataUrl,
                width: 240,
                height: 240,
                source: 'upload',
              },
            ]
          : [],
        resume: draft.resume,
      });
    }
  }, []);

  // Persist active draft locally whenever resume or JD changes
  React.useEffect(() => {
    if (resume) {
      saveActiveDraft(resume, jobDescription);
    }
  }, [resume, jobDescription]);

  // Local Semantic AI Web Worker (Transformers.js MiniLM-L6-v2)
  React.useEffect(() => {
    if (!resume || !jobDescription.trim() || typeof Worker === 'undefined') {
      setSemanticScore(null);
      return;
    }

    const timer = setTimeout(() => {
      try {
        if (!workerRef.current) {
          workerRef.current = new Worker(
            new URL('./engines/semanticWorker.ts', import.meta.url),
            { type: 'module' }
          );
          workerRef.current.onmessage = (e: MessageEvent<{ id: number; status: string; score?: number }>) => {
            if (e.data.id !== requestIdRef.current) return;
            if (e.data.status === 'loading') {
              setSemanticStatus('loading');
            } else if (e.data.status === 'ready' && typeof e.data.score === 'number') {
              setSemanticStatus('ready');
              setSemanticScore(e.data.score);
            } else {
              setSemanticStatus('fallback');
              setSemanticScore(null);
            }
          };
          workerRef.current.onerror = () => {
            setSemanticStatus('fallback');
            setSemanticScore(null);
          };
        }

        const reqId = ++requestIdRef.current;
        workerRef.current.postMessage({
          id: reqId,
          cvText: resumeToPlainText(resume),
          jdText: jobDescription,
        });
      } catch {
        setSemanticStatus('fallback');
        setSemanticScore(null);
      }
    }, 650);

    return () => clearTimeout(timer);
  }, [resume, jobDescription]);

  React.useEffect(() => {
    return () => {
      workerRef.current?.terminate();
    };
  }, []);

  const handleFileSelected = async (file: File) => {
    setIsParsing(true);
    setParseError(null);
    try {
      const lower = file.name.toLowerCase();
      let doc: ParsedDocument;
      if (lower.endsWith('.pdf')) {
        doc = await parsePdfFile(file);
      } else if (lower.endsWith('.docx')) {
        doc = await parseDocxFile(file);
      } else {
        throw new Error('Please upload a PDF (.pdf) or Word (.docx) file.');
      }

      const normalizedLi = normalizeLinkedInUrl(linkedinUrl);
      const enrichedResume =
        normalizedLi && !doc.resume.contact.linkedin
          ? { ...doc.resume, contact: { ...doc.resume.contact, linkedin: normalizedLi } }
          : doc.resume;

      setParsedDoc(doc);
      setResume(enrichedResume);
      if (enrichedResume.contact.linkedin && !linkedinUrl) {
        setLinkedinUrl(`https://${enrichedResume.contact.linkedin}`);
      }
      if (enrichedResume.photoDataUrl) {
        setTemplate('executive-slate');
      }
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Failed to parse file locally.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleLoadSample = () => {
    setParseError(null);
    const sampleDoc = createSampleParsedDocument();
    setParsedDoc(sampleDoc);
    setResume(sampleDoc.resume);
    setJobDescription(SAMPLE_JOB_DESCRIPTION);
    setTemplate('executive-slate');
  };

  const handleAddMissingSkill = (skill: string) => {
    if (!resume) return;
    const skills = [...resume.skills];
    if (skills.length === 0) {
      skills.push({ id: `skill-${Date.now()}`, category: 'Technical Skills', items: [skill] });
    } else {
      const first = { ...skills[0] };
      if (!first.items.some((s) => s.toLowerCase() === skill.toLowerCase())) {
        first.items = [...first.items, skill];
      }
      skills[0] = first;
    }
    setResume({ ...resume, skills });
  };

  const handleSaveVersion = async () => {
    if (!resume) return;
    const version: SavedVersion = {
      id: `ver-${Date.now()}`,
      name: `${resume.contact.fullName || 'Resume'} — ${resume.contact.headline || 'ATS Draft'}`,
      updatedAt: new Date().toISOString(),
      resume,
      jobDescription,
    };
    await saveResumeVersion(version);
    const all = await listResumeVersions();
    setSavedVersions(all);
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2000);
  };

  const syncParsedDocFromResume = (nextResume: ResumeData, label: string) => {
    setParsedDoc({
      fileName: label,
      fileType: 'sample',
      rawText: resumeToPlainText(nextResume),
      pageCount: 1,
      hasMultiColumnRisk: false,
      hasTablesOrGraphicsRisk: false,
      extractedImages: nextResume.photoDataUrl
        ? [
            {
              id: 'imported-photo',
              dataUrl: nextResume.photoDataUrl,
              width: 240,
              height: 240,
              source: 'upload',
            },
          ]
        : [],
      resume: nextResume,
    });
  };

  const handleLoadVersion = (v: SavedVersion) => {
    setResume(v.resume);
    setJobDescription(v.jobDescription);
    syncParsedDocFromResume(v.resume, `${v.name}.json`);
  };

  const handleDeleteVersion = async (id: string) => {
    await deleteResumeVersion(id);
    setSavedVersions(await listResumeVersions());
  };

  const originalReport = React.useMemo(() => {
    if (!parsedDoc) return null;
    return evaluateResumeAts(parsedDoc.resume, jobDescription, {
      hasMultiColumnRisk: parsedDoc.hasMultiColumnRisk,
      hasTablesOrGraphicsRisk: parsedDoc.hasTablesOrGraphicsRisk,
    });
  }, [parsedDoc, jobDescription]);

  const optimizedReport = React.useMemo(() => {
    if (!resume) return null;
    return evaluateResumeAts(resume, jobDescription, {
      hasMultiColumnRisk: false,
      hasTablesOrGraphicsRisk: false,
      semanticScoreOverride: semanticScore,
      semanticMethod: semanticStatus === 'ready' ? 'transformers-js' : 'local-tfidf',
    });
  }, [resume, jobDescription, semanticScore, semanticStatus]);

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
      <HeroHeader
        onLoadSample={handleLoadSample}
        onSaveVersion={handleSaveVersion}
        savedVersions={savedVersions}
        onLoadVersion={handleLoadVersion}
        onDeleteVersion={handleDeleteVersion}
        hasResume={Boolean(resume)}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        justSaved={justSaved}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
        <UploadSection
          parsedDoc={parsedDoc}
          resume={resume}
          isParsing={isParsing}
          parseError={parseError}
          linkedinUrl={linkedinUrl}
          onLinkedinUrlChange={(url) => {
            setLinkedinUrl(url);
            const norm = normalizeLinkedInUrl(url);
            if (norm && resume && !resume.contact.linkedin) {
              setResume({ ...resume, contact: { ...resume.contact, linkedin: norm } });
            }
          }}
          onApplyLinkedinMerge={(merged) => setResume(merged)}
          onFileSelected={handleFileSelected}
          onLoadSample={handleLoadSample}
          onSelectPhoto={(dataUrl) => {
            if (!resume) return;
            setResume({ ...resume, photoDataUrl: dataUrl, showPhoto: Boolean(dataUrl) });
          }}
          onToggleShowPhoto={(show) => {
            if (!resume) return;
            setResume({ ...resume, showPhoto: show });
          }}
          onUploadCustomPhoto={(dataUrl) => {
            if (!resume) return;
            setResume({ ...resume, photoDataUrl: dataUrl, showPhoto: true });
            setTemplate('executive-slate');
          }}
        />

        {resume && originalReport && optimizedReport && (
          <>
            <JobMatchPanel
              jobDescription={jobDescription}
              onJobDescriptionChange={setJobDescription}
              onLoadSampleJd={() => setJobDescription(SAMPLE_JOB_DESCRIPTION)}
              originalReport={originalReport}
              optimizedReport={optimizedReport}
              semanticStatus={semanticStatus}
              onAddMissingSkill={handleAddMissingSkill}
            />

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-6">
                <ResumeEditor
                  resume={resume}
                  onChange={setResume}
                  jobDescription={jobDescription}
                  missingKeywords={optimizedReport.keywords.missingHardSkills}
                />
              </div>

              <div className="xl:col-span-6 xl:sticky xl:top-20">
                <PdfPreviewExport
                  resume={resume}
                  template={template}
                  onTemplateChange={setTemplate}
                  onImportJson={(imported) => {
                    setResume(imported);
                    syncParsedDocFromResume(imported, `${imported.contact.fullName || 'Imported'}.json`);
                  }}
                />
              </div>
            </div>
          </>
        )}

        <AeoFaqSection />
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 mt-10 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <p>
            <strong className="text-slate-700 dark:text-slate-200">CVForge ATS</strong> —
            Open-source, local-first ATS Resume Optimizer. Zero API keys, zero tracking, 100%
            browser-only.
          </p>
          <p>
            Built with React, TypeScript, pdf.js, Transformers.js &amp; @react-pdf/renderer · MIT
            License
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
