import type { AtsScoreReport, FormatAuditCheck, KeywordMatchResult, ResumeData } from '../types/resume';
import { resumeToPlainText } from './resumeStructurer';

const HARD_SKILL_LEXICON = [
  'React', 'TypeScript', 'JavaScript', 'Next.js', 'Vue', 'Angular', 'Svelte', 'HTML5', 'HTML', 'CSS3', 'CSS',
  'Tailwind CSS', 'Sass', 'Node.js', 'Express', 'Python', 'Django', 'FastAPI', 'Flask', 'Java', 'Spring Boot',
  'C#', '.NET', 'Go', 'Rust', 'PHP', 'Laravel', 'Ruby', 'SQL', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis',
  'GraphQL', 'REST APIs', 'REST API', 'Microservices', 'Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP',
  'CI/CD', 'Git', 'GitHub Actions', 'Linux', 'Terraform', 'Vite', 'Webpack', 'Jest', 'Vitest', 'Playwright',
  'Cypress', 'Unit Testing', 'Automated Testing', 'Core Web Vitals', 'Web Accessibility', 'WCAG', 'SEO',
  'Figma', 'UI/UX', 'Machine Learning', 'Deep Learning', 'TensorFlow', 'PyTorch', 'NLP', 'Data Analysis',
  'Pandas', 'NumPy', 'Power BI', 'Tableau', 'Excel', 'Firebase', 'Supabase', 'Prisma', 'Redux', 'Zustand',
  'React Native', 'Flutter', 'Swift', 'Kotlin', 'Android', 'iOS', 'OAuth', 'JWT', 'Cybersecurity', 'Agile',
  'Scrum', 'Jira', 'Performance Optimization', 'System Design',
];

const SOFT_SKILL_LEXICON = [
  'Leadership', 'Communication', 'Collaboration', 'Problem-Solving', 'Problem Solving', 'Mentorship',
  'Mentor', 'Teamwork', 'Adaptability', 'Critical Thinking', 'Time Management', 'Project Management',
  'Stakeholder Management', 'Code Reviews', 'Cross-Functional', 'Ownership', 'Attention to Detail',
  'Analytical', 'Decision Making', 'Presentation', 'Initiative', 'Strategic Thinking',
];

const WEAK_BULLET_STARTERS = [
  /^responsible\s+for\b/i,
  /^helped\b/i,
  /^worked\s+on\b/i,
  /^assisted\b/i,
  /^handled\b/i,
  /^duties\s+included\b/i,
  /^tasked\s+with\b/i,
  /^participated\s+in\b/i,
  /^involved\s+in\b/i,
];

