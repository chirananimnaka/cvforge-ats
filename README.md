# CVForge ATS — Local-First, Privacy-First ATS Resume Optimizer

[![Deploy to GitHub Pages](https://github.com/chirananimnaka/cvforge-ats/actions/workflows/deploy.yml/badge.svg)](https://github.com/chirananimnaka/cvforge-ats/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-indigo.svg)](LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

> **Live Demo:** [https://chirananimnaka.github.io/cvforge-ats/](https://chirananimnaka.github.io/cvforge-ats/)

**CVForge ATS** is an open-source, single-page **Local-First ATS Resume Optimizer** that runs **100% inside your browser** with **zero API keys**, **zero accounts**, and **zero backend servers**.

Upload your existing PDF or DOCX CV, automatically extract your content and profile photo, inspect how ATS bots read your resume in **ATS X-Ray View**, match it against any Job Description using **local in-browser AI**, rearrange sections with drag-and-drop, and export a clean, interview-winning, **100% text-selectable vector PDF**.

---

## Why CVForge ATS?

1. **Zero API Keys & 100% Free:** Fork, run `npm install && npm run dev`, and it works in 30 seconds — or use the live GitHub Pages URL directly.
2. **100% Privacy:** Your phone number, address, photo, and CV data never leave your device. Everything runs locally in your browser and saves drafts to local IndexedDB.
3. **Real Text-Selectable PDFs (Not Image Screenshots):** Powered by `@react-pdf/renderer` — unlike `html2canvas`-based builders that export unreadable image PDFs, CVForge produces genuine ATS-readable vector text PDFs.

---

## Key Features

- **PDF & DOCX Parsing + Automatic Profile Photo Extraction:** Extracts text and embedded profile photos directly from uploaded PDFs (`pdfjs-dist`) and DOCX files (`mammoth` + `jszip`), placing your photo into the clean Modern Executive template header (with 1-click toggle to hide it for strict photo-free ATS portals).
- **ATS X-Ray View (Side-by-Side):** See the raw plain-text stream an ATS parser extracts from your old CV (exposing broken Canva/multi-column reading order) next to your clean, linear restructured CV.
- **2-Layer Local AI & ATS Scoring Engine (No API Keys):**
  - **Layer 1 (Instant Browser Engine):**
    - Rule-based **ATS Format Audit** (layout risk, standard headings, contact completeness, strong action verbs, quantified metrics).
    - **LinkedIn Job Match Report** separating matched vs. missing **Hard Skills** and **Soft Skills** with 1-click skill insertion.
    - **Local Semantic Similarity AI** powered by `@huggingface/transformers` (`Xenova/all-MiniLM-L6-v2` in a Web Worker) with instant local TF-IDF cosine fallback.
    - **Before vs. After ATS Score** live comparison dashboard.
  - **Layer 2 (Optional Local LLM — Ollama):**
    - Connect to local [Ollama](https://ollama.com/) (`http://localhost:11434`) to rewrite weak bullets using the **STAR / XYZ** impact formula — plus a built-in zero-setup **Instant Impact Booster** for users without Ollama.
- **Drag-and-Drop Section Rearranger:** Reorder Summary, Experience, Projects, Skills, Education, and Certifications with `@dnd-kit`.
- **Two Recruiter-Ready PDF Templates:**
  1. **Executive Modern (With Extracted Photo Slot)** — Clean, single-column ATS-safe layout with crisp hierarchy.
  2. **Harvard / Jake's Classic (Ultra-Strict ATS, No Photo)** — Timeless single-column gold standard.
- **Try with Sample Messy CV:** One-click demo button so visitors can test the full workflow immediately without uploading a personal file.

---

## Run Locally in 30 Seconds

```bash
git clone https://github.com/chirananimnaka/cvforge-ats.git
cd cvforge-ats
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. No `.env` file or API keys required!

### Run Tests & Production Build

```bash
npm test        # Run Vitest unit & integration test suite
npm run build   # Type-check & build production bundle
npm run preview # Preview production build locally
```

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4 |
| PDF Parsing & Photo Extraction | `pdfjs-dist` |
| DOCX Parsing & Photo Extraction | `mammoth`, `jszip` |
| Local Semantic AI | `@huggingface/transformers` (`Xenova/all-MiniLM-L6-v2` Web Worker) |
| Drag & Drop | `@dnd-kit/core`, `@dnd-kit/sortable` |
| Vector PDF Export | `@react-pdf/renderer` |
| Local Persistence | Browser `IndexedDB` + `localStorage` |
| Optional Local LLM | Ollama Local API (`http://localhost:11434`) |
| Testing | `vitest`, `@testing-library/react` |

---

## Contributing

Contributions are warmly welcome! This repository uses the standard **Fork & Pull Request** workflow — anyone can fork, build new features or templates, and open a Pull Request for maintainer review and merge.

Please read [CONTRIBUTING.md](CONTRIBUTING.md) before submitting your PR.

## License

Released under the [MIT License](LICENSE).
