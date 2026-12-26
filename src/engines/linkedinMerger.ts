import type {
  EducationItem,
  ExperienceItem,
  ResumeData,
} from '../types/resume';
import { structureRawResumeText } from './resumeStructurer';

export interface FieldConflict {
  field: 'headline' | 'location' | 'summary' | 'linkedin';
  label: string;
  cvValue: string;
  linkedinValue: string;
}

export interface LinkedInDiffReport {
  normalizedUrl: string;
  conflicts: FieldConflict[];
  newExperience: ExperienceItem[];
  newEducation: EducationItem[];
  newCertifications: string[];
  newSkills: string[];
  totalAdditions: number;
}

export interface LinkedInMergeSelection {
  useLinkedinHeadline: boolean;
  useLinkedinLocation: boolean;
  useLinkedinSummary: boolean;
  addExperience: boolean;
  addEducation: boolean;
  addCertifications: boolean;
  addSkills: boolean;
}

/**
 * Validates and normalizes a LinkedIn profile URL (e.g. "https://www.linkedin.com/in/chirananimnaka/" -> "linkedin.com/in/chirananimnaka").
 * Returns null if invalid.
 */
export function normalizeLinkedInUrl(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  // Support bare handle like "chirananimnaka" or full URL
  const urlMatch = trimmed.match(
    /(?:https?:\/\/)?(?:[a-z]{2,3}\.)?(?:www\.)?linkedin\.com\/in\/([a-zA-Z0-9\-_%]+)/i
  );
  if (urlMatch) {
    return `linkedin.com/in/${urlMatch[1].replace(/\/+$/, '')}`;
  }

  return null;
}