const METRIC_REGEX = /(\d+%|\$\d+|\d+\+|\d+x\b|\b\d{2,}\b|\b\d+\.\d+\b)/i;

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'are', 'was', 'were', 'will', 'have', 'has', 'had',
  'you', 'your', 'our', 'their', 'about', 'into', 'using', 'used', 'work', 'team', 'role', 'strong', 'good',
  'years', 'year', 'experience', 'skills', 'looking', 'able', 'build', 'building', 'across', 'including',
  'such', 'more', 'other', 'also', 'well', 'high', 'new', 'based', 'within', 'through', 'must', 'should',
]);

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsTerm(text: string, term: string): boolean {
  const escaped = escapeRegex(term);
  // Handle terms with symbols like C#, .NET, CI/CD, Node.js
  const hasEdgeSymbol = /[^a-zA-Z0-9]/.test(term[0]) || /[^a-zA-Z0-9]/.test(term[term.length - 1]);
  const pattern = hasEdgeSymbol ? new RegExp(`(^|\\s|[,;/()])${escaped}($|\\s|[,;/().])`, 'i') : new RegExp(`\\b${escaped}\\b`, 'i');
  return pattern.test(text);
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

/**
 * Instant, 100% local TF-IDF / Cosine Similarity (0 - 100).
 * Used immediately while the Transformers.js Web Worker loads or as an offline fallback.
 */
export function computeLocalTfIdfSimilarity(cvText: string, jdText: string): number {
  if (!jdText.trim() || !cvText.trim()) return 0;

  const cvTokens = tokenize(cvText);
  const jdTokens = tokenize(jdText);
  if (cvTokens.length === 0 || jdTokens.length === 0) return 0;

  const cvFreq = new Map<string, number>();
  const jdFreq = new Map<string, number>();

  for (const t of cvTokens) cvFreq.set(t, (cvFreq.get(t) || 0) + 1);
  for (const t of jdTokens) jdFreq.set(t, (jdFreq.get(t) || 0) + 1);

  const vocab = new Set([...cvFreq.keys(), ...jdFreq.keys()]);
  let dot = 0;
  let magCv = 0;
  let magJd = 0;

  for (const term of vocab) {
    const a = cvFreq.get(term) || 0;
    const b = jdFreq.get(term) || 0;
    dot += a * b;
    magCv += a * a;
    magJd += b * b;
  }

  if (magCv === 0 || magJd === 0) return 0;
  const cosine = dot / (Math.sqrt(magCv) * Math.sqrt(magJd));
  // Calibrate raw bag-of-words cosine (typical strong match ~0.45-0.75) to 0-100 scale
  return Math.min(100, Math.round(Math.pow(cosine, 0.72) * 115));
}

export function extractKeywordsMatch(cvText: string, jdText: string): KeywordMatchResult {
  if (!jdText.trim()) {
    return {
      matchedHardSkills: [],
      missingHardSkills: [],
      matchedSoftSkills: [],
      missingSoftSkills: [],
      keywordCoveragePercent: 100,
    };
  }

  const jdHard: string[] = [];
  for (const skill of HARD_SKILL_LEXICON) {
    if (containsTerm(jdText, skill) && !jdHard.some((s) => s.toLowerCase() === skill.toLowerCase())) {
      jdHard.push(skill);
    }
  }

  const jdSoft: string[] = [];
  for (const skill of SOFT_SKILL_LEXICON) {
    if (containsTerm(jdText, skill) && !jdSoft.some((s) => s.toLowerCase() === skill.toLowerCase())) {
      jdSoft.push(skill);
    }
  }

  const matchedHardSkills = jdHard.filter((s) => containsTerm(cvText, s));
  const missingHardSkills = jdHard.filter((s) => !containsTerm(cvText, s));
  const matchedSoftSkills = jdSoft.filter((s) => containsTerm(cvText, s));
  const missingSoftSkills = jdSoft.filter((s) => !containsTerm(cvText, s));

  const totalSkills = jdHard.length + jdSoft.length;
  const matchedTotal = matchedHardSkills.length + matchedSoftSkills.length;
  const keywordCoveragePercent = totalSkills > 0 ? Math.round((matchedTotal / totalSkills) * 100) : 85;

  return {
    matchedHardSkills,
    missingHardSkills,
    matchedSoftSkills,
    missingSoftSkills,
    keywordCoveragePercent,
  };
}

export function isWeakBullet(bullet: string): boolean {
  const trimmed = bullet.trim();
  if (!trimmed) return false;
  return WEAK_BULLET_STARTERS.some((re) => re.test(trimmed));
}

export function hasQuantifiedMetric(bullet: string): boolean {
  return METRIC_REGEX.test(bullet);
}

export interface ScoreOptions {
  hasMultiColumnRisk?: boolean;
  hasTablesOrGraphicsRisk?: boolean;
  semanticScoreOverride?: number | null;
  semanticMethod?: 'transformers-js' | 'local-tfidf';
}

export function evaluateResumeAts(
  resume: ResumeData,
  jobDescription: string,
  options: ScoreOptions = {}
): AtsScoreReport {
  const plainText = resumeToPlainText(resume);
  const allBullets = [
    ...resume.experience.flatMap((e) => e.bullets),
    ...resume.projects.flatMap((p) => p.bullets),
  ].filter((b) => b.trim().length > 0);

  const totalBulletsCount = allBullets.length;
  const weakBulletsCount = allBullets.filter(isWeakBullet).length;
  const quantifiedBulletsCount = allBullets.filter(hasQuantifiedMetric).length;

  const checks: FormatAuditCheck[] = [];

  // 1. Single-Column & Clean Layout (25 pts)
  const layoutRisk = Boolean(options.hasMultiColumnRisk || options.hasTablesOrGraphicsRisk);
  checks.push({
    id: 'layout',
    label: 'Single-Column ATS Layout',
    severity: layoutRisk ? 'error' : 'pass',
    detail: layoutRisk
      ? 'Multi-column layout or complex tables detected — ATS parsers often scramble reading order.'
      : 'Clean single-column structure ensures 100% accurate ATS text parsing.',
    pointsEarned: layoutRisk ? 6 : 25,
    pointsMax: 25,
  });

  // 2. Contact Information Completeness (15 pts)
  const c = resume.contact;
  const contactParts = [c.fullName, c.email, c.phone, c.linkedin || c.github].filter((v) => v.trim().length > 1);
  const contactPts = Math.round((contactParts.length / 4) * 15);
  checks.push({
    id: 'contact',
    label: 'Complete Contact Header',
    severity: contactParts.length >= 4 ? 'pass' : contactParts.length >= 2 ? 'warning' : 'error',
    detail:
      contactParts.length >= 4
        ? 'Name, email, phone, and professional profile link are present.'
        : 'Add missing contact details (email, phone, LinkedIn or GitHub) so recruiters can reach you.',
    pointsEarned: contactPts,
    pointsMax: 15,
  });

  // 3. Standard ATS Section Headings (20 pts)
  const hasSummary = resume.summary.trim().length > 25;
  const hasExp = resume.experience.length > 0;
  const hasSkills = resume.skills.some((g) => g.items.length > 0);
  const hasEdu = resume.education.length > 0;
  const presentSections = [hasSummary, hasExp, hasSkills, hasEdu].filter(Boolean).length;
  checks.push({
    id: 'headings',
    label: 'Standard ATS Section Headings',
    severity: presentSections === 4 ? 'pass' : presentSections >= 3 ? 'warning' : 'error',
    detail:
      presentSections === 4
        ? 'All core ATS sections (Summary, Experience, Skills, Education) are cleanly structured.'
        : 'Include Summary, Work Experience, Technical Skills, and Education for standard ATS parsing.',
    pointsEarned: presentSections * 5,
    pointsMax: 20,
  });

  // 4. Strong Action Verbs (20 pts)
  const strongRatio = totalBulletsCount > 0 ? (totalBulletsCount - weakBulletsCount) / totalBulletsCount : 0;
  const verbPts = Math.round(strongRatio * 20);
  checks.push({
    id: 'verbs',
    label: 'Strong Action Verbs',
    severity: weakBulletsCount === 0 && totalBulletsCount > 0 ? 'pass' : weakBulletsCount <= 2 ? 'warning' : 'error',
    detail:
      weakBulletsCount === 0 && totalBulletsCount > 0
        ? 'Every bullet starts with a strong, active verb.'
        : `${weakBulletsCount} bullet(s) start with passive phrases ("Responsible for", "Helped", "Worked on"). Use Impact Booster to upgrade them.`,
    pointsEarned: verbPts,
    pointsMax: 20,
  });

  // 5. Quantified Achievements / Metrics (20 pts)
  const metricRatio = totalBulletsCount > 0 ? Math.min(1, quantifiedBulletsCount / Math.max(1, totalBulletsCount * 0.6)) : 0;
  const metricPts = Math.round(metricRatio * 20);
  checks.push({
    id: 'metrics',
    label: 'Quantified Impact & Metrics',
    severity: quantifiedBulletsCount >= Math.max(2, Math.ceil(totalBulletsCount * 0.5)) ? 'pass' : quantifiedBulletsCount >= 1 ? 'warning' : 'error',
    detail:
      quantifiedBulletsCount >= Math.max(2, Math.ceil(totalBulletsCount * 0.5))
        ? `${quantifiedBulletsCount} of ${totalBulletsCount} bullets include measurable numbers or percentages.`
        : `Only ${quantifiedBulletsCount} of ${totalBulletsCount} bullets include metrics (e.g., "reduced load time by 35%", "served 10k+ users").`,
    pointsEarned: metricPts,
    pointsMax: 20,
  });

  const formatScore = checks.reduce((sum, ch) => sum + ch.pointsEarned, 0);
  const keywords = extractKeywordsMatch(plainText, jobDescription);
  const keywordScore = keywords.keywordCoveragePercent;

  const fallbackSemantic = jobDescription.trim() ? computeLocalTfIdfSimilarity(plainText, jobDescription) : 78;
  const semanticScore =
    typeof options.semanticScoreOverride === 'number' && !Number.isNaN(options.semanticScoreOverride)
      ? Math.max(0, Math.min(100, Math.round(options.semanticScoreOverride)))
      : fallbackSemantic;

  const impactScore = Math.round(((verbPts + metricPts) / 40) * 100);

  // Weighted overall ATS score
  const overallScore = jobDescription.trim()
    ? Math.round(formatScore * 0.35 + keywordScore * 0.35 + semanticScore * 0.2 + impactScore * 0.1)
    : Math.round(formatScore * 0.7 + impactScore * 0.3);

  return {
    overallScore: Math.max(0, Math.min(100, overallScore)),
    formatScore,
    keywordScore,
    semanticScore,
    impactScore,
    semanticMethod: options.semanticMethod || 'local-tfidf',
    checks,
    keywords,
    weakBulletsCount,
    quantifiedBulletsCount,
    totalBulletsCount,
  };
}
