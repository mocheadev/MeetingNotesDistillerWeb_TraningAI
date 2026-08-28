# CLAUDE.md - Developer Guide

## Tech Stack
- **Backend**: Node.js v22+, Express
- **Frontend**: Vanilla HTML5, JavaScript (ES6+), Tailwind CSS (via CDN)
- **Word Document Exporter**: `docx` library
- **Unit Testing**: Jest, Supertest
- **E2E Testing**: Playwright

## Directory Layout
```text
meeting-notes-distiller/
├── .claude/
│   └── skills/                  # Custom developer tasks skills
├── docs/                        # Specifications and design docs
│   ├── srs.md                   # Software Requirement Specification
│   ├── test_cases.md            # Unit Test Cases
│   └── sit_uat_cases.md         # SIT/UAT Cases
├── public/                      # Static assets & frontend SPA
│   ├── index.html               # Main dashboard HTML
│   ├── app.js                   # Client side logic
│   └── samples/                 # Sample transcript files (VTT, SRT, TXT)
├── src/                         # Backend source code
│   ├── parsers/
│   │   ├── transcriptParser.js  # Formats parser
│   │   └── extractionLogic.js   # Extractor logic & problem detection
│   ├── services/
│   │   ├── docxGenerator.js     # Word doc builder
│   │   └── geminiService.js     # Optional Gemini API service
│   ├── server.js                # Express app entrypoint
│   └── config.js                # App config
└── tests/                       # Testing suite
    ├── unit/
    │   └── extraction.test.js   # Jest unit tests
    └── e2e/
        └── app.spec.js          # Playwright E2E tests
```

## Command Reference

### Development & Execution
- **Run Application**: `npm start` (Runs express server on port 3000)
- **Install Dependencies**: `npm install`

### Testing
- **Run Unit Tests**: `npm test`
- **Run E2E Tests (Playwright)**: `npx playwright test` or `npm run test:e2e`
- **Install Playwright Browsers**: `npx playwright install`

---

## Coding Style & Guidelines

### JavaScript Style
- Use ES6 module syntax (CommonJS `require`/`module.exports` is accepted for Node backend files if standard, let's use CommonJS since it requires no extra transpile step for standard Node and Jest).
- Follow clean code principles (clear variable names, modular functions, single responsibility).
- Use `async/await` for asynchronous operations; avoid callback hell.

### Backend Rules
- Do not hardcode configurations. Use `src/config.js` or environment variables.
- Wrap external API calls (such as Gemini API) in standard `try-catch` blocks and handle failures gracefully (fallback to Heuristic parser).
- Keep parsing and extraction logic decoupled from the Express routes to ensure easy testing.

### Frontend Rules
- Keep the UI clean, modern, and accessible.
- Use Tailwind CSS utility classes instead of writing custom CSS rules unless absolutely necessary.
- Separate UI updates from business logic in `public/app.js`.

### Always Do / Never Do (Rules)
- **Always** write unit tests for any modifications made to parsing or extraction rules.
- **Always** ensure the application works in Offline Mode (using the Heuristics parser) if no LLM API key is provided.
- **Never** upload temporary or output Word files (`.docx`) to the Git repository.
- **Never** write sensitive credentials (like Gemini API keys) into the code directly.
