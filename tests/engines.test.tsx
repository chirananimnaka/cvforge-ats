import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import JSZip from 'jszip';
import {
  structureRawResumeText,
  resumeToPlainText,
  parseCertifications,
} from '../src/engines/resumeStructurer';
import {
  evaluateResumeAts,
  computeLocalTfIdfSimilarity,
  extractKeywordsMatch,
  isWeakBullet,
  hasQuantifiedMetric,
} from '../src/engines/atsScorer';
import { boostBulletLocally } from '../src/engines/bulletBooster';
import {
  normalizeLinkedInUrl,
  analyzeLinkedInDiff,
  mergeLinkedInIntoResume,
} from '../src/engines/linkedinMerger';
import { extractImagesFromDocxBuffer } from '../src/engines/docxParser';
import { reconstructColumnAwareText, type TextSpan } from '../src/engines/pdfParser';
import { createSampleParsedDocument, SAMPLE_JOB_DESCRIPTION } from '../src/data/sampleCv';
import App from '../src/App';

describe('Resume Structurer', () => {
  it('extracts contact details, experience, skills, and education from raw CV text', () => {
    const raw = `Jane Doe
Senior Software Engineer
jane.doe@example.com | +1 555 234 5678 | San Francisco, CA | linkedin.com/in/janedoe | github.com/janedoe

SUMMARY
Full-stack engineer building reliable TypeScript and React systems.

WORK EXPERIENCE
Senior Frontend Engineer | Acme Corp | Jan 2022 - Present
- Architected React dashboard serving 50,000+ monthly active users.
- Reduced bundle size by 40% using Vite and code splitting.

TECHNICAL SKILLS
Frontend: React, TypeScript, Tailwind CSS
Backend: Node.js, PostgreSQL, REST APIs

EDUCATION
B.Sc. in Computer Science | Stanford University | 2016 - 2020`;

    const parsed = structureRawResumeText(raw);
    expect(parsed.contact.fullName).toBe('Jane Doe');
    expect(parsed.contact.email).toBe('jane.doe@example.com');
    expect(parsed.contact.linkedin).toContain('linkedin.com/in/janedoe');
    expect(parsed.contact.github).toContain('github.com/janedoe');
    expect(parsed.experience.length).toBe(1);
    expect(parsed.experience[0].bullets.length).toBe(2);
    expect(parsed.skills.length).toBe(2);
    expect(parsed.education.length).toBe(1);

    const plain = resumeToPlainText(parsed);
    expect(plain).toContain('WORK EXPERIENCE');
    expect(plain).toContain('Jane Doe');
  });

  it('merges split ALL-CAPS names, ignores gmail.com as website, and parses LinkedIn/Canva dates & certifications cleanly', () => {
    const raw = `CHIRANA NIMNAKA
LIYANAGE
Undergraduate BSc. (Hons) in Information Systems
Contact
chirana.info@gmail.com
+94 761622377

EDUCATION
2026 - 2030
UNIVERSITY OF COLOMBO SCHOOL OF COMPUTING
Bsc. (Hons) in Information Systems

WORK EXPERIENCE
MARKETING EXECUTIVE
Sharper Labs HR and Legal Consultancy - United Kingdom
August 2025 - December 2025 (5 months)
- Led digital marketing campaigns across LinkedIn and social channels.

WEB DESIGNER
Sinhala SJ Digital Media Solutions - Singapore
January 2026 - February 2026 (2 months)
- Designed responsive landing pages for international clients.

TECHNICAL SKILLS
Negotiation Skills, Problem-Solving, Presentation Skills
CERTIFIED WITH HANDS-ON INTRODUCTION TO LINUX, Issued by IBM, Credential ID J93XKQTEA7UK`;

    const parsed = structureRawResumeText(raw);
    expect(parsed.contact.fullName).toBe('CHIRANA NIMNAKA LIYANAGE');
    expect(parsed.contact.website).toBe('');
    expect(parsed.contact.email).toBe('chirana.info@gmail.com');

    expect(parsed.education.length).toBe(1);
    expect(parsed.education[0].degree).toContain('Information Systems');
    expect(parsed.education[0].graduationDate).toBe('2026 - 2030');

    expect(parsed.experience.length).toBe(2);
    expect(parsed.experience[0].role).toBe('MARKETING EXECUTIVE');
    expect(parsed.experience[0].startDate).toBe('August 2025');
    expect(parsed.experience[0].endDate).toBe('December 2025');
    expect(parsed.experience.some((e) => e.role.includes('months'))).toBe(false);

    expect(parsed.certifications.some((c) => c.includes('IBM'))).toBe(true);
  });

  it('separates 2-column Canva PDF spans cleanly without interleaving sidebar and main body', () => {
    const spans: TextSpan[] = [
      // Left sidebar (x = 30..150)
      { x: 30, y: 700, width: 80, height: 11, str: 'CONTACT' },
      { x: 30, y: 680, width: 110, height: 10, str: 'test@gmail.com' },
      { x: 30, y: 660, width: 90, height: 10, str: '+94 77 000 0000' },
      { x: 30, y: 620, width: 70, height: 11, str: 'SKILLS' },
      { x: 30, y: 600, width: 80, height: 10, str: 'React, TypeScript' },
      { x: 30, y: 580, width: 80, height: 10, str: 'Node.js, Git' },
      { x: 30, y: 540, width: 80, height: 11, str: 'LANGUAGES' },
      { x: 30, y: 520, width: 60, height: 10, str: 'English' },
      // Right main column (x = 240..550)
      { x: 240, y: 720, width: 180, height: 22, str: 'CHIRANA NIMNAKA' },
      { x: 240, y: 695, width: 160, height: 12, str: 'Software Engineer' },
      { x: 240, y: 650, width: 130, height: 12, str: 'WORK EXPERIENCE' },
      { x: 240, y: 630, width: 140, height: 11, str: 'MARKETING EXECUTIVE' },
      { x: 240, y: 610, width: 200, height: 10, str: 'Sharper Labs - United Kingdom' },
      { x: 240, y: 590, width: 170, height: 10, str: 'August 2025 - December 2025' },
      { x: 240, y: 570, width: 220, height: 10, str: '- Delivered campaigns increasing leads by 35%.' },
      { x: 240, y: 530, width: 100, height: 12, str: 'EDUCATION' },
      { x: 240, y: 510, width: 220, height: 10, str: 'BSc (Hons) Information Systems' },
      { x: 240, y: 490, width: 220, height: 10, str: 'University of Colombo School of Computing' },
    ];

    const res = reconstructColumnAwareText(spans, 595);
    expect(res.isTwoColumn).toBe(true);
    // In clean text, main column comes before sidebar and does not interleave "English" into Work Experience
    const expIdx = res.columnCleanText.indexOf('WORK EXPERIENCE');
    const langIdx = res.columnCleanText.indexOf('LANGUAGES');
    expect(expIdx).toBeGreaterThan(-1);
    expect(langIdx).toBeGreaterThan(expIdx);
  });

  it('merges multi-line certifications (Issued by / Credential ID) into single entries and drops orphan Credential lines', () => {
    const merged = parseCertifications([
      'CERTIFIED WITH HANDS-ON INTRODUCTION TO LINUX',
      'Issued by IBM',
      'Credential ID J93XKQTEA7UK',
      'INTRODUCTION: PROJECT MANAGEMENT PROFESSIONAL',
      'Issued by PMP',
      'Credential',
    ]);

    expect(merged).toEqual([
      'CERTIFIED WITH HANDS-ON INTRODUCTION TO LINUX — Issued by IBM (Credential ID J93XKQTEA7UK)',
      'INTRODUCTION: PROJECT MANAGEMENT PROFESSIONAL — Issued by PMP',
    ]);
  });

  it('preserves Languages: skills line, compound CI/CD and UI/UX skills, and 2-line Company+Date roles', () => {
    const raw = `Alex Dev
alex@example.com

WORK EXPERIENCE
Senior Software Engineer
Acme Corp | Jan 2022 - Present
- Shipped CI/CD pipelines reducing deploy time by 45%.

TECHNICAL SKILLS
Languages: JavaScript, TypeScript, Python
Tools: CI/CD, UI/UX, Docker`;

    const parsed = structureRawResumeText(raw);
    expect(parsed.experience.length).toBe(1);
    expect(parsed.experience[0].role).toBe('Senior Software Engineer');
    expect(parsed.experience[0].company).toBe('Acme Corp');
    expect(parsed.experience[0].startDate).toBe('Jan 2022');

    const allSkills = parsed.skills.flatMap((g) => g.items);
    expect(allSkills).toContain('JavaScript');
    expect(allSkills).toContain('TypeScript');
    expect(allSkills).toContain('CI/CD');
    expect(allSkills).toContain('UI/UX');
  });
});

