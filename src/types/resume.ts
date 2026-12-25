export type SectionId =
  | 'summary'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'education'
  | 'certifications';

export interface ContactInfo {
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  website: string;
}

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  bullets: string[];
}

export interface ProjectItem {
  id: string;
  name: string;
  techStack: string;
  link: string;
  bullets: string[];
}

export interface EducationItem {
  id: string;
  degree: string;
  institution: string;
  location: string;
  graduationDate: string;
  gpa: string;
}

export interface SkillGroup {
  id: string;
  category: string;
  items: string[];
}

export interface ResumeData {
  contact: ContactInfo;
  summary: string;
  experience: ExperienceItem[];
  projects: ProjectItem[];
  skills: SkillGroup[];
  education: EducationItem[];
  certifications: string[];
  sectionOrder: SectionId[];
  photoDataUrl: string | null;
  showPhoto: boolean;
}

export interface ExtractedImage {
  id: string;
  dataUrl: string;
  width: number;
  height: number;
  source: 'pdf' | 'docx' | 'upload' | 'sample';
}

export interface ParsedDocument {
  fileName: string;
  fileType: 'pdf' | 'docx' | 'sample';
  rawText: string;
  pageCount: number;
  hasMultiColumnRisk: boolean;
  hasTablesOrGraphicsRisk: boolean;
  extractedImages: ExtractedImage[];
  resume: ResumeData;
}

export type AuditSeverity = 'pass' | 'warning' | 'error';

export interface FormatAuditCheck {
  id: string;
  label: string;
  severity: AuditSeverity;
  detail: string;
  pointsEarned: number;
  pointsMax: number;
}

export interface KeywordMatchResult {
  matchedHardSkills: string[];
  missingHardSkills: string[];
  matchedSoftSkills: string[];
  missingSoftSkills: string[];
  keywordCoveragePercent: number;
}

export interface AtsScoreReport {
  overallScore: number; // 0 - 100
  formatScore: number; // 0 - 100
  keywordScore: number; // 0 - 100
  semanticScore: number; // 0 - 100
  impactScore: number; // 0 - 100
  semanticMethod: 'transformers-js' | 'local-tfidf';
  checks: FormatAuditCheck[];
  keywords: KeywordMatchResult;
  weakBulletsCount: number;
  quantifiedBulletsCount: number;
  totalBulletsCount: number;
}

export type PdfTemplateId = 'executive-slate' | 'modern-photo' | 'classic-ats';

export interface SavedVersion {
  id: string;
  name: string;
  updatedAt: string;
  resume: ResumeData;
  jobDescription: string;
}
