import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import JSZip from 'jszip';
import { structureRawResumeText, resumeToPlainText } from '../src/engines/resumeStructurer';
import {
  evaluateResumeAts,
  computeLocalTfIdfSimilarity,
  extractKeywordsMatch,
  isWeakBullet,
  hasQuantifiedMetric,
} from '../src/engines/atsScorer';
import { boostBulletLocally } from '../src/engines/bulletBooster';
import { extractImagesFromDocxBuffer } from '../src/engines/docxParser';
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
    expect(hasQuantifiedMetric('Fixed bugs on the website')).toBe(false);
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
