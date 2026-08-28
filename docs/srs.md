# Software Requirement Specification (SRS)
## Project: Meeting Notes Distiller Web

### 1. Introduction
#### 1.1 Purpose
This document specifies the software requirements for the **Meeting Notes Distiller Web** application. This tool simplifies and automates the process of summarizing and distilling meeting notes from transcripts.

#### 1.2 Scope
The system will accept multiple transcript file uploads (supporting Zoom SRT, Teams VTT, and standard Text transcripts), parse and extract crucial meeting details (topics, participants, summary, decisions, action items), detect conflicts or potential issues, display the results in a web browser, and output a downloadable Microsoft Word document (.docx).

#### 1.3 Definitions & Abbreviations
- **SRT**: SubRip Subtitle file format, commonly exported from Zoom and video platforms.
- **VTT**: Web Video Text Tracks format, commonly exported from Microsoft Teams and Google Meet.
- **Heuristic Engine**: Rule-based logic built to parse text patterns and extract structured components.
- **LLM**: Large Language Model (Gemini API) used for semantic extraction.
- **Action Item**: A task assigned to a specific person with an optional due date.

---

### 2. Functional Requirements

#### 2.1 File Upload (FR-1)
- **FR-1.1**: The user shall be able to upload multiple transcript files simultaneously (multi-file upload).
- **FR-1.2**: The user shall be able to perform upload actions multiple times, accumulating transcripts for batch processing.
- **FR-1.3**: The system shall support at least 3 transcript formats: Zoom SRT, Teams VTT, and Plain Text (TXT).

#### 2.2 Processing & Parsing (FR-2)
- **FR-2.1**: The system shall automatically detect the transcript file format upon submission.
- **FR-2.2**: The parser shall clean transcript tags, metadata, and timestamps to extract clean speaker lines.
- **FR-2.3**: The system shall offer two modes of extraction:
  - **Offline Heuristic Mode**: Uses regular expressions and text matching.
  - **AI Extraction Mode**: Uses the Gemini API (requires `GEMINI_API_KEY`).

#### 2.3 Information Extraction (FR-3)
For each processed meeting transcript, the system shall extract:
- **FR-3.1 Topics**: The main subjects discussed.
- **FR-3.2 Participants**: List of people speaking or mentioned in the transcript.
- **FR-3.3 Summary**: A per-topic summary of what was discussed.
- **FR-3.4 Decisions**: Major decisions agreed upon for each topic.
- **FR-3.5 Action Items**: Executable tasks including:
  - **Assignee**: Who is responsible (must be matched to a participant).
  - **Task Description**: What needs to be done.
  - **Due Date**: Optional target completion date.

#### 2.4 Problem & Conflict Flagging (FR-4)
The system shall identify and flag the following anomalies:
- **FR-4.1 Zero-Decision Meetings**: Meetings where no decisions were made.
- **FR-4.2 Unassigned Action Items**: Action items that lack a clear assignee.
- **FR-4.3 Timeline Inconsistencies**: Action items with due dates scheduled *after* the project's go-live date (default reference date or user-provided date).

#### 2.5 Web Interface Display (FR-5)
- **FR-5.1 Meeting Summary Card**: Display key details per meeting.
- **FR-5.2 Action Item Board**: Group action items by assignee, displaying tasks and due dates.
- **FR-5.3 Problems Dashboard**: Show a list of flagged inconsistencies and unassigned action items.

#### 2.6 Word Export & Download (FR-6)
- **FR-6.1**: The user shall be able to click a button to download the parsed and organized results as a Microsoft Word (`.docx`) file.
- **FR-6.2**: The Word file structure shall mirror the web interface's structure (meeting details, action items by assignee, flagged problems).

---

### 3. Non-Functional Requirements

#### 3.1 Performance & Reliability
- **NFR-3.1**: Parsing and heuristic extraction of a standard 1-hour transcript file should take less than 1 second.
- **NFR-3.2**: The system shall fallback gracefully to Heuristic Mode if the AI Extraction Mode fails or if the API key is invalid/missing.

#### 3.2 Usability
- **NFR-3.3**: The web interface shall be clean, mobile-responsive, and have a clear upload dropzone.

#### 3.3 Security & Privacy
- **NFR-3.4**: Gemini API keys entered in the UI shall be kept strictly in-memory or local browser storage and never stored on the server filesystem.
