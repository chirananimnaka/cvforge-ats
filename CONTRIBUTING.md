# Contributing to CVForge ATS

Thank you for your interest in contributing to **CVForge ATS**! We welcome new ATS templates, parser improvements, skill lexicons, UI enhancements, and bug fixes.

## Core Principles

Every contribution must preserve our core promises:
1. **100% Privacy-First & Local-First:** Never send user CV data, photos, or job descriptions to external third-party servers.
2. **Zero API Keys Required:** The app must work out of the box after `npm install && npm run dev`.
3. **Real Text-Selectable PDFs:** Never replace `@react-pdf/renderer` with screenshot/canvas-based PDF exporters (`html2canvas`).

## Fork & Pull Request Workflow

Direct pushes to `main` are restricted to repository maintainers. To contribute:

1. **Fork** the repository on GitHub.
2. **Clone** your fork locally:
   ```bash
   git clone https://github.com/<your-username>/cvforge-ats.git
   cd cvforge-ats
   npm install
   ```
3. **Create a feature branch** from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
4. **Make your changes** and add or update tests in `tests/`.
5. **Verify everything passes** locally:
   ```bash
   npm test
   npm run build
   ```
6. **Commit and push** to your fork:
   ```bash
   git add .
   git commit -m "feat: add concise description of your change"
   git push origin feat/your-feature-name
   ```
7. **Open a Pull Request** against `chirananimnaka/cvforge-ats:main` and fill out the PR template. Maintainers will review and merge approved PRs.
