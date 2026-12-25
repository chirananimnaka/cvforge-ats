import type {
  ContactInfo,
  EducationItem,
  ExperienceItem,
  ProjectItem,
  ResumeData,
  SectionId,
  SkillGroup,
} from '../types/resume';

const uid = (prefix: string, idx: number) => `${prefix}-${idx}-${Math.random().toString(36).slice(2, 7)}`;

const SECTION_PATTERNS: { key: SectionId; regex: RegExp }[] = [
  {
    key: 'summary',
    regex: /^(professional\s+summary|summary|profile|about\s+me|career\s+objective|objective)\b/i,
  },
  {
    key: 'experience',
    regex: /^(work\s+experience|professional\s+experience|experience|employment\s+history|career\s+history)\b/i,
  },
  {
    key: 'projects',
    regex: /^(projects|key\s+projects|personal\s+projects|selected\s+projects|academic\s+projects)\b/i,
  },
  {
    key: 'skills',
    regex: /^(technical\s+skills|core\s+competencies|skills|technologies|skills\s*&\s*tools|expertise)\b/i,
  },
  {
    key: 'education',
    regex: /^(education|academic\s+background|qualifications)\b/i,
  },
  {
    key: 'certifications',
    regex: /^(certifications|licenses\s*&\s*certifications|certificates|awards\s*&\s*certifications)\b/i,
  },
];

export const DEFAULT_SECTION_ORDER: SectionId[] = [
  'summary',
  'experience',
  'projects',
  'skills',
  'education',
  'certifications',
];

function cleanLine(line: string): string {
  return line.replace(/\s+/g, ' ').trim();
}

function stripBulletPrefix(line: string): string {
  return line.replace(/^[\s•●▪◦‣–—\-*]+/, '').trim();
}

function isBulletLine(line: string): boolean {
  return /^[\s]*([•●▪◦‣\-*]|\d+\.)\s+/.test(line);
}