function normKey(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

/**
 * Cleans LinkedIn-specific noise (e.g., "Top Skills", "Page 1 of 2", "Show credential", "· Full-time")
 * before passing through our structured resume parser.
 */
export function preprocessLinkedInText(rawText: string): string {
  return rawText
    .replace(/\bTop Skills\b/gi, 'TECHNICAL SKILLS')
    .replace(/\bLicenses\s*&\s*certifications\b/gi, 'CERTIFICATIONS')
    .replace(/\bHonors\s*&\s*Awards\b/gi, 'PROJECTS')
    .replace(/^Page\s+\d+\s+of\s+\d+$/gim, '')
    .replace(/^Show credential$/gim, '')
    .replace(/^See credential$/gim, '')
    .replace(/^\d+\+?\s+connections?$/gim, '')
    .replace(/^\d+\+?\s+followers?$/gim, '')
    .replace(/\s*·\s*(Full-time|Part-time|Internship|Contract|Freelance|Self-employed|On-site|Remote|Hybrid)/gi, '')
    .trim();
}

/**
 * Compares parsed LinkedIn profile text against the current CV to find:
 * 1. Conflicts (Headline, Location, Summary, LinkedIn URL)
 * 2. Missing items in CV (New Work Experience, Education, Certifications, Technical/Soft Skills)
 */
export function analyzeLinkedInDiff(
  currentResume: ResumeData,
  linkedinRawText: string,
  linkedinUrlInput = ''
): LinkedInDiffReport {
  const normalizedUrl =
    normalizeLinkedInUrl(linkedinUrlInput) ||
    normalizeLinkedInUrl(linkedinRawText) ||
    '';

  const cleanedText = preprocessLinkedInText(linkedinRawText);
  const liResume = cleanedText ? structureRawResumeText(cleanedText, null) : null;

  const conflicts: FieldConflict[] = [];

  if (normalizedUrl && currentResume.contact.linkedin.toLowerCase() !== normalizedUrl.toLowerCase()) {
    if (currentResume.contact.linkedin.trim()) {
      conflicts.push({
        field: 'linkedin',
        label: 'LinkedIn URL',
        cvValue: currentResume.contact.linkedin,
        linkedinValue: normalizedUrl,
      });
    }
  }

  if (!liResume) {
    return {
      normalizedUrl,
      conflicts,
      newExperience: [],
      newEducation: [],
      newCertifications: [],
      newSkills: [],
      totalAdditions: normalizedUrl && !currentResume.contact.linkedin.trim() ? 1 : 0,
    };
  }

  if (
    liResume.contact.headline &&
    normKey(liResume.contact.headline) !== normKey(currentResume.contact.headline) &&
    liResume.contact.headline.toLowerCase() !== 'software engineer'
  ) {
    conflicts.push({
      field: 'headline',
      label: 'Headline / Title',
      cvValue: currentResume.contact.headline || '(Empty in CV)',
      linkedinValue: liResume.contact.headline,
    });
  }

  if (
    liResume.contact.location &&
    normKey(liResume.contact.location) !== normKey(currentResume.contact.location)
  ) {
    conflicts.push({
      field: 'location',
      label: 'Location',
      cvValue: currentResume.contact.location || '(Empty in CV)',
      linkedinValue: liResume.contact.location,
    });
  }

  if (
    liResume.summary.trim().length > 35 &&
    normKey(liResume.summary) !== normKey(currentResume.summary)
  ) {
    conflicts.push({
      field: 'summary',
      label: 'Professional Summary',
      cvValue: currentResume.summary || '(Empty in CV)',
      linkedinValue: liResume.summary,
    });
  }

  // Missing Experience roles (check by normalized role + company similarity)
  const existingExpKeys = currentResume.experience.map(
    (e) => `${normKey(e.role)}|${normKey(e.company)}`
  );
  const newExperience = liResume.experience.filter((liExp) => {
    const rKey = normKey(liExp.role);
    const cKey = normKey(liExp.company);
    if (!rKey) return false;
    return !existingExpKeys.some(
      (ex) => ex === `${rKey}|${cKey}` || (rKey.length > 5 && ex.includes(rKey))
    );
  });

  // Missing Education entries
  const existingEduKeys = currentResume.education.map(
    (e) => `${normKey(e.degree)} ${normKey(e.institution)}`
  );
  const newEducation = liResume.education.filter((liEdu) => {
    const dKey = normKey(liEdu.degree);
    const iKey = normKey(liEdu.institution);
    if (!dKey) return false;
    return !existingEduKeys.some(
      (ex) => (dKey.length > 6 && ex.includes(dKey)) || (iKey.length > 8 && ex.includes(iKey))
    );
  });

  // Missing Certifications
  const existingCertKeys = currentResume.certifications.map(normKey);
  const newCertifications = liResume.certifications.filter((cert) => {
    const cKey = normKey(cert);
    if (cKey.length < 4) return false;
    return !existingCertKeys.some(
      (ex) => ex === cKey || ex.includes(cKey.slice(0, 22)) || cKey.includes(ex.slice(0, 22))
    );
  });

  // Missing Skills
  const existingSkills = new Set(
    currentResume.skills.flatMap((g) => g.items.map((s) => s.toLowerCase().trim()))
  );
  const liSkills = Array.from(
    new Set(liResume.skills.flatMap((g) => g.items.map((s) => s.trim())).filter(Boolean))
  );
  const newSkills = liSkills.filter((s) => !existingSkills.has(s.toLowerCase()));

  const totalAdditions =
    newExperience.length +
    newEducation.length +
    newCertifications.length +
    newSkills.length +
    (normalizedUrl && !currentResume.contact.linkedin.trim() ? 1 : 0);

  return {
    normalizedUrl,
    conflicts,
    newExperience,
    newEducation,
    newCertifications,
    newSkills,
    totalAdditions,
  };
}

/**
 * Merges selected LinkedIn enrichments and conflict resolutions into the current ResumeData.
 */
export function mergeLinkedInIntoResume(
  currentResume: ResumeData,
  diff: LinkedInDiffReport,
  selection: LinkedInMergeSelection
): ResumeData {
  const next: ResumeData = {
    ...currentResume,
    contact: { ...currentResume.contact },
    experience: [...currentResume.experience],
    education: [...currentResume.education],
    certifications: [...currentResume.certifications],
    skills: currentResume.skills.map((g) => ({ ...g, items: [...g.items] })),
  };

  if (diff.normalizedUrl) {
    next.contact.linkedin = diff.normalizedUrl;
  }

  for (const conflict of diff.conflicts) {
    if (conflict.field === 'headline' && selection.useLinkedinHeadline) {
      next.contact.headline = conflict.linkedinValue;
    }
    if (conflict.field === 'location' && selection.useLinkedinLocation) {
      next.contact.location = conflict.linkedinValue;
    }
    if (conflict.field === 'summary' && selection.useLinkedinSummary) {
      next.summary = conflict.linkedinValue;
    }
  }

  if (selection.addExperience && diff.newExperience.length > 0) {
    next.experience = [
      ...next.experience,
      ...diff.newExperience.map((e, i) => ({ ...e, id: `li-exp-${Date.now()}-${i}` })),
    ];
  }

  if (selection.addEducation && diff.newEducation.length > 0) {
    next.education = [
      ...next.education,
      ...diff.newEducation.map((e, i) => ({ ...e, id: `li-edu-${Date.now()}-${i}` })),
    ];
  }

  if (selection.addCertifications && diff.newCertifications.length > 0) {
    next.certifications = [...next.certifications, ...diff.newCertifications];
  }

  if (selection.addSkills && diff.newSkills.length > 0) {
    if (next.skills.length === 0) {
      next.skills.push({
        id: `li-skill-${Date.now()}`,
        category: 'LinkedIn Skills',
        items: [...diff.newSkills],
      });
    } else {
      const existingGroup = next.skills.find((g) => g.category === 'LinkedIn Skills');
      if (existingGroup) {
        existingGroup.items = Array.from(new Set([...existingGroup.items, ...diff.newSkills]));
      } else {
        next.skills.push({
          id: `li-skill-${Date.now()}`,
          category: 'LinkedIn Skills',
          items: [...diff.newSkills],
        });
      }
    }
  }

  return next;
}
