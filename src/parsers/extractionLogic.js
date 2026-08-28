/**
 * Heuristics-based Extraction Logic for Meeting Transcripts
 */

// Common decision keywords
const DECISION_KEYWORDS = [
  'decided', 'decision', 'agreed', 'agree', 'approve', 'approved', 'concluded',
  'confirmed', 'we will go with', 'select', 'selected',
  'ตกลงว่า', 'เห็นชอบ', 'อนุมัติ', 'ข้อตกลง', 'เลือกวิธี', 'สรุปว่าเลือก', 'เคาะว่า'
];

// Go-live date detection patterns
const GOLIVE_KEYWORDS = [
  'go-live', 'golive', 'launch date', 'launching on', 'system launch',
  'วัน go-live', 'วัน launch', 'ขึ้นระบบ'
];

/**
 * Check if a sentence represents a decision.
 */
function isDecision(sentence) {
  const lower = sentence.toLowerCase();
  return DECISION_KEYWORDS.some(kw => lower.includes(kw));
}

/**
 * Parses and standardizes date strings found in text.
 * Supports: YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY
 */
function parseDate(text) {
  // Pattern 1: YYYY-MM-DD
  const ymdMatch = text.match(/(\d{4})[-/](\d{2})[-/](\d{2})/);
  if (ymdMatch) {
    return `${ymdMatch[1]}-${ymdMatch[2]}-${ymdMatch[3]}`;
  }
  // Pattern 2: DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = text.match(/(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, '0');
    const month = dmyMatch[2].padStart(2, '0');
    const year = dmyMatch[3];
    return `${year}-${month}-${day}`;
  }
  return null;
}

/**
 * Extract potential Go-Live date from segments if not provided.
 */
function extractGoLiveDate(segments) {
  for (const seg of segments) {
    const text = seg.text.toLowerCase();
    if (GOLIVE_KEYWORDS.some(kw => text.includes(kw))) {
      // Look for a date in the sentence
      const date = parseDate(seg.text);
      if (date) return date;
    }
  }
  return null;
}

/**
 * Extracts action items from text using pattern matching.
 */
function extractActionItemFromSentence(sentence, speaker, participants) {
  // Clean speaker prefix e.g. "John Doe: Alice will do X" -> "Alice will do X"
  const cleaned = sentence.replace(/^[^:]+:\s*/, '').trim();
  const cleanedLower = cleaned.toLowerCase();
  
  // Check if this sentence looks like a task assignment
  const actionTriggers = ['need to', 'will', 'to do', 'assigned to', 'must', 'responsible for', 'ต้อง', 'ให้', 'รับผิดชอบ'];
  const hasTrigger = actionTriggers.some(trigger => cleanedLower.includes(trigger));
  
  // Date parsing
  let dueDate = null;
  const dateMatch = cleaned.match(/(?:\b(?:by|within|due|on)\b|ภายใน|ก่อนวันที่|วันที่)\s*(\d{4}[-\/]\d{2}[-\/]\d{2}|\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4})/i);
  if (dateMatch) {
    dueDate = parseDate(dateMatch[1]) || dateMatch[1]; // fallback to raw string if parsing fails
  }

  if (!hasTrigger && !dueDate) {
    return null; // not an action item
  }

  // Try to find the assignee (matching against participants)
  let assignee = null;
  for (const part of participants) {
    if (part.length > 2 && cleanedLower.includes(part.toLowerCase())) {
      assignee = part;
      break;
    }
  }

  // Fallback assignee checks based on patterns
  if (!assignee) {
    // English assignee pattern: "Alice will..." or "Alice to..." or "Alice needs to..."
    const nameWillMatch = cleaned.match(/^([A-Z][a-z]+)\s+(?:will|needs to|to|must)\s+/);
    const assignToMatch = cleaned.match(/(?:assign|assigned to)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/);
    
    if (nameWillMatch) {
      assignee = nameWillMatch[1];
    } else if (assignToMatch) {
      assignee = assignToMatch[1];
    } else {
      // Check if speaker is assigning to themselves
      if (cleanedLower.startsWith('i will') || cleanedLower.startsWith('i need to') || cleanedLower.startsWith('เดี๋ยวผม') || cleanedLower.startsWith('เดี๋ยวฉัน')) {
        assignee = speaker;
      }
    }
  }

  // Extract clean task description
  let task = cleaned;
  // Clean up due date suffix
  task = task.replace(/(?:\b(?:by|within|due|on)\b|ภายใน|ก่อนวันที่|วันที่)\s*.+$/gi, '');
  // Clean assignee prefix
  if (assignee && task.toLowerCase().startsWith(assignee.toLowerCase())) {
    task = task.substring(assignee.length).trim();
  }
  // Trim common helper words
  task = task.replace(/^(?:will|needs to|to|ต้อง|ให้ช่วย|ช่วย)\s+/i, '');
  task = task.trim();

  // If the task description is too short, it's probably not a real action item
  if (task.length < 5) return null;

  return {
    assignee: assignee || 'Unassigned',
    task,
    dueDate
  };
}