function extractContact(headerLines: string[], fullText: string): ContactInfo {
  const emailMatch = fullText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = fullText.match(/(\+?\d{1,3}[\s.-]?)?(\(?\d{2,4}\)?[\s.-]?)\d{3,4}[\s.-]?\d{3,4}/);
  const linkedinMatch = fullText.match(/(https?:\/\/)?(www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  const githubMatch = fullText.match(/(https?:\/\/)?(www\.)?github\.com\/[a-zA-Z0-9_-]+/i);
  const websiteMatch = fullText.match(
    /(https?:\/\/)?(www\.)?(?!linkedin\.com|github\.com)[a-zA-Z0-9-]+\.(dev|io|me|com|org|app)(\/[^\s|,]*)?/i
  );

  // Pick first non-contact line as fullName
  const nonContactLines = headerLines.filter(
    (l) =>
      l.length >= 3 &&
      l.length <= 70 &&
      !l.includes('@') &&
      !/linkedin\.com|github\.com|http/i.test(l) &&
      !/^\+?\d[\d\s\-()]{6,}$/.test(l)
  );

  const fullName = nonContactLines[0] || 'Your Full Name';
  const headline = nonContactLines[1] && nonContactLines[1].length <= 85 ? nonContactLines[1] : 'Software Engineer';

  // Try to detect location like "Colombo, Sri Lanka" or "San Francisco, CA"
  let location = '';
  for (const line of headerLines) {
    const locMatch = line.match(/\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*,\s*(?:[A-Z]{2}|[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*))\b/);
    if (locMatch && !line.includes('@')) {
      location = locMatch[1];
      break;
    }
  }

  return {
    fullName,
    headline,
    email: emailMatch ? emailMatch[0] : '',
    phone: phoneMatch ? phoneMatch[0].trim() : '',
    location,
    linkedin: linkedinMatch ? linkedinMatch[0].replace(/^https?:\/\//i, '') : '',
    github: githubMatch ? githubMatch[0].replace(/^https?:\/\//i, '') : '',
    website: websiteMatch ? websiteMatch[0].replace(/^https?:\/\//i, '') : '',
  };
}

function parseExperience(lines: string[]): ExperienceItem[] {
  const items: ExperienceItem[] = [];
  let current: ExperienceItem | null = null;
  const dateRangeRegex =
    /\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\d{4})\s*[-–—to]+\s*((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\d{4}|Present|Current)\b/i;

  for (const rawLine of lines) {
    const line = cleanLine(rawLine);
    if (!line) continue;

    const dateMatch = line.match(dateRangeRegex);
    const bullet = isBulletLine(rawLine);

    if (!bullet && (dateMatch || (line.includes('|') && line.length < 110) || (line.includes(' at ') && line.length < 95))) {
      if (current) items.push(current);

      const startDate = dateMatch ? dateMatch[1] : '';
      const endDate = dateMatch ? dateMatch[2] : '';
      const withoutDate = dateMatch ? line.replace(dateMatch[0], '').replace(/[|•–—\-]+$/g, '').trim() : line;

      let role = withoutDate;
      let company = '';
      let location = '';

      if (withoutDate.includes('|')) {
        const parts = withoutDate.split('|').map((p) => p.trim()).filter(Boolean);
        role = parts[0] || '';
        company = parts[1] || '';
        location = parts[2] || '';
      } else if (withoutDate.includes(' — ') || withoutDate.includes(' - ')) {
        const parts = withoutDate.split(/\s+[—–-]\s+/).map((p) => p.trim()).filter(Boolean);
        role = parts[0] || '';
        company = parts[1] || '';
        location = parts[2] || '';
      } else if (/\s+at\s+/i.test(withoutDate)) {
        const parts = withoutDate.split(/\s+at\s+/i).map((p) => p.trim());
        role = parts[0] || '';
        company = parts[1] || '';
      }

      current = {
        id: uid('exp', items.length),
        role: role || 'Role Title',
        company: company || 'Company Name',
        location,
        startDate,
        endDate,
        bullets: [],
      };
    } else if (current) {
      const text = stripBulletPrefix(line);
      if (text) {
        if (!current.company || current.company === 'Company Name') {
          // If second header line is company + location
          if (!bullet && text.length < 70 && current.bullets.length === 0) {
            const parts = text.split(/[|,]/).map((p) => p.trim());
            current.company = parts[0] || current.company;
            if (parts[1]) current.location = parts.slice(1).join(', ');
            continue;
          }
        }
        current.bullets.push(text);
      }
    } else {
      // Fallback: start an item if no header detected yet
      current = {
        id: uid('exp', items.length),
        role: stripBulletPrefix(line),
        company: '',
        location: '',
        startDate: '',
        endDate: '',
        bullets: [],
      };
    }
  }

  if (current) items.push(current);
  return items;
}

function parseProjects(lines: string[]): ProjectItem[] {
  const items: ProjectItem[] = [];
  let current: ProjectItem | null = null;

  for (const rawLine of lines) {
    const line = cleanLine(rawLine);
    if (!line) continue;

    const bullet = isBulletLine(rawLine);
    if (!bullet && (line.includes('|') || line.length < 85)) {
      if (current && (current.bullets.length > 0 || current.name)) {
        items.push(current);
      }
      const parts = line.split('|').map((p) => p.trim()).filter(Boolean);
      const urlMatch = line.match(/https?:\/\/\S+|github\.com\/\S+/i);
      current = {
        id: uid('proj', items.length),
        name: parts[0] || line,
        techStack: parts[1] && !/https?:\/\/|github\.com/i.test(parts[1]) ? parts[1] : '',
        link: urlMatch ? urlMatch[0] : '',
        bullets: [],
      };
    } else if (current) {
      const text = stripBulletPrefix(line);
      if (text) current.bullets.push(text);
    } else {
      current = {
        id: uid('proj', items.length),
        name: stripBulletPrefix(line),
        techStack: '',
        link: '',
        bullets: [],
      };
    }
  }

  if (current) items.push(current);
  return items;
}

function parseSkills(lines: string[]): SkillGroup[] {
  const groups: SkillGroup[] = [];
  const uncategorized: string[] = [];

  for (const rawLine of lines) {
    const line = stripBulletPrefix(cleanLine(rawLine));
    if (!line) continue;

    const colonIdx = line.indexOf(':');
    if (colonIdx > 1 && colonIdx < 35) {
      const category = line.slice(0, colonIdx).trim();
      const rest = line.slice(colonIdx + 1).trim();
      const items = rest
        .split(/[,|•;/]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0 && s.length <= 45);
      if (items.length > 0) {
        groups.push({ id: uid('skill', groups.length), category, items });
        continue;
      }
    }

    const parts = line
      .split(/[,|•;/]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && s.length <= 45);
    uncategorized.push(...parts);
  }

  if (uncategorized.length > 0) {
    groups.push({
      id: uid('skill', groups.length),
      category: groups.length === 0 ? 'Technical Skills' : 'Additional Skills',
      items: Array.from(new Set(uncategorized)),
    });
  }

  return groups;
}

function parseEducation(lines: string[]): EducationItem[] {
  const items: EducationItem[] = [];
  let current: EducationItem | null = null;
  const yearRegex = /\b(19|20)\d{2}(\s*[-–—]\s*((19|20)\d{2}|Present|Expected))?\b/i;
  const gpaRegex = /\bGPA[:\s]*([0-4]\.\d{1,2}(?:\/[0-4]\.\d{1,2})?)/i;

  for (const rawLine of lines) {
    const line = stripBulletPrefix(cleanLine(rawLine));
    if (!line) continue;

    const yearMatch = line.match(yearRegex);
    const gpaMatch = line.match(gpaRegex);

    if (
      /bachelor|master|b\.?sc|m\.?sc|b\.?tech|ph\.?d|diploma|degree|associate|university|institute|college/i.test(line) &&
      (!current || current.degree)
    ) {
      if (current && current.degree && current.institution) {
        items.push(current);
        current = null;
      }
      if (!current) {
        const parts = line.split(/[|–—-]/).map((p) => p.trim()).filter(Boolean);
        current = {
          id: uid('edu', items.length),
          degree: parts[0] || line,
          institution: parts[1] || '',
          location: '',
          graduationDate: yearMatch ? yearMatch[0] : '',
          gpa: gpaMatch ? gpaMatch[1] : '',
        };
      } else {
        if (!current.institution) current.institution = line.replace(yearRegex, '').trim();
        if (yearMatch && !current.graduationDate) current.graduationDate = yearMatch[0];
        if (gpaMatch && !current.gpa) current.gpa = gpaMatch[1];
      }
    } else if (current) {
      if (yearMatch && !current.graduationDate) current.graduationDate = yearMatch[0];
      if (gpaMatch && !current.gpa) current.gpa = gpaMatch[1];
      if (!current.institution && !yearMatch) {
        current.institution = line;
      }
    } else {
      current = {
        id: uid('edu', items.length),
        degree: line,
        institution: '',
        location: '',
        graduationDate: yearMatch ? yearMatch[0] : '',
        gpa: gpaMatch ? gpaMatch[1] : '',
      };
    }
  }

  if (current) items.push(current);
  return items;
}

export function structureRawResumeText(rawText: string, photoDataUrl: string | null = null): ResumeData {
  const rawLines = rawText.split(/\r?\n/);
  const buckets: Record<'header' | SectionId, string[]> = {
    header: [],
    summary: [],
    experience: [],
    projects: [],
    skills: [],
    education: [],
    certifications: [],
  };

  let activeSection: 'header' | SectionId = 'header';
  const detectedOrder: SectionId[] = [];

  for (const rawLine of rawLines) {
    const cleaned = cleanLine(rawLine);
    if (!cleaned) continue;

    // Check if this line is a section heading (short line matching known section header)
    let matchedSection: SectionId | null = null;
    if (cleaned.length <= 45) {
      const normalized = cleaned.replace(/[:\-–—_]+$/g, '').trim();
      for (const pattern of SECTION_PATTERNS) {
        if (pattern.regex.test(normalized)) {
          matchedSection = pattern.key;
          break;
        }
      }
    }

    if (matchedSection) {
      activeSection = matchedSection;
      if (!detectedOrder.includes(matchedSection)) {
        detectedOrder.push(matchedSection);
      }
      continue;
    }

    buckets[activeSection].push(rawLine);
  }

  const sectionOrder: SectionId[] = [
    ...detectedOrder,
    ...DEFAULT_SECTION_ORDER.filter((s) => !detectedOrder.includes(s)),
  ];

  const contact = extractContact(buckets.header.map(cleanLine), rawText);
  const summary = buckets.summary.map(cleanLine).join(' ').trim();
  const experience = parseExperience(buckets.experience);
  const projects = parseProjects(buckets.projects);
  const skills = parseSkills(buckets.skills);
  const education = parseEducation(buckets.education);
  const certifications = buckets.certifications
    .map((l) => stripBulletPrefix(cleanLine(l)))
    .filter(Boolean);

  return {
    contact,
    summary,
    experience,
    projects,
    skills,
    education,
    certifications,
    sectionOrder,
    photoDataUrl,
    showPhoto: Boolean(photoDataUrl),
  };
}

export function resumeToPlainText(resume: ResumeData): string {
  const lines: string[] = [];
  const c = resume.contact;
  lines.push(c.fullName);
  if (c.headline) lines.push(c.headline);
  lines.push([c.email, c.phone, c.location, c.linkedin, c.github, c.website].filter(Boolean).join(' | '));
  lines.push('');

  for (const section of resume.sectionOrder) {
    if (section === 'summary' && resume.summary.trim()) {
      lines.push('PROFESSIONAL SUMMARY');
      lines.push(resume.summary.trim());
      lines.push('');
    }
    if (section === 'experience' && resume.experience.length > 0) {
      lines.push('WORK EXPERIENCE');
      for (const exp of resume.experience) {
        lines.push(`${exp.role} | ${exp.company} | ${exp.location} (${exp.startDate} - ${exp.endDate})`);
        for (const b of exp.bullets) {
          if (b.trim()) lines.push(`- ${b.trim()}`);
        }
      }
      lines.push('');
    }
    if (section === 'projects' && resume.projects.length > 0) {
      lines.push('PROJECTS');
      for (const p of resume.projects) {
        lines.push(`${p.name} | ${p.techStack} ${p.link}`);
        for (const b of p.bullets) {
          if (b.trim()) lines.push(`- ${b.trim()}`);
        }
      }
      lines.push('');
    }
    if (section === 'skills' && resume.skills.length > 0) {
      lines.push('TECHNICAL SKILLS');
      for (const g of resume.skills) {
        lines.push(`${g.category}: ${g.items.join(', ')}`);
      }
      lines.push('');
    }
    if (section === 'education' && resume.education.length > 0) {
      lines.push('EDUCATION');
      for (const e of resume.education) {
        lines.push(`${e.degree} | ${e.institution} | ${e.graduationDate} ${e.gpa ? `GPA: ${e.gpa}` : ''}`);
      }
      lines.push('');
    }
    if (section === 'certifications' && resume.certifications.length > 0) {
      lines.push('CERTIFICATIONS');
      for (const cert of resume.certifications) {
        lines.push(`- ${cert}`);
      }
      lines.push('');
    }
  }

  return lines.join('\n').trim();
}
