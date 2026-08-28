const { GoogleGenAI } = require('@google/genai');

/**
 * Service to call Gemini API for advanced structured meeting distillation
 * @param {string} content - Raw transcript content
 * @param {string} fileName - File name of transcript
 * @param {string} goLiveDate - Reference go-live date
 * @param {string} apiKey - Gemini API key
 */
async function distillWithGemini(content, fileName, goLiveDate, apiKey) {
  if (!apiKey) {
    return null; // fallback to heuristics
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `
You are a highly efficient meeting analyst. Analyze the following meeting transcript from file "${fileName}" and extract key information.

Use the reference project go-live date: ${goLiveDate || '2026-09-15'}.

You MUST return a JSON object with the following structure:
{
  "fileName": "${fileName}",
  "participants": ["Name1", "Name2", ...],
  "topics": [
    {
      "name": "Topic Name",
      "summary": "Overall summary of this specific topic's discussion",
      "decisions": ["Decision 1", "Decision 2", ...],
      "actionItems": [
        { "assignee": "Name", "task": "Action task details", "dueDate": "YYYY-MM-DD" }
      ]
    }
  ],
  "problems": [
    "List of flagged conflicts, meetings without decisions, or due dates after the go-live date"
  ],
  "goLiveDate": "${goLiveDate || '2026-09-15'}"
}

Flag the following problems:
1. If the meeting has 0 decisions, add "Meeting has no decisions made." to the problems array.
2. If an action item does not have a clear assignee, set the assignee field to "Unassigned" and add "Action item '[task]' has no assignee." to the problems array.
3. If an action item has a due date after the go-live date (${goLiveDate}), add "Action item due date ([dueDate]) for [assignee] is after the project go-live date ([goLiveDate])." to the problems array.

Transcript:
${content}
`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      }
    });

    const resultText = response.text;
    if (resultText) {
      return JSON.parse(resultText);
    }
    return null;
  } catch (error) {
    console.error('Error in Gemini distillation service:', error.message);
    // Return null to trigger fallback
    return null;
  }
}

module.exports = {
  distillWithGemini
};
