import type { AtsScoreReport, FormatAuditCheck, KeywordMatchResult, ResumeData } from '../types/resume';
import { resumeToPlainText } from './resumeStructurer';

interface SkillEntry {
  canonical: string;
  aliases: string[];
}

const HARD_SKILL_LEXICON: SkillEntry[] = [
  { canonical: 'React', aliases: ['React', 'React.js', 'ReactJS'] },
  { canonical: 'TypeScript', aliases: ['TypeScript'] },
  { canonical: 'JavaScript', aliases: ['JavaScript', 'ES6+'] },
  { canonical: 'Next.js', aliases: ['Next.js', 'NextJS'] },
  { canonical: 'Vue', aliases: ['Vue', 'Vue.js'] },
  { canonical: 'Angular', aliases: ['Angular'] },
  { canonical: 'Svelte', aliases: ['Svelte'] },
  { canonical: 'HTML5', aliases: ['HTML5', 'HTML'] },
  { canonical: 'CSS3', aliases: ['CSS3', 'CSS'] },
  { canonical: 'Tailwind CSS', aliases: ['Tailwind CSS', 'Tailwind'] },
  { canonical: 'Sass', aliases: ['Sass', 'SCSS'] },
  { canonical: 'Node.js', aliases: ['Node.js', 'NodeJS'] },
  { canonical: 'Express', aliases: ['Express', 'Express.js'] },
  { canonical: 'Python', aliases: ['Python'] },
  { canonical: 'Django', aliases: ['Django'] },
  { canonical: 'FastAPI', aliases: ['FastAPI'] },
  { canonical: 'Flask', aliases: ['Flask'] },
  { canonical: 'Java', aliases: ['Java'] },
  { canonical: 'Spring Boot', aliases: ['Spring Boot'] },
  { canonical: 'C#', aliases: ['C#'] },
  { canonical: '.NET', aliases: ['.NET', 'ASP.NET'] },
  { canonical: 'Go', aliases: ['Golang', 'Go'] },
  { canonical: 'Rust', aliases: ['Rust'] },
  { canonical: 'PHP', aliases: ['PHP'] },
  { canonical: 'Laravel', aliases: ['Laravel'] },
  { canonical: 'SQL', aliases: ['SQL'] },
  { canonical: 'PostgreSQL', aliases: ['PostgreSQL', 'Postgres'] },
  { canonical: 'MySQL', aliases: ['MySQL'] },
  { canonical: 'MongoDB', aliases: ['MongoDB'] },
  { canonical: 'Redis', aliases: ['Redis'] },
  { canonical: 'GraphQL', aliases: ['GraphQL'] },
  { canonical: 'REST APIs', aliases: ['REST APIs', 'REST API', 'RESTful APIs'] },
  { canonical: 'Microservices', aliases: ['Microservices'] },
  { canonical: 'Docker', aliases: ['Docker'] },
  { canonical: 'Kubernetes', aliases: ['Kubernetes', 'K8s'] },
  { canonical: 'AWS', aliases: ['AWS', 'Amazon Web Services'] },
  { canonical: 'Azure', aliases: ['Azure'] },
  { canonical: 'GCP', aliases: ['GCP', 'Google Cloud'] },
  { canonical: 'CI/CD', aliases: ['CI/CD', 'CICD'] },
  { canonical: 'Git', aliases: ['Git'] },
  { canonical: 'GitHub Actions', aliases: ['GitHub Actions'] },
  { canonical: 'Linux', aliases: ['Linux'] },
  { canonical: 'Terraform', aliases: ['Terraform'] },
  { canonical: 'Vite', aliases: ['Vite'] },
  { canonical: 'Webpack', aliases: ['Webpack'] },
  { canonical: 'Jest', aliases: ['Jest'] },
  { canonical: 'Vitest', aliases: ['Vitest'] },
  { canonical: 'Playwright', aliases: ['Playwright'] },
  { canonical: 'Cypress', aliases: ['Cypress'] },
  { canonical: 'Automated Testing', aliases: ['Automated Testing', 'Unit Testing'] },
  { canonical: 'Core Web Vitals', aliases: ['Core Web Vitals'] },
  { canonical: 'Web Accessibility', aliases: ['Web Accessibility', 'WCAG', 'a11y'] },
  { canonical: 'SEO', aliases: ['SEO'] },
  { canonical: 'Figma', aliases: ['Figma'] },
  { canonical: 'UI/UX', aliases: ['UI/UX', 'UX Design', 'UI Design'] },
  { canonical: 'Machine Learning', aliases: ['Machine Learning'] },
  { canonical: 'Deep Learning', aliases: ['Deep Learning'] },
  { canonical: 'TensorFlow', aliases: ['TensorFlow'] },
  { canonical: 'PyTorch', aliases: ['PyTorch'] },
  { canonical: 'NLP', aliases: ['NLP', 'Natural Language Processing'] },
  { canonical: 'Data Analysis', aliases: ['Data Analysis', 'Data Analytics'] },
  { canonical: 'Power BI', aliases: ['Power BI'] },
  { canonical: 'Tableau', aliases: ['Tableau'] },
  { canonical: 'Excel', aliases: ['Excel'] },
  { canonical: 'Firebase', aliases: ['Firebase'] },
  { canonical: 'Supabase', aliases: ['Supabase'] },
  { canonical: 'Prisma', aliases: ['Prisma'] },
  { canonical: 'Redux', aliases: ['Redux'] },
  { canonical: 'React Native', aliases: ['React Native'] },
  { canonical: 'Flutter', aliases: ['Flutter'] },
  { canonical: 'OAuth', aliases: ['OAuth', 'JWT'] },
  { canonical: 'Agile', aliases: ['Agile', 'Scrum'] },
  { canonical: 'Jira', aliases: ['Jira'] },
  { canonical: 'Performance Optimization', aliases: ['Performance Optimization'] },
  { canonical: 'System Design', aliases: ['System Design'] },
];

