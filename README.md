# Meeting Notes Distiller Web

A web-based application for summarizing and distilling meeting notes from conversation transcripts. It automatically extracts key topics, participants, summaries, decisions, action items, and flags timeline or assignee conflicts.

---

## Features
1. **Multi-File Upload**: Drag and drop multiple meeting transcripts (`.srt`, `.vtt`, `.txt`) at once or add files in multiple turns.
2. **Multi-Format Parser**: Supports Zoom transcript (SRT), Microsoft Teams (VTT), and plain unstructured Text (TXT).
3. **Smart Extraction Heuristics**:
   - Extracts topics, participants, summaries, and decisions.
   - Parses action items mapping them to responsible assignees and extracting target due dates.
4. **Timeline & Conflict Auditing**:
   - Flags meetings that had **no decisions made**.
   - Flags action items that lack an **assignee** (assigned to "Unassigned").
   - Flags timeline inconsistencies where task due dates are **after the project's go-live date**.
5. **Interactive Dashboard**: Groups action items by assignee and highlights timeline conflicts or unassigned tasks in red.
6. **Word Export (.docx)**: Generate and download a Microsoft Word report of the distilled meetings.
7. **Hybrid Processing Engine**:
   - **Offline Heuristics**: Lightweight rule-based parser that runs locally (no internet or API key required).
   - **Gemini AI**: Semantic extraction utilizing the Gemini API (simply input your `GEMINI_API_KEY` in the UI).
8. **Automated Test Suite**:
   - Unit tests using Jest covering parsing logic, heuristics, and conflict validation rules.
   - End-to-End (E2E) tests using Playwright simulating browser uploads, UI validation, and docx generation.

---

## Tech Stack & Design Decisions

### 1. Backend: Node.js & Express
- **Decision**: Developed a single Express server to serve static assets and handle file upload/export routes.
- **Rationale**: Keeps local execution extremely fast with a small resource footprint. Decoupling parsing modules from route handlers makes unit testing easy.

### 2. Frontend: Single Page Application (SPA) with Vanilla JS & Tailwind CSS
- **Decision**: HTML5 markup and vanilla JavaScript, using Tailwind CSS via CDN.
- **Rationale**: Keeps the project simple with **zero build configuration** (no complex Webpack, Vite, or bundle setup). Tailwind CSS provides modern and mobile-responsive UI components out of the box.

### 3. Parsing: Heuristic-First with Optional LLM
- **Decision**: Built a local regex-based heuristic extractor as the default/fallback, and implemented Gemini API integration as an option.
- **Rationale**: Guarantees the application works 100% offline out-of-the-box. Users can insert their API key in the UI for semantic LLM parsing. API keys are kept strictly in browser local memory.

### 4. Document Generation: docx Library
- **Decision**: Created the Word document generator dynamically from JavaScript using the `docx` library.
- **Rationale**: It generates standard OpenXML Word files programmatically, ensuring documents display perfectly without requiring MS Word to be installed on the server.

---

## Project Structure
```text
meeting-notes-distiller/
├── .claude/
│   └── skills/
│       └── developer-tasks/
│           └── SKILL.md         # Custom developer helper skills
├── docs/
│   ├── srs.md                   # Software Requirement Specification
│   ├── test_cases.md            # Unit Test Cases
│   └── sit_uat_cases.md         # SIT and UAT Cases
├── public/
│   ├── index.html               # SPA frontend view
│   ├── app.js                   # Client side logic
│   └── samples/                 # Sample transcripts
│       ├── zoom_english.srt
│       ├── teams_thai.vtt
│       └── meet_unstructured.txt
├── src/
│   ├── parsers/
│   │   ├── transcriptParser.js  # Formats parser
│   │   └── extractionLogic.js   # Heuristics & validation rules
│   ├── services/
│   │   ├── docxGenerator.js     # Word doc builder
│   │   └── geminiService.js     # Optional Gemini API service
│   └── server.js                # Express Server entrypoint
├── tests/
│   ├── unit/
│   │   └── extraction.test.js   # Jest unit tests
│   └── e2e/
│       └── app.spec.js          # Playwright E2E tests
├── CLAUDE.md                    # Coding standards and commands
├── README.md                    # This document
├── package.json
└── playwright.config.js         # Playwright configuration
```

---

## Local Setup & Run Instructions

Ensure Node.js (v22+) is installed on your local computer.

### 1. Install Dependencies
```bash
npm install
```

### 2. Install Playwright Browsers (for E2E tests)
```bash
npx playwright install chromium
```

### 3. Run Development Server
```bash
npm start
```
Open your browser and navigate to **[http://localhost:3000](http://localhost:3000)**.

### 4. Run Jest Unit Tests
```bash
npm test
```

### 5. Run Playwright E2E Tests
```bash
npm run test:e2e
```

---

## Custom Developer Skills
We created a custom developer skill folder at `.claude/skills/developer-tasks/SKILL.md`. This skill documents the recurring procedures for building, linting, executing tests, and troubleshooting browser tests for this project. Incorporating this folder in the repository makes onboarding and command references easy for any developer.
