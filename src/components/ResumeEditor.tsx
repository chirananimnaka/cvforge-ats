import React from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  rectSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  GripVertical,
  Plus,
  Trash2,
  Wand2,
  Sparkles,
  Bot,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import type { ResumeData, SectionId } from '../types/resume';
import {
  boostBulletLocally,
  checkOllamaConnection,
  rewriteBulletWithOllama,
} from '../engines/bulletBooster';
import { isWeakBullet, hasQuantifiedMetric } from '../engines/atsScorer';

interface ResumeEditorProps {
  resume: ResumeData;
  onChange: (next: ResumeData) => void;
  jobDescription: string;
  missingKeywords: string[];
}

const SECTION_LABELS: Record<SectionId, string> = {
  summary: 'Professional Summary',
  experience: 'Work Experience',
  projects: 'Key Projects',
  skills: 'Technical Skills',
  education: 'Education',
  certifications: 'Certifications',
};

const INPUT_CLASS =
  'rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/70 px-3 py-1.5 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition';

const SkillItemsInput: React.FC<{
  items: string[];
  onCommit: (nextItems: string[]) => void;
}> = ({ items, onCommit }) => {
  const [raw, setRaw] = React.useState(items.join(', '));
  const lastExternalRef = React.useRef(items.join(', '));

  React.useEffect(() => {
    const joined = items.join(', ');
    if (joined !== lastExternalRef.current) {
      lastExternalRef.current = joined;
      setRaw(joined);
    }
  }, [items]);

  const parse = (val: string) =>
    val
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  return (
    <input
      type="text"
      value={raw}
      placeholder="Comma-separated skills (e.g. React, TypeScript, Tailwind CSS)"
      onChange={(e) => {
        const nextVal = e.target.value;
        setRaw(nextVal);
        const parsed = parse(nextVal);
        lastExternalRef.current = parsed.join(', ');
        onCommit(parsed);
      }}
      onBlur={() => {
        const parsed = parse(raw);
        const normalized = parsed.join(', ');
        lastExternalRef.current = normalized;
        setRaw(normalized);
        onCommit(parsed);
      }}
      className={`flex-1 w-full ${INPUT_CLASS}`}
    />
  );
};

