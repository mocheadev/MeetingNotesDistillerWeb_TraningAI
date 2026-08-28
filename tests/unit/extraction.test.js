const { parseTranscript } = require('../../src/parsers/transcriptParser');
const { extractMeetingData, extractActionItemFromSentence, isDecision, parseDate } = require('../../src/parsers/extractionLogic');

describe('Transcript Format Parsing tests', () => {
  test('UTC-001: Identify and Parse Zoom SRT Format', () => {
    const srtContent = `1
00:00:01,000 --> 00:00:04,000
John Doe: Let's discuss the go-live.`;
    
    const result = parseTranscript(srtContent, 'zoom.srt');
    expect(result.format).toBe('srt');
    expect(result.segments).toHaveLength(1);
    expect(result.segments[0]).toEqual({
      speaker: 'John Doe',
      text: "Let's discuss the go-live.",
      timestamp: '00:00:01,000'
    });
  });

  test('UTC-002: Identify and Parse MS Teams VTT Format', () => {
    const vttContent = `WEBVTT

00:00:01.000 --> 00:00:04.000
Jane Smith
We need to deploy on Tuesday.`;
    
    const result = parseTranscript(vttContent, 'teams.vtt');
    expect(result.format).toBe('vtt');
    expect(result.segments).toHaveLength(1);
    expect(result.segments[0]).toEqual({
      speaker: 'Jane Smith',
      text: 'We need to deploy on Tuesday.',
      timestamp: '00:00:01.000'
    });
  });

  test('UTC-003: Identify and Parse Plain Text Format (TXT)', () => {
    const txtContent = `John Doe: We will start now.
Jane Smith: Perfect.`;
    
    const result = parseTranscript(txtContent, 'meet.txt');
    expect(result.format).toBe('txt');
    expect(result.segments).toHaveLength(2);
    expect(result.segments[0].speaker).toBe('John Doe');
    expect(result.segments[0].text).toBe('We will start now.');
    expect(result.segments[1].speaker).toBe('Jane Smith');
    expect(result.segments[1].text).toBe('Perfect.');
  });
});

describe('Information Extraction tests', () => {
  test('UTC-010: Participant Extraction', () => {
    const parsed = {
      fileName: 'test.srt',
      format: 'srt',
      segments: [
        { speaker: 'John Doe', text: 'Hello', timestamp: '00:00:01' },
        { speaker: 'Jane Smith', text: 'Hi', timestamp: '00:00:02' },
        { speaker: 'Unknown', text: 'Welcome', timestamp: '00:00:03' }
      ]
    };
    
    const distilled = extractMeetingData(parsed);
    expect(distilled.participants).toContain('John Doe');
    expect(distilled.participants).toContain('Jane Smith');
    expect(distilled.participants).not.toContain('Unknown');
  });

  test('UTC-011: Decision Extraction (Heuristics)', () => {
    const sentence = "We decided to deploy the service on 2026-09-15.";
    expect(isDecision(sentence)).toBe(true);
    
    const parsed = {
      fileName: 'test.txt',
      format: 'txt',
      segments: [
        { speaker: 'John Doe', text: 'We decided to deploy the service on 2026-09-15.', timestamp: '00:00:00' }
      ]
    };
    
    const distilled = extractMeetingData(parsed);
    expect(distilled.topics[0].decisions).toContain('We decided to deploy the service on 2026-09-15.');
  });

  test('UTC-012: Action Item Extraction (Who, What, When)', () => {
    const participants = ['Bob', 'Alice'];
    const text = "Bob needs to build the docker container by 2026-09-10.";
    
    const action = extractActionItemFromSentence(text, 'Speaker', participants);
    expect(action).not.toBeNull();
    expect(action.assignee).toBe('Bob');
    expect(action.task).toBe('build the docker container');
    expect(action.dueDate).toBe('2026-09-10');
  });
});

describe('Problem and Conflict Flagging tests', () => {
  test('UTC-020: Flag Meeting with No Decisions', () => {
    const parsed = {
      fileName: 'no-decisions.txt',
      format: 'txt',
      segments: [
        { speaker: 'John Doe', text: 'We are discussing the weather today.', timestamp: '00:00:00' }
      ]
    };
    
    const distilled = extractMeetingData(parsed);
    expect(distilled.problems).toContain('Meeting has no decisions made.');
  });

  test('UTC-021: Flag Action Item with No Assignee', () => {
    const parsed = {
      fileName: 'unassigned.txt',
      format: 'txt',
      segments: [
        { speaker: 'John Doe', text: 'We need to set up the test database by Friday.', timestamp: '00:00:00' }
      ]
    };
    
    const distilled = extractMeetingData(parsed, '2026-09-15');
    // It should flag that the action item has no assignee
    const hasUnassignedFlag = distilled.problems.some(p => p.includes('has no assignee'));
    expect(hasUnassignedFlag).toBe(true);
  });

  test('UTC-022: Flag Due Date Exceeding Go-Live Date', () => {
    const parsed = {
      fileName: 'timeline-conflict.txt',
      format: 'txt',
      segments: [
        { speaker: 'John Doe', text: 'Alice will finish the user acceptance tests on 2026-09-20.', timestamp: '00:00:00' }
      ]
    };
    
    const distilled = extractMeetingData(parsed, '2026-09-15');
    const hasTimelineConflictFlag = distilled.problems.some(p => 
      p.includes('after the project go-live date')
    );
    expect(hasTimelineConflictFlag).toBe(true);
  });
});