const SOFT_SKILL_LEXICON: SkillEntry[] = [
  { canonical: 'Leadership', aliases: ['Leadership'] },
  { canonical: 'Communication', aliases: ['Communication'] },
  { canonical: 'Collaboration', aliases: ['Collaboration', 'Teamwork'] },
  { canonical: 'Problem-Solving', aliases: ['Problem-Solving', 'Problem Solving'] },
  { canonical: 'Mentorship', aliases: ['Mentorship', 'Mentor'] },
  { canonical: 'Adaptability', aliases: ['Adaptability'] },
  { canonical: 'Critical Thinking', aliases: ['Critical Thinking'] },
  { canonical: 'Time Management', aliases: ['Time Management'] },
  { canonical: 'Project Management', aliases: ['Project Management'] },
  { canonical: 'Stakeholder Management', aliases: ['Stakeholder Management'] },
  { canonical: 'Code Reviews', aliases: ['Code Reviews', 'Code Review'] },
  { canonical: 'Cross-Functional', aliases: ['Cross-Functional'] },
  { canonical: 'Ownership', aliases: ['Ownership'] },
  { canonical: 'Attention to Detail', aliases: ['Attention to Detail'] },
  { canonical: 'Presentation', aliases: ['Presentation', 'Presentation Skills'] },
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
  const hasEdgeSymbol = /[^a-zA-Z0-9]/.test(term[0]) || /[^a-zA-Z0-9]/.test(term[term.length - 1]);
  const pattern = hasEdgeSymbol
    ? new RegExp(`(^|[\\s,;/():\\-])${escaped}($|[\\s,;/().:\\-])`, 'i')
    : new RegExp(`\\b${escaped}\\b`, 'i');
  return pattern.test(text);
}

