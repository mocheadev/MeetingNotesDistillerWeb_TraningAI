# SIT and UAT Cases Document
## Project: Meeting Notes Distiller Web

This document outlines System Integration Testing (SIT) and User Acceptance Testing (UAT) scenarios to verify the application flows from a system-wide and user-centric perspective.

---

### Part 1: System Integration Testing (SIT) Cases

#### SIT-001: Multi-file Upload and Parsing Integration
- **Objective**: Verify that the Express backend receives multiple files via `multer`, passes them sequentially to the `transcriptParser`, and merges results without data loss.
- **Setup**: Launch application on local computer.
- **Execution**:
  1. Send a `POST /api/upload-process` request containing three files:
     - `zoom_english.srt`
     - `teams_thai.vtt`
     - `meet_unstructured.txt`
  2. Inspect the JSON response payload.
- **Expected Results**:
  - HTTP Status: `200 OK`
  - Response contains an array of 3 objects representing the three meetings.
  - Each object has successfully populated `topics`, `participants`, `decisions`, `actionItems`, and `problems`.

#### SIT-002: Export Word Document Integration
- **Objective**: Verify that the backend can take parsed extraction data and convert it into a well-formed Word document using the `docx` library.
- **Setup**: Start the backend Express server.
- **Execution**:
  1. Send a `POST /api/export-docx` request with the JSON structure representing processed meetings.
  2. Verify that the server sends a file download stream with Content-Type `application/vnd.openxmlformats-officedocument.wordprocessingml.document`.
- **Expected Results**:
  - HTTP Status: `200 OK`
  - File size is non-zero.
  - File is readable by standard MS Word and matches the JSON contents.

---

### Part 2: User Acceptance Testing (UAT) Cases

#### UAT-001: General End-to-End Walkthrough (Upload to Download)
- **Actor**: Business User / Project Manager
- **Objective**: Test the core user journey: uploading transcripts, viewing summaries, inspecting problem flags, and downloading the Word report.
- **Steps**:
  1. Open Chrome browser and navigate to `http://localhost:3000`.
  2. Locate the drag-and-drop file upload area.
  3. Drag three sample files (`zoom_english.srt`, `teams_thai.vtt`, `meet_unstructured.txt`) into the dropzone.
  4. Verify that the files appear in the queue list.
  5. Select the **Go-Live Date** using the date picker (set to `2026-09-15`).
  6. Click **Process Transcripts**.
  7. Verify the interface updates:
     - Check the **Meeting Summary Cards**: shows correct title, participants, and summaries.
     - Check the **Action Item Board**: tasks are grouped by assignee (e.g., Alice, Bob).
     - Check the **Problems & Inconsistencies** pane: items without assignees or with dates after `2026-09-15` are marked in red.
  8. Click the **Download Word Report (.docx)** button.
- **Expected Results**:
  - Browser starts a download for a file named `Meeting_Notes_Distilled_Report.docx`.
  - The downloaded document contains the tables of action items and summaries matching the web view.

#### UAT-002: Timeline Conflict Alerting
- **Actor**: Project Lead
- **Objective**: Ensure the system flags due date timeline conflicts correctly when a go-live date is changed.
- **Steps**:
  1. Load sample files and run parsing.
  2. Set the **Go-Live Date** in the UI to `2026-09-01`.
  3. Observe that an action item with due date `2026-09-10` is highlighted with an error banner: *"Due date (2026-09-10) is after the Project Go-Live Date (2026-09-01)"*.
  4. Change the **Go-Live Date** in the UI to `2026-09-20`.
  5. Observe that the error banner disappears or moves to resolved state.
- **Expected Results**:
  - The UI updates dynamically and flags/unflags timeline conflicts instantly based on user-provided go-live reference date.
