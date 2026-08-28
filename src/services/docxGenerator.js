const { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, BorderStyle } = require('docx');

/**
 * Programmatically generates a formatted Word Document from distilled meeting notes.
 * @param {Array<object>} meetingsData - Distilled data for all processed meetings
 * @returns {Promise<Buffer>} - Buffer of the generated docx file
 */
async function generateDocxReport(meetingsData) {
  const children = [];

  // 1. Document Title
  children.push(
    new Paragraph({
      text: 'Meeting Notes Distiller Report',
      heading: HeadingLevel.TITLE,
      spacing: { after: 300 }
    }),
    new Paragraph({
      children: [
        new TextRun({ text: 'Generated on: ', bold: true }),
        new TextRun({ text: new Date().toLocaleDateString() }),
      ],
      spacing: { after: 600 }
    })
  );

  // 2. Overview of Meetings
  children.push(
    new Paragraph({
      text: '1. Meeting Summaries',
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 400, after: 200 }
    })
  );

  meetingsData.forEach((meeting, idx) => {
    children.push(
      new Paragraph({
        text: `Meeting ${idx + 1}: ${meeting.fileName}`,
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 150 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: 'Go-Live Date: ', bold: true }),
          new TextRun({ text: meeting.goLiveDate || 'Not specified' }),
        ]
      }),
      new Paragraph({
        children: [
          new TextRun({ text: 'Participants: ', bold: true }),
          new TextRun({ text: meeting.participants.join(', ') || 'None identified' }),
        ],
        spacing: { after: 200 }
      })
    );

    // Topics under this meeting
    meeting.topics.forEach(topic => {
      children.push(
        new Paragraph({
          text: `Topic: ${topic.name}`,
          heading: HeadingLevel.HEADING_3,
          spacing: { before: 150, after: 100 }
        }),
        new Paragraph({
          children: [
            new TextRun({ text: 'Summary: ', bold: true }),
            new TextRun({ text: topic.summary }),
          ],
          spacing: { after: 100 }
        })
      );

      // Decisions
      if (topic.decisions && topic.decisions.length > 0) {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: 'Decisions:', bold: true })]
          })
        );
        topic.decisions.forEach(dec => {
          children.push(
            new Paragraph({
              text: `• ${dec}`,
              bullet: { level: 0 }
            })
          );
        });
      }

      // Topic Action Items
      if (topic.actionItems && topic.actionItems.length > 0) {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: 'Action Items:', bold: true })],
            spacing: { before: 100 }
          })
        );
        topic.actionItems.forEach(ai => {
          children.push(
            new Paragraph({
              text: `• [${ai.assignee}] ${ai.task}${ai.dueDate ? ` (Due: ${ai.dueDate})` : ''}`,
              bullet: { level: 0 }
            })
          );
        });
      }
    });

    children.push(new Paragraph({ text: '', spacing: { after: 300 } }));
  });

  // 3. Action Items Board (Grouped by Assignee)
  children.push(
    new Paragraph({
      text: '2. Action Items Board (Grouped by Assignee)',
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 400, after: 200 }
    })
  );

  // Group items by assignee
  const groupedActions = {};
  meetingsData.forEach(meeting => {
    meeting.topics.forEach(topic => {
      topic.actionItems.forEach(ai => {
        const assignee = ai.assignee || 'Unassigned';
        if (!groupedActions[assignee]) {
          groupedActions[assignee] = [];
        }
        groupedActions[assignee].push({
          task: ai.task,
          dueDate: ai.dueDate || 'No due date',
          meeting: meeting.fileName,
          topic: topic.name
        });
      });
    });
  });

  const assignees = Object.keys(groupedActions);
  if (assignees.length === 0) {
    children.push(new Paragraph({ text: 'No action items identified in any meeting.' }));
  } else {
    // Generate tables for each assignee
    assignees.forEach(assignee => {
      children.push(
        new Paragraph({
          text: `Assignee: ${assignee}`,
          heading: HeadingLevel.HEADING_3,
          spacing: { before: 200, after: 100 }
        })
      );

      // Create a table for this assignee's tasks
      const tableRows = [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 4000, type: WidthType.DXA },
              children: [new Paragraph({ children: [new TextRun({ text: 'Task Description', bold: true })] })]
            }),
            new TableCell({
              width: { size: 1500, type: WidthType.DXA },
              children: [new Paragraph({ children: [new TextRun({ text: 'Due Date', bold: true })] })]
            }),
            new TableCell({
              width: { size: 3500, type: WidthType.DXA },
              children: [new Paragraph({ children: [new TextRun({ text: 'Source Meeting & Topic', bold: true })] })]
            })
          ]
        })
      ];

      groupedActions[assignee].forEach(act => {
        tableRows.push(
          new TableRow({
            children: [
              new TableCell({ children: [new Paragraph({ text: act.task })] }),
              new TableCell({ children: [new Paragraph({ text: act.dueDate })] }),
              new TableCell({ children: [new Paragraph({ text: `${act.meeting} > ${act.topic}` })] })
            ]
          })
        );
      });

      children.push(
        new Table({
          rows: tableRows,
          width: { size: 9000, type: WidthType.DXA },
          borders: {
            top: { style: BorderStyle.SINGLE, size: 6, color: 'CCCCCC' },
            bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CCCCCC' },
            left: { style: BorderStyle.SINGLE, size: 6, color: 'CCCCCC' },
            right: { style: BorderStyle.SINGLE, size: 6, color: 'CCCCCC' }
          }
        }),
        new Paragraph({ text: '', spacing: { after: 200 } })
      );
    });
  }

  // 4. Inconsistencies & Flags
  children.push(
    new Paragraph({
      text: '3. Flagged Inconsistencies and Timeline Conflicts',
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 400, after: 200 }
    })
  );

  let totalProblems = [];
  meetingsData.forEach(meeting => {
    meeting.problems.forEach(prob => {
      totalProblems.push(`[${meeting.fileName}] ${prob}`);
    });
  });

  if (totalProblems.length === 0) {
    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: '✓ No inconsistencies or conflicts identified. All action items are properly assigned and align with target timelines.',
            color: '2E7D32'
          })
        ]
      })
    );
  } else {
    totalProblems.forEach(prob => {
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: '⚠ ', color: 'C62828', bold: true }),
            new TextRun({ text: prob, color: 'C62828' })
          ]
        })
      );
    });
  }

  const doc = new Document({
    sections: [
      {
        properties: {},
        children: children
      }
    ]
  });

  return await Packer.toBuffer(doc);
}

module.exports = {
  generateDocxReport
};