function containsSkillEntry(text: string, entry: SkillEntry): boolean {
  return entry.aliases.some((alias) => containsTerm(text, alias));
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

export function computeLocalTfIdfSimilarity(cvText: string, jdText: string): number {
  if (!jdText.trim() || cvText.trim().length < 20) return 0;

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
  return Math.min(100, Math.round(Math.pow(cosine, 0.72) * 115));
}

export function extractKeywordsMatch(cvText: string, jdText: string): KeywordMatchResult {
  if (!jdText.trim()) {
    return {
      matchedHardSkills: [],
      missingHardSkills: [],
      matchedSoftSkills: [],
      missingSoftSkills: [],
      keywordCoveragePercent: cvText.trim().length < 20 ? 0 : 100,
    };
  }

  const jdHard = HARD_SKILL_LEXICON.filter((entry) => containsSkillEntry(jdText, entry));
  const jdSoft = SOFT_SKILL_LEXICON.filter((entry) => containsSkillEntry(jdText, entry));

  const matchedHardSkills = jdHard.filter((e) => containsSkillEntry(cvText, e)).map((e) => e.canonical);
  const missingHardSkills = jdHard.filter((e) => !containsSkillEntry(cvText, e)).map((e) => e.canonical);
  const matchedSoftSkills = jdSoft.filter((e) => containsSkillEntry(cvText, e)).map((e) => e.canonical);
  const missingSoftSkills = jdSoft.filter((e) => !containsSkillEntry(cvText, e)).map((e) => e.canonical);

  const totalSkills = jdHard.length + jdSoft.length;
  const matchedTotal = matchedHardSkills.length + matchedSoftSkills.length;

  let keywordCoveragePercent: number;
  if (totalSkills > 0) {
    keywordCoveragePercent = Math.round((matchedTotal / totalSkills) * 100);
  } else {
    // Non-tech JD fallback: use token overlap instead of hardcoded 85%
    keywordCoveragePercent = computeLocalTfIdfSimilarity(cvText, jdText);
  }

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

/**
 * Checks for genuine quantified metrics (%, $, multipliers, counts), excluding 4-digit years (e.g. 2024).
 */
export function hasQuantifiedMetric(bullet: string): boolean {
  const withoutYears = bullet.replace(/\b(19|20)\d{2}\b/g, ' ');
  return /(\d+(?:\.\d+)?%|\$\d+[\d,.]*[kKmMbB]?|\b\d+\+|\b\d+(?:\.\d+)?x\b|\b\d{2,}\b)/.test(withoutYears);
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
  const isEmptyResume = plainText.trim().length < 20;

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
    severity: isEmptyResume || layoutRisk ? 'error' : 'pass',
    detail: isEmptyResume
      ? 'Add resume content to evaluate layout compatibility.'
      : layoutRisk
        ? 'Multi-column layout or complex tables detected — ATS parsers often scramble reading order.'
        : 'Clean single-column structure ensures 100% accurate ATS text parsing.',
    pointsEarned: isEmptyResume ? 0 : layoutRisk ? 6 : 25,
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
    severity:
      totalBulletsCount === 0
        ? 'error'
        : weakBulletsCount === 0
          ? 'pass'
          : weakBulletsCount <= 2
            ? 'warning'
            : 'error',
    detail:
      totalBulletsCount === 0
        ? 'Add achievement bullet points under Work Experience or Projects to showcase your impact.'
        : weakBulletsCount === 0
          ? 'Every bullet starts with a strong, active verb.'
          : `${weakBulletsCount} bullet(s) start with passive phrases ("Responsible for", "Helped", "Worked on"). Use Impact Booster to upgrade them.`,
    pointsEarned: verbPts,
    pointsMax: 20,
  });

  // 5. Quantified Achievements / Metrics (20 pts)
  const metricRatio =
    totalBulletsCount > 0 ? Math.min(1, quantifiedBulletsCount / Math.max(1, totalBulletsCount * 0.6)) : 0;
  const metricPts = Math.round(metricRatio * 20);
  checks.push({
    id: 'metrics',
    label: 'Quantified Impact & Metrics',
    severity:
      totalBulletsCount === 0
        ? 'error'
        : quantifiedBulletsCount >= Math.max(2, Math.ceil(totalBulletsCount * 0.5))
          ? 'pass'
          : quantifiedBulletsCount >= 1
            ? 'warning'
            : 'error',
    detail:
      totalBulletsCount === 0
        ? 'Add bullet points with measurable numbers (e.g., "reduced load time by 35%", "served 10k+ users").'
        : quantifiedBulletsCount >= Math.max(2, Math.ceil(totalBulletsCount * 0.5))
          ? `${quantifiedBulletsCount} of ${totalBulletsCount} bullets include measurable numbers or percentages.`
          : `Only ${quantifiedBulletsCount} of ${totalBulletsCount} bullets include metrics (e.g., "reduced load time by 35%", "served 10k+ users").`,
    pointsEarned: metricPts,
    pointsMax: 20,
  });

  const formatScore = checks.reduce((sum, ch) => sum + ch.pointsEarned, 0);
  const keywords = extractKeywordsMatch(plainText, jobDescription);
  const keywordScore = keywords.keywordCoveragePercent;

  const fallbackSemantic = isEmptyResume
    ? 0
    : jobDescription.trim()
      ? computeLocalTfIdfSimilarity(plainText, jobDescription)
      : 78;
  const semanticScore =
    typeof options.semanticScoreOverride === 'number' && !Number.isNaN(options.semanticScoreOverride)
      ? Math.max(0, Math.min(100, Math.round(options.semanticScoreOverride)))
      : fallbackSemantic;

  const impactScore = Math.round(((verbPts + metricPts) / 40) * 100);

  const overallScore = isEmptyResume
    ? 0
    : jobDescription.trim()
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
