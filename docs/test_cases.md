# Unit Test Cases Document
## Project: Meeting Notes Distiller Web

This document outlines the test cases designed for verifying the core parsing, extraction, and validation logic of the application.

---

### Test Suite: Transcript Format Parsing (`transcriptParser.js`)

#### UTC-001: Identify and Parse Zoom SRT Format
- **Description**: Verifies that the parser correctly detects and parses a subtitle file in Zoom SRT format, extracting speaker names and raw lines.
- **Input**:
  ```text
  1
  00:00:01,000 --> 00:00:04,000
  John Doe: Let's discuss the go-live.
  ```
- **Expected Output**:
  - Format detected: `srt`
  - Extracted Lines: `[{ speaker: "John Doe", text: "Let's discuss the go-live." }]`

#### UTC-002: Identify and Parse MS Teams VTT Format
- **Description**: Verifies that the parser detects WebVTT formats from Microsoft Teams.
- **Input**:
  ```text
  WEBVTT

  00:00:01.000 --> 00:00:04.000
  Jane Smith
  We need to deploy on Tuesday.
  ```
- **Expected Output**:
  - Format detected: `vtt`
  - Extracted Lines: `[{ speaker: "Jane Smith", text: "We need to deploy on Tuesday." }]`

#### UTC-003: Identify and Parse Plain Text Format (TXT)
- **Description**: Verifies that the parser parses unstructured TXT files, resolving speakers by headers.
- **Input**:
  ```text
  John Doe: We will start now.
  Jane Smith: Perfect.
  ```
- **Expected Output**:
  - Format detected: `txt`
  - Extracted Lines:
    - Line 1: `John Doe: We will start now.`
    - Line 2: `Jane Smith: Perfect.`

---

### Test Suite: Extraction Logic (`extractionLogic.js`)

#### UTC-010: Participant Extraction
- **Description**: Ensures all speakers who talk or are mentioned are added to the participant list.
- **Input**: Lines parsed from UTC-001 and UTC-002.
- **Expected Output**: Participants contains `["John Doe", "Jane Smith"]`.

#### UTC-011: Decision Extraction (Heuristics)
- **Description**: Verifies that sentences indicating decisions are extracted.
- **Input**: `"John Doe: We decided to deploy the service on 2026-09-15."`
- **Expected Output**:
  - Extracted Decision: `"We decided to deploy the service on 2026-09-15."`

#### UTC-012: Action Item Extraction (Who, What, When)
- **Description**: Verifies that action items are correctly parsed with task details, responsible person, and due date.
- **Input**: `"Jane Smith: Bob needs to build the docker container by 2026-09-10."`
- **Expected Output**:
  - Action Item:
    - Task: `"build the docker container"`
    - Assignee: `"Bob"`
    - Due Date: `"2026-09-10"`

---

### Test Suite: Problem & Conflict Flagging

#### UTC-020: Flag Meeting with No Decisions
- **Description**: Verifies that a meeting transcript with zero decisions is flagged with a warning.
- **Input**: Transcript with discussions but no sentences containing decision keywords (e.g. "decided", "agreed").
- **Expected Output**: Flagged problem: `"Meeting has no decisions made."`

#### UTC-021: Flag Action Item with No Assignee
- **Description**: Verifies that an action item that does not specify who should do it is flagged.
- **Input**: `"We need to set up the test database by Friday."` (Contains task, no clear speaker assigned).
- **Expected Output**: Flagged problem: `"Action item 'set up the test database' has no assignee."`

#### UTC-022: Flag Due Date Exceeding Go-Live Date
- **Description**: Verifies that an action item with a due date *after* the go-live reference date (e.g., 2026-09-15) is flagged as a conflict.
- **Input**:
  - Go-live reference date: `2026-09-15`
  - Action item: `"Jane Smith: Alice will finish the user acceptance tests on 2026-09-20."`
- **Expected Output**:
  - Flagged problem: `"Action item due date (2026-09-20) for Alice is after the project go-live date (2026-09-15)."`
