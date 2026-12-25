import type { ParsedDocument, ResumeData } from '../types/resume';

/**
 * Generates a crisp SVG portrait avatar data URL (converted to a clean inline PNG-compatible data URI)
 * so the "Try with Sample Messy CV" demo immediately demonstrates automatic photo placement.
 */
function createSamplePortraitDataUrl(): string {
  // Clean vector portrait rendered onto an offscreen canvas if available, otherwise SVG data URI
  if (typeof document !== 'undefined') {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 240;
      canvas.height = 240;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Soft slate-indigo studio backdrop
        const grad = ctx.createLinearGradient(0, 0, 240, 240);
        grad.addColorStop(0, '#e0e7ff');
        grad.addColorStop(1, '#c7d2fe');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 240, 240);

        // Suit shoulders
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.ellipse(120, 232, 86, 66, 0, Math.PI, 2 * Math.PI);
        ctx.fill();

        // White shirt collar
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(96, 175);
        ctx.lineTo(120, 210);
        ctx.lineTo(144, 175);
        ctx.closePath();
        ctx.fill();

        // Neck
        ctx.fillStyle = '#e2a988';
        ctx.fillRect(105, 148, 30, 32);

        // Head
        ctx.fillStyle = '#f1bfa0';
        ctx.beginPath();
        ctx.ellipse(120, 112, 42, 50, 0, 0, Math.PI * 2);
        ctx.fill();

        // Hair
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(120, 96, 44, Math.PI * 1.02, Math.PI * 1.98);
        ctx.fill();

        // Eyes
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(105, 110, 3.5, 0, Math.PI * 2);
        ctx.arc(135, 110, 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Subtle friendly smile
        ctx.strokeStyle = '#7c2d12';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(120, 124, 14, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();

        return canvas.toDataURL('image/png');
      }
    } catch {
      // Fallback below
    }
  }
  return 'data:image/svg+xml;base64,' + btoa('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="#e0e7ff"/><circle cx="100" cy="82" r="36" fill="#334155"/><ellipse cx="100" cy="185" rx="65" ry="52" fill="#1e293b"/></svg>');
}

export const SAMPLE_MESSY_RAW_TEXT = `ALEX PERERA          CONTACT
Frontend Developer   alex.perera@email.com
                     +94 77 123 4567
SKILLS               Colombo, Sri Lanka
React                linkedin.com/in/alexperera
JavaScript           github.com/alexperera
CSS, HTML
Git                  ABOUT ME
                     I am a hardworking developer looking for a challenging role where I can use my skills and grow with the company.

EXPERIENCE
Web Developer - PixelWave Studio (2022 - Present)
- Responsible for building website pages using React and CSS.
- Helped the team fix bugs and make pages load faster.
- Worked on connecting frontend with backend APIs.

Junior Developer - LankaTech Labs (2021 - 2022)
- Assisted senior engineers with UI components.
- Handled daily testing and code updates.

PROJECTS
Portfolio Site
- Built a personal website with HTML and React.

EDUCATION
B.Sc. in Computer Science - University of Colombo (2017 - 2021)`;

export const SAMPLE_JOB_DESCRIPTION = `Senior Frontend Engineer (React / TypeScript)

We are looking for a Senior Frontend Engineer to build fast, accessible, and scalable web applications.

Key Responsibilities:
- Architect and ship modern React and TypeScript applications with clean state management and responsive Tailwind CSS interfaces.
- Optimize Core Web Vitals, bundle size, and rendering performance across desktop and mobile.
- Collaborate with product designers and backend engineers to integrate REST APIs and GraphQL endpoints.
- Write automated unit and integration tests using Vitest, Jest, or Playwright in CI/CD pipelines.
- Mentor junior engineers through code reviews, Agile sprint planning, and strong technical communication.

Required Qualifications:
- 3+ years of experience with React, TypeScript, JavaScript (ES6+), HTML5, and CSS3.
- Strong experience with REST APIs, Git, CI/CD, and modern build tools (Vite or Webpack).
- Experience with performance optimization, web accessibility (WCAG), and automated testing.
- Strong problem-solving, collaboration, and leadership skills.`;

export function createSampleParsedDocument(): ParsedDocument {
  const samplePhoto = createSamplePortraitDataUrl();

  const resume: ResumeData = {
    contact: {
      fullName: 'Alex Perera',
      headline: 'Frontend Developer (React & JavaScript)',
      email: 'alex.perera@email.com',
      phone: '+94 77 123 4567',
      location: 'Colombo, Sri Lanka',
      linkedin: 'linkedin.com/in/alexperera',
      github: 'github.com/alexperera',
      website: '',
    },
    summary:
      'I am a hardworking developer looking for a challenging role where I can use my skills and grow with the company.',
    experience: [
      {
        id: 'sample-exp-1',
        role: 'Web Developer',
        company: 'PixelWave Studio',
        location: 'Colombo, Sri Lanka',
        startDate: 'Jan 2022',
        endDate: 'Present',
        bullets: [
          'Responsible for building website pages using React and CSS.',
          'Helped the team fix bugs and make pages load faster.',
          'Worked on connecting frontend with backend APIs.',
        ],
      },
      {
        id: 'sample-exp-2',
        role: 'Junior Developer',
        company: 'LankaTech Labs',
        location: 'Colombo, Sri Lanka',
        startDate: 'Mar 2021',
        endDate: 'Dec 2021',
        bullets: [
          'Assisted senior engineers with UI components.',
          'Handled daily testing and code updates.',
        ],
      },
    ],
    projects: [
      {
        id: 'sample-proj-1',
        name: 'Portfolio Site',
        techStack: 'React, HTML, CSS',
        link: 'github.com/alexperera/portfolio',
        bullets: ['Built a personal website with HTML and React.'],
      },
    ],
    skills: [
      {
        id: 'sample-skill-1',
        category: 'Frontend',
        items: ['React', 'JavaScript', 'HTML', 'CSS', 'Git'],
      },
    ],
    education: [
      {
        id: 'sample-edu-1',
        degree: 'B.Sc. in Computer Science',
        institution: 'University of Colombo',
        location: 'Colombo, Sri Lanka',
        graduationDate: '2017 - 2021',
        gpa: '3.6/4.0',
      },
    ],
    certifications: [],
    sectionOrder: ['summary', 'experience', 'projects', 'skills', 'education', 'certifications'],
    photoDataUrl: samplePhoto,
    showPhoto: true,
  };

  return {
    fileName: 'Alex_Perera_Canva_Messy_CV.pdf',
    fileType: 'sample',
    rawText: SAMPLE_MESSY_RAW_TEXT,
    pageCount: 1,
    hasMultiColumnRisk: true,
    hasTablesOrGraphicsRisk: true,
    extractedImages: [
      {
        id: 'sample-photo-1',
        dataUrl: samplePhoto,
        width: 240,
        height: 240,
        source: 'sample',
      },
    ],
    resume,
  };
}