describe('DOCX Embedded Photo Extraction', () => {
  it('extracts valid embedded portrait images from word/media/ in a DOCX archive', async () => {
    const zip = new JSZip();
    // Create a >2KB fake PNG payload in word/media/image1.png
    const fakePng = new Uint8Array(2500);
    fakePng.set([0x89, 0x50, 0x4e, 0x47], 0);
    zip.file('word/media/image1.png', fakePng);
    // Tiny icon (<2KB) should be ignored
    zip.file('word/media/tiny_icon.png', new Uint8Array(100));

    const arrayBuffer = await zip.generateAsync({ type: 'arraybuffer' });
    const images = await extractImagesFromDocxBuffer(arrayBuffer);

    expect(images.length).toBe(1);
    expect(images[0].source).toBe('docx');
    expect(images[0].dataUrl.startsWith('data:image/png;base64,')).toBe(true);
  });
});

describe('ATS Scoring & Keyword Matching Engine', () => {
  it('identifies matched and missing hard/soft skills against a job description', () => {
    const cvText = 'Experienced React and JavaScript developer using Git and CSS.';
    const match = extractKeywordsMatch(cvText, SAMPLE_JOB_DESCRIPTION);

    expect(match.matchedHardSkills).toContain('React');
    expect(match.matchedHardSkills).toContain('JavaScript');
    expect(match.missingHardSkills).toContain('TypeScript');
    expect(match.missingHardSkills).toContain('Tailwind CSS');
  });

  it('shows higher ATS score after fixing layout risks, weak bullets, and missing keywords', () => {
    const sampleDoc = createSampleParsedDocument();
    const beforeReport = evaluateResumeAts(sampleDoc.resume, SAMPLE_JOB_DESCRIPTION, {
      hasMultiColumnRisk: true,
      hasTablesOrGraphicsRisk: true,
    });

    const improved = structuredClone(sampleDoc.resume);
    improved.skills[0].items.push('TypeScript', 'Tailwind CSS', 'REST APIs', 'Vite', 'Vitest', 'CI/CD');
    improved.experience[0].bullets = improved.experience[0].bullets.map((b) =>
      boostBulletLocally(b, ['TypeScript', 'REST APIs'])
    );

    const afterReport = evaluateResumeAts(improved, SAMPLE_JOB_DESCRIPTION, {
      hasMultiColumnRisk: false,
      hasTablesOrGraphicsRisk: false,
    });

    expect(afterReport.overallScore).toBeGreaterThan(beforeReport.overallScore);
    expect(afterReport.formatScore).toBeGreaterThan(beforeReport.formatScore);
  });

  it('detects weak bullets and quantified metrics accurately', () => {
    expect(isWeakBullet('Responsible for building pages')).toBe(true);
    expect(isWeakBullet('Architected React design system reducing load time by 35%')).toBe(false);
    expect(hasQuantifiedMetric('Improved conversion by 25% across 10k+ users')).toBe(true);
    expect(hasQuantifiedMetric('Fixed bugs on the website in 2024')).toBe(false);
  });

  it('computes non-zero local TF-IDF similarity for overlapping resume and JD text', () => {
    const score = computeLocalTfIdfSimilarity(
      'Senior React TypeScript frontend engineer with Tailwind CSS and REST APIs',
      SAMPLE_JOB_DESCRIPTION
    );
    expect(score).toBeGreaterThan(30);
    expect(score).toBeLessThanOrEqual(100);
  });
});

