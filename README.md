<div align="center">

# CVForge ATS

### Local-First, Privacy-First ATS Resume Optimizer — 100% Free & Browser-Only

**Zero API keys · Zero sign-ups · Zero data uploads · Real text-selectable vector PDFs**

[![Live Demo](https://img.shields.io/badge/🚀_Live_Demo-Try_Now-4f46e5?style=for-the-badge)](https://chirananimnaka.github.io/cvforge-ats/)
[![GitHub Stars](https://img.shields.io/github/stars/chirananimnaka/cvforge-ats?style=for-the-badge&logo=github&color=f59e0b)](https://github.com/chirananimnaka/cvforge-ats/stargazers)
[![Deploy to GitHub Pages](https://img.shields.io/github/actions/workflow/status/chirananimnaka/cvforge-ats/deploy.yml?style=for-the-badge&label=CI%20%26%20Deploy)](https://github.com/chirananimnaka/cvforge-ats/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981?style=for-the-badge)](LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-Welcome-0284c7?style=for-the-badge)](CONTRIBUTING.md)

<br />

<a href="https://chirananimnaka.github.io/cvforge-ats/">
  <img src="docs/screenshots/hero-dark.png" alt="CVForge ATS — Local-First Privacy-First ATS Resume Optimizer" width="100%" />
</a>

</div>

---

## Why CVForge ATS?

Most job seekers don't realize two painful truths:
1. **Canva & 2-column resumes get silently scrambled by ATS bots** before a human recruiter ever sees them.
2. **Paid SaaS "ATS checkers" force you to upload your phone number, address, photo, and full career history** to unknown third-party servers — and charge subscriptions for basic feedback.

**CVForge ATS fixes both.** Everything runs **100% locally inside your browser** — fork it, run `npm run dev`, or open the live link directly on Desktop or Mobile.

| Feature | CVForge ATS (Open Source) | Typical Paid SaaS ATS Checkers |
| :--- | :---: | :---: |
| **100% Browser-Only Privacy (Zero Uploads)** | ✅ Yes | ❌ Uploads CV to cloud |
| **Zero API Keys & Zero Sign-Up** | ✅ Instant use | ❌ Account + paywall |
| **2-Column Canva PDF Auto-Repair + ATS X-Ray** | ✅ Built-in | ⚠️ Usually broken |
| **Automatic Profile Photo Extraction (PDF/DOCX)** | ✅ Auto-placed + toggle | ❌ Manual re-upload |
| **Local In-Browser Semantic AI (`Transformers.js`)** | ✅ `MiniLM-L6-v2` Worker | 💰 Cloud LLM fees |
| **Real Text-Selectable Vector PDF Export** | ✅ `@react-pdf/renderer` | ⚠️ Often `html2canvas` image |
| **Desktop & Mobile + Dark/Light Mode** | ✅ Fully responsive | ⚠️ Varies |

---

## Visual Tour

### 1. Local AI Job Match, Radial ATS Gauges & Missing Skills Report
Paste any LinkedIn job description to compare your **Original CV Score** vs. **Optimized CV Score** in real time, powered by `Xenova/all-MiniLM-L6-v2` running inside a browser Web Worker.

<p align="center">
  <img src="docs/screenshots/ats-score-ai.png" alt="CVForge ATS Local AI Score Gauges and Missing Skills" width="100%" />
</p>

### 2. 3 Recruiter-Grade Vector PDF Templates — Desktop & Mobile Ready
Switch instantly between **Executive Slate** (dark navy banner + extracted photo), **Modern Indigo**, and **Harvard Classic** — all exported as genuine, 100% text-selectable vector PDFs.

<table>
  <tr>
    <td width="72%" valign="top">
      <img src="docs/screenshots/executive-preview.png" alt="Executive Slate Template and Drag-and-Drop Editor" width="100%" />
    </td>
    <td width="28%" valign="top" align="center">
      <img src="docs/screenshots/mobile-view.png" alt="CVForge ATS Mobile Responsive View" width="100%" />
    </td>
  </tr>
</table>

---

## Key Capabilities

- **PDF & DOCX Parsing + Automatic Profile Photo Extraction:** Extracts text and embedded headshots locally using `pdfjs-dist`, `mammoth`, and `jszip` — automatically placing your photo into the header slot (with a 1-click **Photo On/Off** toggle for photo-free ATS portals).
- **2-Column Canva Layout Repair & ATS X-Ray View:** Detects multi-column layouts, shows the raw bot reading order side-by-side against your clean linear structure, and merges multi-line certifications (`Issued by...`, `Credential ID...`) cleanly.
- **2-Layer Zero-API-Key AI Engine:**
  - **Layer 1 (Instant Browser Engine):** Rule-based ATS Format Audit + Hard vs. Soft Skills gap analysis + `Transformers.js` (`Xenova/all-MiniLM-L6-v2`) semantic similarity in a Web Worker + instant TF-IDF fallback.
  - **Layer 2 (Optional Local LLM — Ollama):** Connect to local [Ollama](https://ollama.com/) (`http://localhost:11434`) for local LLM bullet rewriting — or use our built-in zero-setup **STAR/XYZ Impact Booster** completely offline.
- **Drag-and-Drop Section Editor:** Reorder Summary, Experience, Projects, Skills, Education, and Certifications with `@dnd-kit`.
- **Local Persistence & Portability:** Auto-saves snapshots in browser **IndexedDB** + supports **Export / Import JSON** backups.
- **One-Click Demo:** Click **"Try Sample Messy CV"** on the live site to experience the full workflow in 5 seconds.

---

## Local-First Architecture

```mermaid
flowchart LR
    A["Old CV (PDF / DOCX)"] --> B["Local Parser\n(pdfjs-dist + mammoth + jszip)"]
    B --> C["Auto Photo Extractor\n& 2-Column Repair"]
    B --> D["ATS X-Ray View\n(Before vs After)"]
    C --> E["Local AI & ATS Engine\n(Transformers.js Web Worker + Audit)"]
    F["Job Description"] --> E
    E --> G["Drag-and-Drop Editor\n+ STAR/XYZ Booster (+ Optional Ollama)"]
    G --> H["Vector PDF Renderer\n(@react-pdf/renderer — 3 Templates)"]
    G -.-> I["Browser IndexedDB\n(100% Local Drafts)"]
```

---

## Quick Start (30 Seconds — Zero `.env` Needed)

```bash
git clone https://github.com/chirananimnaka/cvforge-ats.git
cd cvforge-ats
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. No API keys, no backend, no database setup!

### Scripts

```bash
npm test        # Run Vitest unit & integration test suite
npm run build   # TypeScript type-check & production Vite build
npm run preview # Preview production build locally
```

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **UI & Styling** | React 19, TypeScript, Vite, Tailwind CSS v4 (Light & Dark Mode) |
| **PDF & Photo Parsing** | `pdfjs-dist` (column-aware text + operator image extraction) |
| **DOCX & Photo Parsing** | `mammoth`, `jszip` (`word/media/*` extraction) |
| **In-Browser Semantic AI** | `@huggingface/transformers` (`Xenova/all-MiniLM-L6-v2` Web Worker) |
| **Drag & Drop** | `@dnd-kit/core`, `@dnd-kit/sortable` |
| **Vector PDF Export** | `@react-pdf/renderer` (100% real selectable text) |
| **Local Storage** | Browser `IndexedDB` + JSON Export/Import |
| **Optional Local LLM** | Ollama Local API (`http://localhost:11434`) |
| **Testing & CI/CD** | Vitest, Testing Library, GitHub Actions → GitHub Pages |

---

## Contributing & Community

Contributions are warmly welcome! Whether you want to add a **4th ATS resume template**, expand the **domain skill lexicons** (Data Science, Finance, Healthcare, Marketing), improve **DOCX export**, or refine parsers:

1. **Fork** the repository
2. Create your feature branch (`git checkout -b feat/awesome-template`)
3. Run `npm test` and `npm run build`
4. Open a **Pull Request** — see [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines!

<div align="center">

### If CVForge ATS helped you land interviews or inspired you, please give it a ⭐!

[![Star on GitHub](https://img.shields.io/badge/⭐_Star_CVForge_ATS_on_GitHub-181717?style=for-the-badge&logo=github)](https://github.com/chirananimnaka/cvforge-ats)

Released under the [MIT License](LICENSE) · Built with ❤️ by [Chirana Nimnaka](https://github.com/chirananimnaka)

</div>
