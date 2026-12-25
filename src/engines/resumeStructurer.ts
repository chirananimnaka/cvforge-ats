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

type BucketKey = 'header' | SectionId | 'ignore';

// Anchored with $ so normal content lines like "Languages: JavaScript, TypeScript" NEVER hijack sections
const SECTION_PATTERNS: { key: BucketKey; regex: RegExp }[] = [
  {
    key: 'summary',
    regex: /^(professional\s+summary|summary|profile|about\s+me|career\s+objective|objective)$/i,
  },
  {
    key: 'experience',
    regex: /^(work\s+experience|professional\s+experience|experience|employment\s+history|career\s+history)$/i,
  },
  {
    key: 'projects',
    regex: /^(projects|key\s+projects|personal\s+projects|selected\s+projects|academic\s+projects|achievements|awards)$/i,
  },
  {
    key: 'skills',
    regex: /^(technical\s+skills|core\s+competencies|skills|technologies|skills\s*&\s*tools|expertise|key\s+skills)$/i,
  },
  {
    key: 'education',
    regex: /^(education|academic\s+background|qualifications)$/i,
  },
  {
    key: 'certifications',
    regex: /^(certifications|licenses\s*&\s*certifications|certificates|awards\s*&\s*certifications|courses)$/i,
  },
  {
    key: 'header',
    regex: /^(contact|contact\s+info|contact\s+details|personal\s+details)$/i,
  },
  {
    key: 'ignore',
    regex: /^(languages?|references?|referees?|hobbies|interests)$/i,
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

const IGNORED_WEBSITE_DOMAINS = new Set([
  'gmail.com',
  'yahoo.com',
  'outlook.com',
  'hotmail.com',
  'icloud.com',
  'live.com',
  'protonmail.com',
  'proton.me',
  'mail.com',
  'asp.net',
  'vb.net',
  'socket.io',
  'next.js',
  'node.js',
  'react.dev',
  'vue.js',
  'three.js',
]);

const DATE_RANGE_REGEX =
  /\b((?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+\d{4}|\d{1,2}\/\d{4}|\d{4})(?:\s*[-–—]\s*|\s+to\s+)((?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+\d{4}|\d{1,2}\/\d{4}|\d{4}|Present|Current)\b/i;

function cleanLine(line: string): string {
  return line.replace(/\s+/g, ' ').trim();
}

function stripBulletPrefix(line: string): string {
  return line.replace(/^[\s•●▪◦‣–—\-*]+/, '').trim();
}

function isBulletLine(line: string): boolean {
  return /^[\s]*([•●▪◦‣\-*]|\d+\.)\s+/.test(line);
}

function isPureDurationOrDateLine(line: string): boolean {
  const withoutDate = line
    .replace(DATE_RANGE_REGEX, '')
    .replace(/\(\s*\d+\s+(?:months?|years?|yrs?|mos?)\s*\)/gi, '')
    .replace(/[|•–—\-,\s()]+/g, '')
    .trim();
  return withoutDate.length === 0;
}

function extractContact(headerLines: string[], fullText: string): ContactInfo {
  const headerText = headerLines.join('\n');
  const emailMatch = fullText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneSource = headerText.match(/(\+?\d{1,3}[\s.-]?)?(\(?\d{2,4}\)?[\s.-]?)\d{3,4}[\s.-]?\d{3,4}/)
    || fullText.match(/(\+?\d{1,3}[\s.-]?)?(\(?\d{2,4}\)?[\s.-]?)\d{3,4}[\s.-]?\d{3,4}/);
  const linkedinMatch = fullText.match(/(https?:\/\/)?(www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  const githubMatch = fullText.match(/(https?:\/\/)?(www\.)?github\.com\/[a-zA-Z0-9_-]+/i);

  // Prioritize header text and strip email addresses before scanning for portfolio URLs
  const textWithoutEmails = (headerText || fullText).replace(
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
    ' '
  );
  const websiteCandidates = textWithoutEmails.match(
    /(https?:\/\/)?(www\.)?(?!linkedin\.com|github\.com)[a-zA-Z0-9-]+\.(dev|io|me|com|org|app|net|co)(\/[^\s|,]*)?/gi
  );
  let website = '';
  if (websiteCandidates) {
    for (const cand of websiteCandidates) {
      const normalized = cand.replace(/^https?:\/\//i, '').replace(/^www\./i, '').toLowerCase();
      const domainOnly = normalized.split('/')[0];
      if (
        !IGNORED_WEBSITE_DOMAINS.has(domainOnly) &&
        !domainOnly.includes('linkedin') &&
        !domainOnly.includes('github')
      ) {
        website = cand.replace(/^https?:\/\//i, '');
        break;
      }
    }
  }

  // Handle single-line combined header like "Alex Perera | alex@email.com | linkedin.com/in/alex"
  const expandedHeaderLines: string[] = [];
  for (const h of headerLines) {
    if (h.includes('|') && (h.includes('@') || /linkedin\.com|github\.com/i.test(h))) {
      expandedHeaderLines.push(...h.split('|').map((p) => p.trim()).filter(Boolean));
    } else {
      expandedHeaderLines.push(h);
    }
  }

  const nonContactLines = expandedHeaderLines.filter(
    (l) =>
      l.length >= 2 &&
      l.length <= 75 &&
      !l.includes('@') &&
      !/^(contact|phone|email|address|location|portfolio|linkedin|github)\b/i.test(l) &&
      !/linkedin\.com|github\.com|http/i.test(l) &&
      !/^\+?\d[\d\s\-()]{6,}$/.test(l)
  );

  let fullName = nonContactLines[0] || 'Your Full Name';
  let headline = '';

  // Fix split multi-line ALL-CAPS names like line 1: "CHIRANA NIMNAKA", line 2: "LIYANAGE"
  if (
    nonContactLines.length >= 2 &&
    /^[A-Z\s.]{2,35}$/.test(fullName) &&
    /^[A-Z]{2,25}$/.test(nonContactLines[1].trim()) &&
    !/^(DEVELOPER|ENGINEER|DESIGNER|MANAGER|ANALYST|EXECUTIVE|INTERN|STUDENT|UNDERGRADUATE)$/i.test(
      nonContactLines[1].trim()
    )
  ) {
    fullName = `${fullName} ${nonContactLines[1].trim()}`;
    headline = nonContactLines[2] && nonContactLines[2].length <= 85 ? nonContactLines[2] : '';
  } else {
    headline = nonContactLines[1] && nonContactLines[1].length <= 85 ? nonContactLines[1] : '';
  }

  fullName = fullName.replace(/\s+/g, ' ').trim();

  let location = '';
  for (const line of expandedHeaderLines) {
    const locMatch = line.match(
      /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*,\s*(?:[A-Z]{2}|[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*))\b/
    );
    if (locMatch && !line.includes('@')) {
      location = locMatch[1];
      break;
    }
  }

  return {
    fullName,
    headline,
    email: emailMatch ? emailMatch[0] : '',
    phone: phoneSource ? phoneSource[0].trim() : '',
    location,
    linkedin: linkedinMatch ? linkedinMatch[0].replace(/^https?:\/\//i, '') : '',
    github: githubMatch ? githubMatch[0].replace(/^https?:\/\//i, '') : '',
    website,
  };
}

function isLikelyRoleHeading(line: string): boolean {
  if (line.length > 75 || line.length < 3) return false;
  if (isBulletLine(line)) return false;
  return (
    /\b(engineer|developer|designer|executive|manager|analyst|intern|consultant|specialist|architect|lead|coordinator|officer|administrator|assistant|director|scientist|researcher)\b/i.test(
      line
    ) ||
    (/^[A-Z][A-Z\s/&\-]{3,42}$/.test(line) && !/^(IBM|PMP|AWS|UCSC)$/.test(line))
  );
}

function parseExperience(lines: string[]): ExperienceItem[] {
  const items: ExperienceItem[] = [];
  let current: ExperienceItem | null = null;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const line = cleanLine(rawLine);
    if (!line) continue;

    const dateMatch = line.match(DATE_RANGE_REGEX);
    const bullet = isBulletLine(rawLine);

    // Case 1: Pure date/duration line like "August 2025 - December 2025 (5 months)"
    if (dateMatch && isPureDurationOrDateLine(line)) {
      if (current && !current.startDate) {
        current.startDate = dateMatch[1];
        current.endDate = dateMatch[2];
        continue;
      }
      if (i + 1 < lines.length) {
        if (current) items.push(current);
        current = {
          id: uid('exp', items.length),
          role: cleanLine(lines[i + 1]),
          company: '',
          location: '',
          startDate: dateMatch[1],
          endDate: dateMatch[2],
          bullets: [],
        };
        i++;
        continue;
      }
      continue;
    }

    // Case 1.5: Line 2 is "Company | Jan 2022 - Present" right after a standalone Role on Line 1
    if (
      !bullet &&
      dateMatch &&
      current &&
      !current.company &&
      !current.startDate &&
      current.bullets.length === 0 &&
      !isLikelyRoleHeading(line.replace(dateMatch[0], '').trim())
    ) {
      const withoutDate = line
        .replace(dateMatch[0], '')
        .replace(/\(\s*\d+\s+(?:months?|years?|yrs?|mos?)\s*\)/gi, '')
        .replace(/[|•–—\-]+$/g, '')
        .trim();
      const parts = withoutDate.split(/\s*[|–—]\s*|\s+-\s+/).map((p) => p.trim()).filter(Boolean);
      current.company = parts[0] || withoutDate;
      if (parts[1]) current.location = parts.slice(1).join(', ');
      current.startDate = dateMatch[1];
      current.endDate = dateMatch[2];
      continue;
    }

    // Case 2: Role + Company + Date on one line, OR a clear standalone Role Heading
    if (
      !bullet &&
      ((dateMatch && !isPureDurationOrDateLine(line)) ||
        (line.includes('|') && line.length < 110) ||
        (line.includes(' at ') && line.length < 95) ||
        (isLikelyRoleHeading(line) && (!current || current.bullets.length > 0 || Boolean(current.company))))
    ) {
      if (current) items.push(current);

      const startDate = dateMatch ? dateMatch[1] : '';
      const endDate = dateMatch ? dateMatch[2] : '';
      const withoutDate = dateMatch
        ? line
            .replace(dateMatch[0], '')
            .replace(/\(\s*\d+\s+(?:months?|years?|yrs?|mos?)\s*\)/gi, '')
            .replace(/[|•–—\-]+$/g, '')
            .trim()
        : line;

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
        company,
        location,
        startDate,
        endDate,
        bullets: [],
      };
      continue;
    }

    // Case 3: Inside an existing experience item
    if (current) {
      const text = stripBulletPrefix(line);
      if (!text) continue;

      if (!current.company && !bullet && text.length < 85 && current.bullets.length === 0) {
        const parts = text.split(/\s+[-–—|]\s+/).map((p) => p.trim()).filter(Boolean);
        current.company = parts[0] || text;
        if (parts[1]) current.location = parts.slice(1).join(', ');
        continue;
      }

      // Merge wrapped lowercase continuation into previous bullet instead of creating a fragment
      if (!bullet && current.bullets.length > 0 && /^[a-z]/.test(text)) {
        current.bullets[current.bullets.length - 1] = `${current.bullets[current.bullets.length - 1]} ${text}`;
      } else {
        current.bullets.push(text);
      }
    } else {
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
  return items.filter((item) => item.role.length > 2 && !/^\d{4}$/.test(item.role));
}

function parseProjects(lines: string[]): ProjectItem[] {
  const items: ProjectItem[] = [];
  let current: ProjectItem | null = null;

  for (const rawLine of lines) {
    const line = cleanLine(rawLine);
    if (!line) continue;

    const bullet = isBulletLine(rawLine);
    const isContinuation = !bullet && current && current.bullets.length > 0 && /^[a-z]/.test(line);

    if (isContinuation && current) {
      current.bullets[current.bullets.length - 1] = `${current.bullets[current.bullets.length - 1]} ${line}`;
      continue;
    }

    if (!bullet && (line.includes('|') || (line.length < 72 && !/[.!?]$/.test(line) && (!current || current.bullets.length > 0)))) {
      if (current) items.push(current);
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

/**
 * Splits skills without breaking compound technical terms like "CI/CD", "UI/UX", "C/C++", "TCP/IP".
 */
function splitSkillItems(raw: string): string[] {
  return raw
    .split(/[,|•;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s.length <= 45);
}

function parseSkills(lines: string[], extraCertifications: string[]): SkillGroup[] {
  const groups: SkillGroup[] = [];
  const uncategorized: string[] = [];
  let capturingCert = false;

  for (const rawLine of lines) {
    const line = stripBulletPrefix(cleanLine(rawLine));
    if (!line) continue;

    // Route accidentally mixed certification lines (including standalone "Credential", "Issued by ...", "ID ...")
    if (
      /issued\s+by\b|offered\s+by\b|credential\b|certified\s+with\b|^id\s+[A-Z0-9]{5,}$/i.test(line) ||
      /^introduction:\s+/i.test(line)
    ) {
      extraCertifications.push(line);
      capturingCert = true;
      continue;
    }

    if (capturingCert && /^[A-Z0-9\-]{6,}$/.test(line)) {
      extraCertifications.push(`Credential ID ${line}`);
      continue;
    }
    capturingCert = false;

    const colonIdx = line.indexOf(':');
    if (colonIdx > 1 && colonIdx < 32) {
      const category = line.slice(0, colonIdx).trim();
      const rest = line.slice(colonIdx + 1).trim();
      if (!rest) continue; // Ignore bare subheading with no items
      const items = splitSkillItems(rest);
      if (items.length > 0) {
        groups.push({ id: uid('skill', groups.length), category, items });
        continue;
      }
    }

    uncategorized.push(...splitSkillItems(line));
  }

  if (uncategorized.length > 0) {
    groups.push({
      id: uid('skill', groups.length),
      category: groups.length === 0 ? 'Core Skills' : 'Additional Skills',
      items: Array.from(new Set(uncategorized)),
    });
  }

  return groups;
}

/**
 * Merges multi-line certifications (e.g., Title + "Issued by IBM" + "Credential ID J93XKQTEA7UK")
 * into single clean certification entries and discards orphan "Credential" noise lines.
 */
export function parseCertifications(rawLines: string[]): string[] {
  const cleanedLines = rawLines
    .map((l) => stripBulletPrefix(cleanLine(l)))
    .filter(Boolean);

  const merged: string[] = [];

  for (let i = 0; i < cleanedLines.length; i++) {
    const line = cleanedLines[i];

    // Orphan "Credential" with no ID: peek next line to see if it's an ID, otherwise discard
    if (/^credential\.?$/i.test(line)) {
      const next = cleanedLines[i + 1];
      if (next && /^(id\s+)?[A-Z0-9\-]{5,}$/i.test(next)) {
        const idText = /^id\b/i.test(next) ? `Credential ${next}` : `Credential ID ${next}`;
        if (merged.length > 0) {
          merged[merged.length - 1] = `${merged[merged.length - 1]} (${idText})`;
        }
        i++;
      }
      continue;
    }

    // Metadata continuation: "Issued by ...", "Offered by ...", "Credential ID ...", "License ...", or standalone year/date
    if (
      /^(issued\s+by|offered\s+by|provided\s+by|awarded\s+by)\b/i.test(line) ||
      /^(credential\s+id|license\s+(?:number|id)|certificate\s+id|id\s+[A-Z0-9]{5,})/i.test(line) ||
      /^(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+)?(19|20)\d{2}$/i.test(line)
    ) {
      if (merged.length > 0) {
        if (/^(credential\s+id|license|certificate\s+id|id\s+)/i.test(line)) {
          merged[merged.length - 1] = `${merged[merged.length - 1]} (${line})`;
        } else {
          merged[merged.length - 1] = `${merged[merged.length - 1]} — ${line}`;
        }
      } else {
        merged.push(line);
      }
      continue;
    }

    // New certification title
    merged.push(line);
  }

  // Case-insensitive deduplication
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const cert of merged) {
    const key = cert.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(cert);
    }
  }
  return unique;
}

function parseEducation(lines: string[]): EducationItem[] {
  const items: EducationItem[] = [];
  let current: EducationItem | null = null;
  const yearRegex = /\b(19|20)\d{2}(\s*[-–—]\s*((19|20)\d{2}|Present|Expected))?\b/i;
  const gpaRegex = /\bGPA[:\s]*([0-4]\.\d{1,2}(?:\/[0-4]\.\d{1,2})?)/i;

  const cleanEduText = (t: string) =>
    t
      .replace(yearRegex, '')
      .replace(gpaRegex, '')
      .replace(/\(\s*\)/g, '')
      .replace(/[-–—|,\s]+$/g, '')
      .trim();

  for (const rawLine of lines) {
    const line = stripBulletPrefix(cleanLine(rawLine));
    if (!line || /^(contact|skills|languages?)$/i.test(line)) continue;

    const yearMatch = line.match(yearRegex);
    const gpaMatch = line.match(gpaRegex);
    const strippedOfDate = cleanEduText(line);

    if (yearMatch && strippedOfDate.length === 0) {
      if (current && !current.graduationDate) {
        current.graduationDate = yearMatch[0];
      } else {
        if (current && (current.degree || current.institution)) items.push(current);
        current = {
          id: uid('edu', items.length),
          degree: '',
          institution: '',
          location: '',
          graduationDate: yearMatch[0],
          gpa: '',
        };
      }
      continue;
    }

    const isInstitutionLine = /university|institute|college|school\s+of|academy/i.test(line);
    const isDegreeLine =
      /bachelor|master|b\.?sc|m\.?sc|b\.?tech|ph\.?d|dip(?:loma)?|degree|associate|undergraduate|hons/i.test(
        line
      );

    if (isInstitutionLine && !isDegreeLine) {
      if (current && !current.institution) {
        current.institution = cleanEduText(line);
        if (yearMatch && !current.graduationDate) current.graduationDate = yearMatch[0];
      } else {
        if (current && (current.degree || current.institution)) items.push(current);
        current = {
          id: uid('edu', items.length),
          degree: '',
          institution: cleanEduText(line),
          location: '',
          graduationDate: yearMatch ? yearMatch[0] : '',
          gpa: gpaMatch ? gpaMatch[1] : '',
        };
      }
      continue;
    }

    if (isDegreeLine) {
      const parts = line.split(/\s*[|–—]\s*|\s+-\s+/).map((p) => p.trim()).filter(Boolean);
      const degPart = cleanEduText(parts[0] || line);
      const instPart = parts[1] ? cleanEduText(parts[1]) : '';

      if (current && !current.degree) {
        current.degree = degPart;
        if (instPart && !current.institution) current.institution = instPart;
        if (yearMatch && !current.graduationDate) current.graduationDate = yearMatch[0];
        if (gpaMatch && !current.gpa) current.gpa = gpaMatch[1];
      } else {
        if (current && (current.degree || current.institution)) items.push(current);
        current = {
          id: uid('edu', items.length),
          degree: degPart,
          institution: instPart,
          location: '',
          graduationDate: yearMatch ? yearMatch[0] : '',
          gpa: gpaMatch ? gpaMatch[1] : '',
        };
      }
      continue;
    }

    if (current) {
      if (yearMatch && !current.graduationDate) current.graduationDate = yearMatch[0];
      if (gpaMatch && !current.gpa) current.gpa = gpaMatch[1];
      if (!current.degree && !isInstitutionLine) {
        current.degree = strippedOfDate || line;
      } else if (!current.institution) {
        current.institution = strippedOfDate || line;
      }
    } else {
      current = {
        id: uid('edu', items.length),
        degree: strippedOfDate || line,
        institution: '',
        location: '',
        graduationDate: yearMatch ? yearMatch[0] : '',
        gpa: gpaMatch ? gpaMatch[1] : '',
      };
    }
  }

  if (current && (current.degree || current.institution)) items.push(current);
  return items
    .map((edu) => ({
      ...edu,
      degree: edu.degree || edu.institution,
      institution: edu.degree ? edu.institution : '',
    }))
    .filter((edu) => edu.degree.length > 2);
}

export function structureRawResumeText(rawText: string, photoDataUrl: string | null = null): ResumeData {
  const rawLines = rawText.split(/\r?\n/);
  const buckets: Record<BucketKey, string[]> = {
    header: [],
    summary: [],
    experience: [],
    projects: [],
    skills: [],
    education: [],
    certifications: [],
    ignore: [],
  };

  let activeSection: BucketKey = 'header';
  const detectedOrder: SectionId[] = [];

  for (const rawLine of rawLines) {
    const cleaned = cleanLine(rawLine);
    if (!cleaned) continue;

    let matchedSection: BucketKey | null = null;
    // Skip bullet lines and lines with colon-separated content like "Languages: JS, TS"
    if (cleaned.length <= 42 && !isBulletLine(rawLine)) {
      const normalized = cleaned.replace(/[:\-–—_]+$/g, '').trim();
      for (const pattern of SECTION_PATTERNS) {
        if (pattern.regex.test(normalized)) {
          // If inside skills and line is "Languages:" keep it in skills if followed by items (already excluded by $ anchor)
          matchedSection = pattern.key;
          break;
        }
      }
    }

    if (matchedSection) {
      activeSection = matchedSection;
      if (
        matchedSection !== 'header' &&
        matchedSection !== 'ignore' &&
        !detectedOrder.includes(matchedSection)
      ) {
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

  const extraCertifications: string[] = [];
  const contact = extractContact(buckets.header.map(cleanLine), rawText);
  const summary = buckets.summary.map(cleanLine).join(' ').trim();
  const experience = parseExperience(buckets.experience);
  const projects = parseProjects(buckets.projects);
  const skills = parseSkills(buckets.skills, extraCertifications);
  const education = parseEducation(buckets.education);
  const certifications = parseCertifications([...buckets.certifications, ...extraCertifications]);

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
