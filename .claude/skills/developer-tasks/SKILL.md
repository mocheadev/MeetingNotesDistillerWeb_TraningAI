---
name: Developer Tasks for Meeting Notes Distiller
description: Instructions for running, testing, linting, and validating the Meeting Notes Distiller Web application.
---

# Developer Tasks - Meeting Notes Distiller

This skill provides guides for development tasks in this project, such as environment setup, test runs, and verification.

## 1. Environment Setup

Always ensure dependencies are up to date:
```bash
npm install
```

Install Playwright browsers (needed for E2E tests):
```bash
npx playwright install
```

## 2. Starting the Application

To run the local server in development/production mode:
```bash
npm start
```
This launches the application on [http://localhost:3000](http://localhost:3000).

## 3. Running Test Suites

### Unit Tests
Run Jest tests to verify parsing and extraction logic:
```bash
npm test
```

To run Jest tests in watch mode during development:
```bash
npm run test:watch
```

### End-to-End (E2E) Tests
Ensure the server is running or configure Playwright to start it automatically, then execute:
```bash
npm run test:e2e
```
This runs the Playwright suite to check file uploads, browser rendering, and document download.

## 4. Troubleshooting E2E Test Failures
If E2E tests fail:
1. Ensure the port `3000` is not in use by another process.
2. Run Playwright in UI mode to debug visually:
   ```bash
   npx playwright test --ui
   ```