/**
 * Main Heuristic Extractor
 * @param {{fileName: string, format: string, segments: Array<{speaker: string, text: string, timestamp: string}>}} parsedData 
 * @param {string} goLiveDate - User-defined or custom go-live date
 */
function extractMeetingData(parsedData, goLiveDate = null) {
  const { fileName, segments } = parsedData;
  
  // 1. Participant extraction
  const participantsSet = new Set();
  segments.forEach(seg => {
    if (seg.speaker && seg.speaker !== 'Unknown' && seg.speaker !== 'Speaker') {
      participantsSet.add(seg.speaker.trim());
    }
  });
  const participants = Array.from(participantsSet);

  // Auto-detect go-live date if not provided
  const detectedGoLive = goLiveDate || extractGoLiveDate(segments) || '2026-09-15'; // Default fallback

  const topics = [];
  let currentTopic = {
    name: 'General Discussion',
    summarySegments: [],
    decisions: [],
    actionItems: []
  };

  // Heuristic patterns for new topics
  const topicPatterns = [
    /discuss\s+([A-Za-z0-9\s_-]{3,50})/i,
    /talk\s+about\s+([A-Za-z0-9\s_-]{3,50})/i,
    /topic\s+is\s+([A-Za-z0-9\s_-]{3,50})/i,
    /agenda\s+item\s+([A-Za-z0-9\s_-]{3,50})/i,
    /หัวข้อ\s*(.+)/i,
    /พูดคุยเกี่ยวกับ\s*(.+)/i,
    /คุยเรื่อง\s*(.+)/i
  ];

  // 2. Loop segments to extract topics, decisions, action items
  segments.forEach(seg => {
    // Check if segment introduces a new topic
    let topicFound = false;
    for (const pat of topicPatterns) {
      const match = seg.text.match(pat);
      if (match) {
        // Save current topic if it has content
        if (currentTopic.summarySegments.length > 0 || currentTopic.decisions.length > 0 || currentTopic.actionItems.length > 0) {
          topics.push(currentTopic);
        }
        currentTopic = {
          name: match[1].trim(),
          summarySegments: [],
          decisions: [],
          actionItems: []
        };
        topicFound = true;
        break;
      }
    }

    // Split text into sentences for fine-grained extraction
    const sentences = seg.text.split(/(?<=[.!?])\s+|(?<=ครับ|ค่ะ|เช่นกัน)\s+/);

    sentences.forEach(sentence => {
      const trimmed = sentence.trim();
      if (!trimmed) return;

      // Extract decisions
      if (isDecision(trimmed)) {
        currentTopic.decisions.push(trimmed);
      }

      // Extract action items
      const actionItem = extractActionItemFromSentence(trimmed, seg.speaker, participants);
      if (actionItem) {
        currentTopic.actionItems.push(actionItem);
      }

      // Add to summary segments if it's substantial dialog
      if (trimmed.length > 10 && currentTopic.summarySegments.length < 5) {
        currentTopic.summarySegments.push(`${seg.speaker}: ${trimmed}`);
      }
    });
  });

  // Push final topic
  topics.push(currentTopic);

  // Format summaries for each topic
  topics.forEach(topic => {
    if (topic.summarySegments.length > 0) {
      topic.summary = topic.summarySegments.join(' ');
    } else {
      topic.summary = 'No summary available for this section.';
    }
    delete topic.summarySegments; // Clean up temp array
  });

  // 3. Problem Flagging Logic (FR-4)
  const problems = [];
  let totalDecisions = 0;

  // Flatten all action items for checks
  const allActionItems = [];
  topics.forEach(t => {
    totalDecisions += t.decisions.length;
    t.actionItems.forEach(ai => {
      allActionItems.push({ ...ai, topicName: t.name });
    });
  });

  // FR-4.1: Flag if no decisions made
  if (totalDecisions === 0) {
    problems.push('Meeting has no decisions made.');
  }

  // FR-4.2 & FR-4.3: Check action items
  allActionItems.forEach(ai => {
    // Flag missing assignee
    if (ai.assignee === 'Unassigned') {
      problems.push(`Action item '${ai.task}' has no assignee.`);
    }

    // Flag timeline conflicts
    if (ai.dueDate && detectedGoLive) {
      const dueTime = new Date(ai.dueDate).getTime();
      const goLiveTime = new Date(detectedGoLive).getTime();

      if (!isNaN(dueTime) && !isNaN(goLiveTime) && dueTime > goLiveTime) {
        problems.push(
          `Action item due date (${ai.dueDate}) for ${ai.assignee} is after the project go-live date (${detectedGoLive}).`
        );
      }
    }
  });

  return {
    fileName,
    participants,
    topics,
    problems,
    goLiveDate: detectedGoLive
  };
}

module.exports = {
  extractMeetingData,
  extractActionItemFromSentence,
  isDecision,
  parseDate
};
