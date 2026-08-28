/**
 * Transcript Parser Utility
 * Parses Zoom SRT, MS Teams/Google Meet VTT, and plain unstructured text (TXT) into normalized objects.
 */

/**
 * Detects the format of the transcript content.
 * @param {string} content - Raw content of the transcript.
 * @returns {'vtt' | 'srt' | 'txt'}
 */
function detectFormat(content) {
  const trimmed = content.trim();
  if (trimmed.startsWith('WEBVTT') || trimmed.includes('WEBVTT')) {
    return 'vtt';
  }
  // Check if it contains SRT-style subtitle indices followed by time codes
  if (/\d+\r?\n\d\d:\d\d:\d\d[,\.]\d\d\d\s*-->\s*\d\d:\d\d:\d\d[,\.]\d\d\d/m.test(content)) {
    return 'srt';
  }
  return 'txt';
}

/**
 * Clean HTML/VTT style formatting tags from transcript text.
 */
function cleanText(text) {
  return text
    .replace(/<[^>]*>/g, '') // remove tags
    .replace(/\s+/g, ' ')   // clean multiple whitespaces
    .trim();
}

/**
 * Parse VTT format content
 * @param {string} content 
 * @returns {Array<{speaker: string, text: string, timestamp: string}>}
 */
function parseVTT(content) {
  const lines = content.split(/\r?\n/);
  const segments = [];
  let i = 0;

  // Skip WEBVTT header
  if (lines[0].startsWith('WEBVTT')) {
    i++;
  }

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i++;
      continue;
    }

    // Check if line is timestamp e.g. "00:00:01.000 --> 00:00:04.000" or indices
    const timestampMatch = line.match(/^(\d\d:\d\d:\d\d[\.\,]\d\d\d)\s*-->\s*(\d\d:\d\d:\d\d[\.\,]\d\d\d)/);
    if (timestampMatch) {
      const timestamp = timestampMatch[1];
      i++;
      
      // Read speaker and text lines
      let textLines = [];
      while (i < lines.length && lines[i].trim() !== '') {
        textLines.push(lines[i].trim());
        i++;
      }

      if (textLines.length > 0) {
        let speaker = 'Unknown';
        let text = '';

        // Case 1: Teams VTT format where speaker name is on its own line:
        // 00:00:01.000 --> 00:00:04.000
        // John Doe
        // Text here
        if (textLines.length > 1 && !textLines[0].includes(':')) {
          speaker = textLines[0];
          text = cleanText(textLines.slice(1).join(' '));
        } else {
          // Case 2: Speaker: text structure on a single line:
          // 00:00:01.000 --> 00:00:04.000
          // John Doe: Text here
          const fullText = textLines.join(' ');
          const colonIdx = fullText.indexOf(':');
          if (colonIdx > 0 && colonIdx < 30) { // arbitrary limit for speaker name length
            speaker = fullText.substring(0, colonIdx).trim();
            text = cleanText(fullText.substring(colonIdx + 1));
          } else {
            text = cleanText(fullText);
          }
        }
        segments.push({ speaker, text, timestamp });
      }
    } else {
      i++;
    }
  }

  return segments;
}

/**
 * Parse SRT format content
 * @param {string} content 
 * @returns {Array<{speaker: string, text: string, timestamp: string}>}
 */
function parseSRT(content) {
  // SRT is very similar to VTT, but uses commas instead of dots, and index lines
  const lines = content.split(/\r?\n/);
  const segments = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i++;
      continue;
    }

    // Skip subtitle index line
    if (/^\d+$/.test(line)) {
      i++;
      continue;
    }

    // Match SRT timestamp line "00:00:01,000 --> 00:00:04,000"
    const timestampMatch = line.match(/^(\d\d:\d\d:\d\d[\,\.]\d\d\d)\s*-->\s*(\d\d:\d\d:\d\d[\,\.]\d\d\d)/);
    if (timestampMatch) {
      const timestamp = timestampMatch[1];
      i++;

      let textLines = [];
      while (i < lines.length && lines[i].trim() !== '') {
        // Skip next subtitle index if it appears unexpectedly
        if (/^\d+$/.test(lines[i].trim()) && i + 1 < lines.length && lines[i+1].includes('-->')) {
          break;
        }
        textLines.push(lines[i].trim());
        i++;
      }

      if (textLines.length > 0) {
        let speaker = 'Unknown';
        let text = '';
        const fullText = textLines.join(' ');

        const colonIdx = fullText.indexOf(':');
        if (colonIdx > 0 && colonIdx < 30) {
          speaker = fullText.substring(0, colonIdx).trim();
          text = cleanText(fullText.substring(colonIdx + 1));
        } else {
          text = cleanText(fullText);
        }
        segments.push({ speaker, text, timestamp });
      }
    } else {
      i++;
    }
  }
  return segments;
}

/**
 * Parse Plain Text format content
 * @param {string} content 
 * @returns {Array<{speaker: string, text: string, timestamp: string}>}
 */
function parseTXT(content) {
  const lines = content.split(/\r?\n/);
  const segments = [];

  for (let line of lines) {
    line = line.trim();
    if (!line) continue;

    // Check if line starts with timestamp like "[09:00:05] John Doe: text" or "(09:00:05) John Doe: text"
    const timeMatch = line.match(/^[\(\[](\d\d:\d\d:\d\d)[\)\]]\s*(.+)$/);
    let timestamp = '00:00:00';
    let textPortion = line;

    if (timeMatch) {
      timestamp = timeMatch[1];
      textPortion = timeMatch[2].trim();
    }

    // Try to extract speaker "Speaker Name: text"
    const colonIdx = textPortion.indexOf(':');
    if (colonIdx > 0 && colonIdx < 30) {
      const speaker = textPortion.substring(0, colonIdx).trim();
      const text = cleanText(textPortion.substring(colonIdx + 1));
      segments.push({ speaker, text, timestamp });
    } else {
      // Unstructured line with no speaker, check if previous segment exists to append text
      if (segments.length > 0) {
        segments[segments.length - 1].text += ' ' + cleanText(textPortion);
      } else {
        segments.push({ speaker: 'Speaker', text: cleanText(textPortion), timestamp });
      }
    }
  }

  return segments;
}

/**
 * Unifies parsing of SRT, VTT, or TXT
 * @param {string} content 
 * @param {string} fileName 
 * @returns {{fileName: string, format: string, segments: Array<{speaker: string, text: string, timestamp: string}>}}
 */
function parseTranscript(content, fileName = 'transcript.txt') {
  const format = detectFormat(content);
  let segments = [];

  if (format === 'vtt') {
    segments = parseVTT(content);
  } else if (format === 'srt') {
    segments = parseSRT(content);
  } else {
    segments = parseTXT(content);
  }

  return {
    fileName,
    format,
    segments
  };
}

module.exports = {
  detectFormat,
  parseTranscript,
  parseVTT,
  parseSRT,
  parseTXT
};
