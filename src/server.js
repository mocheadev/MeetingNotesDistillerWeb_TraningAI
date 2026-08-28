const express = require('express');
const multer = require('multer');
const path = require('path');
const { parseTranscript } = require('./parsers/transcriptParser');
const { extractMeetingData } = require('./parsers/extractionLogic');
const { distillWithGemini } = require('./services/geminiService');
const { generateDocxReport } = require('./services/docxGenerator');

const app = express();
const PORT = process.env.PORT || 3000;

// Configure multer for memory storage
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

/**
 * API: Process uploaded transcripts
 * Expects: multipart form data with field 'transcripts' (files)
 * Optional fields: 'goLiveDate' (string), 'apiKey' (string)
 */
app.post('/api/upload-process', upload.array('transcripts'), async (req, res) => {
  try {
    const files = req.files;
    const goLiveDate = req.body.goLiveDate || null;
    const apiKey = req.body.apiKey || process.env.GEMINI_API_KEY || null;

    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded.' });
    }

    const results = [];

    for (const file of files) {
      const content = file.buffer.toString('utf-8');
      const fileName = file.originalname;

      let distilledData = null;

      // 1. Try Gemini distillation if API key is provided
      if (apiKey) {
        distilledData = await distillWithGemini(content, fileName, goLiveDate, apiKey);
      }

      // 2. Fallback to heuristic parser if Gemini was not run or failed
      if (!distilledData) {
        const parsed = parseTranscript(content, fileName);
        distilledData = extractMeetingData(parsed, goLiveDate);
      }

      results.push(distilledData);
    }

    res.json({ success: true, meetings: results });
  } catch (error) {
    console.error('Server processing error:', error);
    res.status(500).json({ error: 'Failed to process files. ' + error.message });
  }
});

/**
 * API: Export Distillation to MS Word (.docx)
 * Expects: JSON array of meeting objects in body
 */
app.post('/api/export-docx', async (req, res) => {
  try {
    const meetings = req.body.meetings;
    if (!meetings || !Array.isArray(meetings) || meetings.length === 0) {
      return res.status(400).json({ error: 'Invalid or empty meetings data provided.' });
    }

    const docBuffer = await generateDocxReport(meetings);

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', 'attachment; filename="Meeting_Notes_Distilled_Report.docx"');
    res.send(docBuffer);
  } catch (error) {
    console.error('Word export error:', error);
    res.status(500).json({ error: 'Failed to export Word document. ' + error.message });
  }
});

// Start server
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Meeting Notes Distiller Server running on http://localhost:${PORT}`);
  });
}

module.exports = app; // export for testing