const SortableSectionPill: React.FC<{
  id: SectionId;
  active: boolean;
  onSelect: () => void;
}> = ({ id, active, onSelect }) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition ${
        active
          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
      }`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        className={`cursor-grab active:cursor-grabbing p-0.5 ${
          active ? 'text-indigo-200 hover:text-white' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
        }`}
        title="Drag to reorder section in your CV"
      >
        <GripVertical className="w-3.5 h-3.5" />
      </button>
      <button type="button" onClick={onSelect} className="cursor-pointer flex-1 text-left">
        {SECTION_LABELS[id]}
      </button>
    </div>
  );
};

export const ResumeEditor: React.FC<ResumeEditorProps> = ({
  resume,
  onChange,
  jobDescription,
  missingKeywords,
}) => {
  const [activeTab, setActiveTab] = React.useState<'contact' | SectionId>('experience');
  const [ollamaEnabled, setOllamaEnabled] = React.useState(false);
  const [ollamaStatus, setOllamaStatus] = React.useState<{
    checked: boolean;
    available: boolean;
    models: string[];
    selectedModel: string;
  }>({ checked: false, available: false, models: [], selectedModel: '' });
  const [rewritingKey, setRewritingKey] = React.useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = resume.sectionOrder.indexOf(active.id as SectionId);
      const newIndex = resume.sectionOrder.indexOf(over.id as SectionId);
      onChange({
        ...resume,
        sectionOrder: arrayMove(resume.sectionOrder, oldIndex, newIndex),
      });
    }
  };

  const toggleOllama = async () => {
    if (ollamaEnabled) {
      setOllamaEnabled(false);
      return;
    }
    const res = await checkOllamaConnection();
    setOllamaStatus({
      checked: true,
      available: res.available,
      models: res.models,
      selectedModel: res.models[0] || '',
    });
    if (res.available) setOllamaEnabled(true);
  };

  const handleBoostBullet = async (
    currentText: string,
    applyFn: (newText: string) => void,
    key: string
  ) => {
    if (ollamaEnabled && ollamaStatus.available && ollamaStatus.selectedModel) {
      setRewritingKey(key);
      try {
        const rewritten = await rewriteBulletWithOllama(
          currentText,
          jobDescription,
          ollamaStatus.selectedModel
        );
        applyFn(rewritten);
      } catch {
        applyFn(boostBulletLocally(currentText, missingKeywords));
      } finally {
        setRewritingKey(null);
      }
    } else {
      applyFn(boostBulletLocally(currentText, missingKeywords));
    }
  };

  const handleBoostAllWeak = () => {
    const nextExp = resume.experience.map((exp) => ({
      ...exp,
      bullets: exp.bullets.map((b) =>
        isWeakBullet(b) || !hasQuantifiedMetric(b) ? boostBulletLocally(b, missingKeywords) : b
      ),
    }));
    const nextProj = resume.projects.map((p) => ({
      ...p,
      bullets: p.bullets.map((b) =>
        isWeakBullet(b) || !hasQuantifiedMetric(b) ? boostBulletLocally(b, missingKeywords) : b
      ),
    }));
    onChange({ ...resume, experience: nextExp, projects: nextProj });
  };

  return (
    <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col animate-fade-up transition-colors duration-300">
      <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shadow-xs">
            3
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Rearrange Sections &amp; Optimize Content
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Drag sections to reorder · Click Impact Booster to upgrade bullets to STAR/XYZ
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleBoostAllWeak}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 border border-indigo-200 dark:border-indigo-500/30 transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Boost All Weak Bullets</span>
          </button>

          <button
            type="button"
            onClick={toggleOllama}
            className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border transition cursor-pointer ${
              ollamaEnabled
                ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
            title="Optional: Connect to local Ollama (localhost:11434) for LLM bullet rewriting"
          >
            <Bot className="w-3.5 h-3.5" />
            <span>{ollamaEnabled ? `Ollama: ${ollamaStatus.selectedModel}` : 'Optional: Local Ollama'}</span>
          </button>
        </div>
      </div>

      {ollamaStatus.checked && !ollamaStatus.available && (
        <div className="mx-5 mt-3 p-2.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>
            Local Ollama not detected on <code className="font-mono">localhost:11434</code>. No
            problem — the built-in zero-setup <strong>STAR/XYZ Impact Booster</strong> works 100%
            offline!
          </span>
        </div>
      )}

      {/* Drag & Drop Section Order Bar */}
      <div className="px-5 py-3 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800">
        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
          Section Order (Drag grip handles to rearrange how sections appear on your PDF):
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('contact')}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition cursor-pointer ${
              activeTab === 'contact'
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            Header &amp; Contact
          </button>

          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={resume.sectionOrder} strategy={rectSortingStrategy}>
              {resume.sectionOrder.map((secId) => (
                <SortableSectionPill
                  key={secId}
                  id={secId}
                  active={activeTab === secId}
                  onSelect={() => setActiveTab(secId)}
                />
              ))}
            </SortableContext>
          </DndContext>
        </div>
      </div>

      {/* Active Section Editor Form */}
      <div className="p-5 space-y-4">
        {activeTab === 'contact' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              [
                ['fullName', 'Full Name'],
                ['headline', 'Target Role Headline'],
                ['email', 'Email Address'],
                ['phone', 'Phone Number'],
                ['location', 'Location (City, Country)'],
                ['linkedin', 'LinkedIn Profile'],
                ['github', 'GitHub Profile'],
                ['website', 'Portfolio Website'],
              ] as const
            ).map(([field, label]) => (
              <div key={field}>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  {label}
                </label>
                <input
                  type="text"
                  value={resume.contact[field]}
                  onChange={(e) =>
                    onChange({
                      ...resume,
                      contact: { ...resume.contact, [field]: e.target.value },
                    })
                  }
                  className={`w-full ${INPUT_CLASS} py-2`}
                />
              </div>
            ))}
          </div>
        )}

        {activeTab === 'summary' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              Professional Summary (2–3 concise lines tailored to the Job Description)
            </label>
            <textarea
              value={resume.summary}
              onChange={(e) => onChange({ ...resume, summary: e.target.value })}
              rows={4}
              placeholder="Results-driven Software Engineer with 4+ years of experience building scalable React and TypeScript applications..."
              className={`w-full ${INPUT_CLASS} p-3 leading-relaxed`}
            />
          </div>
        )}

        {activeTab === 'experience' && (
          <div className="space-y-4">
            {resume.experience.map((exp, expIdx) => (
              <div
                key={exp.id}
                className="rounded-xl border border-slate-200 dark:border-slate-700/80 p-4 space-y-3 bg-slate-50/40 dark:bg-slate-800/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    Role #{expIdx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...resume,
                        experience: resume.experience.filter((e) => e.id !== exp.id),
                      })
                    }
                    className="text-xs text-rose-500 hover:text-rose-400 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={exp.role}
                    placeholder="Job Title (e.g., Senior Frontend Engineer)"
                    onChange={(e) => {
                      const next = [...resume.experience];
                      next[expIdx] = { ...exp, role: e.target.value };
                      onChange({ ...resume, experience: next });
                    }}
                    className={`${INPUT_CLASS} font-medium`}
                  />
                  <input
                    type="text"
                    value={exp.company}
                    placeholder="Company Name"
                    onChange={(e) => {
                      const next = [...resume.experience];
                      next[expIdx] = { ...exp, company: e.target.value };
                      onChange({ ...resume, experience: next });
                    }}
                    className={INPUT_CLASS}
                  />
                  <input
                    type="text"
                    value={exp.location}
                    placeholder="Location"
                    onChange={(e) => {
                      const next = [...resume.experience];
                      next[expIdx] = { ...exp, location: e.target.value };
                      onChange({ ...resume, experience: next });
                    }}
                    className={INPUT_CLASS}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={exp.startDate}
                      placeholder="Start (e.g. Jan 2022)"
                      onChange={(e) => {
                        const next = [...resume.experience];
                        next[expIdx] = { ...exp, startDate: e.target.value };
                        onChange({ ...resume, experience: next });
                      }}
                      className={INPUT_CLASS}
                    />
                    <input
                      type="text"
                      value={exp.endDate}
                      placeholder="End (e.g. Present)"
                      onChange={(e) => {
                        const next = [...resume.experience];
                        next[expIdx] = { ...exp, endDate: e.target.value };
                        onChange({ ...resume, experience: next });
                      }}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                {/* Bullets */}
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Achievement Bullets
                  </p>
                  {exp.bullets.map((bullet, bIdx) => {
                    const weak = isWeakBullet(bullet);
                    const hasMetric = hasQuantifiedMetric(bullet);
                    const key = `${exp.id}-${bIdx}`;
                    return (
                      <div key={key} className="flex items-start gap-2">
                        <div className="flex-1">
                          <textarea
                            rows={2}
                            value={bullet}
                            onChange={(e) => {
                              const next = [...resume.experience];
                              const bullets = [...exp.bullets];
                              bullets[bIdx] = e.target.value;
                              next[expIdx] = { ...exp, bullets };
                              onChange({ ...resume, experience: next });
                            }}
                            className={`w-full ${INPUT_CLASS} leading-relaxed ${
                              weak ? 'border-amber-300 dark:border-amber-500/60' : ''
                            }`}
                          />
                          <div className="flex items-center gap-2 mt-1">
                            {weak ? (
                              <span className="text-[10px] text-amber-700 dark:text-amber-400 font-medium">
                                Passive opener detected — boost for higher ATS impact
                              </span>
                            ) : hasMetric ? (
                              <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-700 dark:text-emerald-400 font-medium">
                                <CheckCircle2 className="w-3 h-3" /> Strong action verb + metric
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-400">
                                Tip: Add a number or % metric (e.g. &ldquo;reduced latency by 35%&rdquo;)
                              </span>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={rewritingKey === key}
                          onClick={() =>
                            handleBoostBullet(
                              bullet,
                              (upgraded) => {
                                const next = [...resume.experience];
                                const bullets = [...exp.bullets];
                                bullets[bIdx] = upgraded;
                                next[expIdx] = { ...exp, bullets };
                                onChange({ ...resume, experience: next });
                              },
                              key
                            )
                          }
                          className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/30 border border-indigo-200 dark:border-indigo-500/30 text-[11px] font-semibold transition cursor-pointer disabled:opacity-50"
                          title="Rewrite bullet using STAR/XYZ impact formula"
                        >
                          <Wand2 className="w-3.5 h-3.5" />
                          <span>{rewritingKey === key ? '...' : 'Boost'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const next = [...resume.experience];
                            next[expIdx] = {
                              ...exp,
                              bullets: exp.bullets.filter((_, i) => i !== bIdx),
                            };
                            onChange({ ...resume, experience: next });
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                          title="Delete bullet"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      const next = [...resume.experience];
                      next[expIdx] = { ...exp, bullets: [...exp.bullets, ''] };
                      onChange({ ...resume, experience: next });
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Bullet
                  </button>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() =>
                onChange({
                  ...resume,
                  experience: [
                    ...resume.experience,
                    {
                      id: `exp-${Date.now()}`,
                      role: '',
                      company: '',
                      location: '',
                      startDate: '',
                      endDate: '',
                      bullets: [''],
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Work Experience
            </button>
          </div>
        )}

        {activeTab === 'projects' && (
          <div className="space-y-4">
            {resume.projects.map((proj, pIdx) => (
              <div
                key={proj.id}
                className="rounded-xl border border-slate-200 dark:border-slate-700/80 p-4 space-y-2.5 bg-slate-50/40 dark:bg-slate-800/40"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    Project #{pIdx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...resume,
                        projects: resume.projects.filter((p) => p.id !== proj.id),
                      })
                    }
                    className="text-xs text-rose-500 hover:text-rose-400 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={proj.name}
                    placeholder="Project Name"
                    onChange={(e) => {
                      const next = [...resume.projects];
                      next[pIdx] = { ...proj, name: e.target.value };
                      onChange({ ...resume, projects: next });
                    }}
                    className={`${INPUT_CLASS} font-medium`}
                  />
                  <input
                    type="text"
                    value={proj.techStack}
                    placeholder="Tech Stack (e.g. React, TypeScript)"
                    onChange={(e) => {
                      const next = [...resume.projects];
                      next[pIdx] = { ...proj, techStack: e.target.value };
                      onChange({ ...resume, projects: next });
                    }}
                    className={INPUT_CLASS}
                  />
                  <input
                    type="text"
                    value={proj.link}
                    placeholder="GitHub / Live URL"
                    onChange={(e) => {
                      const next = [...resume.projects];
                      next[pIdx] = { ...proj, link: e.target.value };
                      onChange({ ...resume, projects: next });
                    }}
                    className={INPUT_CLASS}
                  />
                </div>
                {proj.bullets.map((b, bIdx) => {
                  const pKey = `${proj.id}-${bIdx}`;
                  return (
                    <div key={pKey} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={b}
                        placeholder="Describe project impact & architecture..."
                        onChange={(e) => {
                          const next = [...resume.projects];
                          const bullets = [...proj.bullets];
                          bullets[bIdx] = e.target.value;
                          next[pIdx] = { ...proj, bullets };
                          onChange({ ...resume, projects: next });
                        }}
                        className={`flex-1 ${INPUT_CLASS}`}
                      />
                      <button
                        type="button"
                        disabled={rewritingKey === pKey}
                        onClick={() =>
                          handleBoostBullet(
                            b,
                            (upgraded) => {
                              const next = [...resume.projects];
                              const bullets = [...proj.bullets];
                              bullets[bIdx] = upgraded;
                              next[pIdx] = { ...proj, bullets };
                              onChange({ ...resume, projects: next });
                            },
                            pKey
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold border border-indigo-200 dark:border-indigo-500/30 hover:bg-indigo-100 dark:hover:bg-indigo-500/30 cursor-pointer disabled:opacity-50"
                      >
                        {rewritingKey === pKey ? '...' : 'Boost'}
                      </button>
                      <button
                        type="button"
                        aria-label="Delete project bullet"
                        onClick={() => {
                          const next = [...resume.projects];
                          next[pIdx] = {
                            ...proj,
                            bullets: proj.bullets.filter((_, i) => i !== bIdx),
                          };
                          onChange({ ...resume, projects: next });
                        }}
                        className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    const next = [...resume.projects];
                    next[pIdx] = { ...proj, bullets: [...proj.bullets, ''] };
                    onChange({ ...resume, projects: next });
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Bullet
                </button>
              </div>
            ))}

            <button
              type="button"
              onClick={() =>
                onChange({
                  ...resume,
                  projects: [
                    ...resume.projects,
                    { id: `proj-${Date.now()}`, name: '', techStack: '', link: '', bullets: [''] },
                  ],
                })
              }
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Project
            </button>
          </div>
        )}

        {activeTab === 'skills' && (
          <div className="space-y-3">
            {resume.skills.map((group, gIdx) => (
              <div
                key={group.id}
                className="rounded-xl border border-slate-200 dark:border-slate-700/80 p-3.5 bg-slate-50/40 dark:bg-slate-800/40 space-y-2"
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <input
                    type="text"
                    value={group.category}
                    placeholder="Category (e.g. Frontend, Backend)"
                    onChange={(e) => {
                      const next = [...resume.skills];
                      next[gIdx] = { ...group, category: e.target.value };
                      onChange({ ...resume, skills: next });
                    }}
                    className={`w-full sm:w-44 ${INPUT_CLASS} font-semibold`}
                  />
                  <div className="flex items-center gap-2 flex-1">
                    <SkillItemsInput
                      items={group.items}
                      onCommit={(items) => {
                        const next = [...resume.skills];
                        next[gIdx] = { ...group, items };
                        onChange({ ...resume, skills: next });
                      }}
                    />
                    <button
                      type="button"
                      aria-label="Delete skill group"
                      onClick={() =>
                        onChange({
                          ...resume,
                          skills: resume.skills.filter((g) => g.id !== group.id),
                        })
                      }
                      className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() =>
                onChange({
                  ...resume,
                  skills: [
                    ...resume.skills,
                    { id: `skill-${Date.now()}`, category: 'Tools & Cloud', items: [] },
                  ],
                })
              }
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Skill Group
            </button>
          </div>
        )}

        {activeTab === 'education' && (
          <div className="space-y-3">
            {resume.education.map((edu, eIdx) => (
              <div
                key={edu.id}
                className="rounded-xl border border-slate-200 dark:border-slate-700/80 p-3.5 bg-slate-50/40 dark:bg-slate-800/40 grid grid-cols-1 sm:grid-cols-2 gap-2.5"
              >
                <input
                  type="text"
                  value={edu.degree}
                  placeholder="Degree (e.g. B.Sc. in Computer Science)"
                  onChange={(e) => {
                    const next = [...resume.education];
                    next[eIdx] = { ...edu, degree: e.target.value };
                    onChange({ ...resume, education: next });
                  }}
                  className={`${INPUT_CLASS} font-medium`}
                />
                <input
                  type="text"
                  value={edu.institution}
                  placeholder="University / Institution"
                  onChange={(e) => {
                    const next = [...resume.education];
                    next[eIdx] = { ...edu, institution: e.target.value };
                    onChange({ ...resume, education: next });
                  }}
                  className={INPUT_CLASS}
                />
                <input
                  type="text"
                  value={edu.location}
                  placeholder="Location (optional)"
                  onChange={(e) => {
                    const next = [...resume.education];
                    next[eIdx] = { ...edu, location: e.target.value };
                    onChange({ ...resume, education: next });
                  }}
                  className={INPUT_CLASS}
                />
                <input
                  type="text"
                  value={edu.graduationDate}
                  placeholder="Graduation Years (e.g. 2018 - 2022)"
                  onChange={(e) => {
                    const next = [...resume.education];
                    next[eIdx] = { ...edu, graduationDate: e.target.value };
                    onChange({ ...resume, education: next });
                  }}
                  className={INPUT_CLASS}
                />
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={edu.gpa}
                    placeholder="GPA (optional)"
                    onChange={(e) => {
                      const next = [...resume.education];
                      next[eIdx] = { ...edu, gpa: e.target.value };
                      onChange({ ...resume, education: next });
                    }}
                    className={`flex-1 ${INPUT_CLASS}`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...resume,
                        education: resume.education.filter((x) => x.id !== edu.id),
                      })
                    }
                    className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...resume,
                  education: [
                    ...resume.education,
                    {
                      id: `edu-${Date.now()}`,
                      degree: '',
                      institution: '',
                      location: '',
                      graduationDate: '',
                      gpa: '',
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Education
            </button>
          </div>
        )}

        {activeTab === 'certifications' && (
          <div className="space-y-2.5">
            {resume.certifications.map((cert, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={cert}
                  placeholder="e.g. AWS Certified Developer – Associate (2025)"
                  onChange={(e) => {
                    const next = [...resume.certifications];
                    next[idx] = e.target.value;
                    onChange({ ...resume, certifications: next });
                  }}
                  className={`flex-1 ${INPUT_CLASS}`}
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...resume,
                      certifications: resume.certifications.filter((_, i) => i !== idx),
                    })
                  }
                  className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => onChange({ ...resume, certifications: [...resume.certifications, ''] })}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Certification
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
