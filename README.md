# English Proficiency Mock Test Pro (IELTS® Format)

A **100% free, privacy-first, offline-capable** English proficiency mock test platform with **1,000 complete practice sets** (**500 Academic** + **500 General Training**) covering all four modules: **Listening, Reading, Writing, and Speaking**.

Designed for zero-cost static deployment on **GitHub Pages** with **zero backend database**, **zero external API keys**, and **on-device 9-band rubric scoring**.

---

## Key Features

- **1,000 Complete Practice Tests (80,000+ Questions)**
  - **500 Academic Sets** (`AC #001` – `AC #500`): 4 Listening sections (40 Qs), 3 Academic Reading passages (40 Qs), Academic Writing Task 1 (interactive data charts) & Task 2 essays, and 3-part Speaking interviews.
  - **500 General Training Sets** (`GT #001` – `GT #500`): 4 Listening sections (40 Qs), 3 General Training Reading sections (40 Qs), Formal/Semi-Formal/Informal Letters & Task 2 essays, and 3-part Speaking interviews.
  - Paginated Exam Catalog (40 cards/page, range tabs `001–100` to `401–500`, instant jump `1–1000`, and Random Test Generator).
- **Realistic Listening Audio Studio**
  - Starts every section with realistic IELTS®-format pre-listening instructions and question-range cues.
  - Automatically prioritizes natural neural/enhanced system voices and avoids robotic legacy voices.
  - Selectable speaker accent presets (**Auto Mixed**, **British**, **American**, **Australian**) plus per-speaker voice overrides, natural sentence pacing, and playback speed control.
- **100% On-Device Scoring & Analytics**
  - Instant Listening & Reading answer checking with Academic vs. General Training band tables and CEFR mapping.
  - On-device Writing & Speaking 9-band rubric evaluation with real-time coaching suggestions—no external API costs.
  - Target Band Dashboard, Weakness Diagnostic Report, Attempt History, and **Portable JSON Export / Import Backups**.
- **Progressive Web App (PWA) & GitHub Pages Ready**
  - Works offline after first load, installs on iOS/Android/Desktop, and includes subpath-safe Privacy Policy (`/privacy/`), Terms of Use (`/terms/`), and Support (`/support/`) pages.

---

## Launch on GitHub Pages (3-Step Guide)

This repository already includes an automated workflow at `.github/workflows/deploy-github-pages.yml` that runs the full 1,000-set test suite, TypeScript lint check, and static Pages build on every push to `main`.

### Step 1: Push to a GitHub Repository

```bash
git init
git add .
git commit -m "Initial launch: 1,000 Academic & General Training mock tests"
git branch -M main
git remote add origin https://github.com/<YOUR_GITHUB_USERNAME>/<YOUR_REPO_NAME>.git
git push -u origin main
```

### Step 2: Enable GitHub Pages via GitHub Actions

1. Open your repository on GitHub and go to **Settings → Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. Wait 1–2 minutes for the **Deploy to GitHub Pages** workflow under the **Actions** tab to finish.

### Step 3: Access Your Live Site

Your site will automatically publish to:
- `https://<YOUR_GITHUB_USERNAME>.github.io/<YOUR_REPO_NAME>/` (or `https://<YOUR_GITHUB_USERNAME>.github.io/` if the repo is named `<YOUR_GITHUB_USERNAME>.github.io`).

> **Note on Candidate Progress:** GitHub Pages is static hosting—candidate progress is stored privately inside each learner's own browser (`localStorage`). Learners can click **Export Progress** in the dashboard at any time to save a portable `.json` backup and **Import Progress** on any other browser or device.

---

## Local Development & Quality Verification

```bash
# Install dependencies
npm install

# Run development server (http://localhost:3000)
npm run dev

# Validate all 1,000 exam sets (80,000 questions), audio engine, evaluators & security checks
npm test

# Type-check codebase
npm run lint

# Build static production bundle for GitHub Pages
npm run build:pages
```

---

## Support the Project

English Proficiency Mock Test Pro is **100% free forever** with zero ads or paywalls. If it helped your exam preparation, you can optionally support its creator:

- [Buy Me a Coffee](https://buymeacoffee.com/cchaipoon)

---

## Legal & Trademark Notice

**Disclaimer:** IELTS® is a registered trademark of University of Cambridge ESOL, the British Council, and IDP Education Australia. This application is an independent English proficiency practice and simulation tool and is not affiliated with, approved, or endorsed by any official test owner. All band scores and on-device rubric evaluations are unofficial estimates for study purposes only.

- [Privacy Policy](./public/privacy/index.html)
- [Terms of Use](./public/terms/index.html)
- [Support Center](./public/support/index.html)
- License: [MIT](./LICENSE)