describe('Local STAR/XYZ Bullet Booster', () => {
  it('upgrades passive bullets into strong action verbs with metrics', () => {
    const boosted = boostBulletLocally('Responsible for building website pages using React.', ['TypeScript']);
    expect(boosted.startsWith('Architected and delivered')).toBe(true);
    expect(boosted).toMatch(/\d+%/);

    const boosted2 = boostBulletLocally('Duties included testing APIs!');
    expect(boosted2.startsWith('Delivered')).toBe(true);
    expect(boosted2).not.toContain('!,');
  });
});

describe('Single-Page App UI Integration', () => {
  it('renders homepage and loads Sample Messy CV with ATS X-Ray, Score, Editor, and Preview', () => {
    render(<App />);
    expect(screen.getAllByText(/CVForge ATS/i).length).toBeGreaterThan(0);

    const sampleBtn = screen.getAllByText(/Try Sample Messy CV/i)[0];
    fireEvent.click(sampleBtn);

    expect(screen.getByText(/Original CV Score/i)).toBeInTheDocument();
    expect(screen.getByText(/Optimized CV Score/i)).toBeInTheDocument();
    expect(screen.getByText(/Download ATS-Safe PDF/i)).toBeInTheDocument();
    expect(screen.getByText(/Profile Photo Auto-Placed in CV Header/i)).toBeInTheDocument();
  });
});

describe('Optional LinkedIn Enrichment & Conflict Merger', () => {
  it('normalizes LinkedIn URLs, detects missing certifications/skills/roles & headline conflicts, and merges cleanly', () => {
    expect(normalizeLinkedInUrl('https://www.linkedin.com/in/chirananimnaka/')).toBe(
      'linkedin.com/in/chirananimnaka'
    );
    expect(normalizeLinkedInUrl('not-a-linkedin-url')).toBeNull();

    const sample = createSampleParsedDocument().resume;
    const linkedinExport = `Alex Perera
Senior React & TypeScript Engineer
Colombo, Sri Lanka

Top Skills
TypeScript, Tailwind CSS, Docker, Active Listening

Work Experience
Frontend Architect | CloudNova | Jan 2024 - Present
- Architected micro-frontend platform serving 100k+ users.

Licenses & certifications
AWS Certified Developer – Associate
Issued by Amazon Web Services
Credential ID AWS-998877`;

    const diff = analyzeLinkedInDiff(
      sample,
      linkedinExport,
      'https://www.linkedin.com/in/alexperera-pro/'
    );

    expect(diff.normalizedUrl).toBe('linkedin.com/in/alexperera-pro');
    expect(diff.newExperience.length).toBe(1);
    expect(diff.newCertifications.length).toBe(1);
    expect(diff.newCertifications[0]).toContain('AWS Certified Developer');
    expect(diff.newSkills).toContain('TypeScript');
    expect(diff.newSkills).toContain('Active Listening');
    expect(diff.conflicts.some((c) => c.field === 'headline')).toBe(true);

    const merged = mergeLinkedInIntoResume(sample, diff, {
      useLinkedinHeadline: true,
      useLinkedinLocation: false,
      useLinkedinSummary: false,
      addExperience: true,
      addEducation: true,
      addCertifications: true,
      addSkills: true,
    });

    expect(merged.contact.headline).toBe('Senior React & TypeScript Engineer');
    expect(merged.contact.linkedin).toBe('linkedin.com/in/alexperera-pro');
    expect(merged.experience.length).toBe(sample.experience.length + 1);
    expect(merged.certifications.length).toBe(1);
    expect(merged.skills.flatMap((g) => g.items)).toContain('TypeScript');
  });
});
