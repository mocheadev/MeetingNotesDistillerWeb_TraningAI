// Frontend application state
let fileQueue = [];
let processedMeetings = [];

// DOM Elements
const dropzone = document.getElementById('dropzone');
const fileInput = document.getElementById('fileInput');
const fileList = document.getElementById('fileList');
const queueContainer = document.getElementById('queueContainer');
const processBtn = document.getElementById('processBtn');
const clearQueueBtn = document.getElementById('clearQueue');
const goLiveDateInput = document.getElementById('goLiveDate');
const extractionModeSelect = document.getElementById('extractionMode');
const apiKeyContainer = document.getElementById('apiKeyContainer');
const apiKeyInput = document.getElementById('apiKey');
const toggleApiKeyBtn = document.getElementById('toggleApiKey');

const welcomeContainer = document.getElementById('welcomeContainer');
const loader = document.getElementById('loader');
const dashboard = document.getElementById('dashboard');
const downloadBtn = document.getElementById('downloadBtn');

const problemsList = document.getElementById('problemsList');
const summariesContainer = document.getElementById('summariesContainer');
const actionBoard = document.getElementById('actionBoard');

// Local storage handling for Gemini API key
const LOCAL_STORAGE_KEY = 'gemini_distiller_api_key';
const savedKey = localStorage.getItem(LOCAL_STORAGE_KEY);
if (savedKey) {
  apiKeyInput.value = savedKey;
}

// ----------------------------------------------------------------
// Event Listeners
// ----------------------------------------------------------------

// Show/hide API key container based on engine selection
extractionModeSelect.addEventListener('change', () => {
  if (extractionModeSelect.value === 'llm') {
    apiKeyContainer.classList.remove('hidden');
  } else {
    apiKeyContainer.classList.add('hidden');
  }
});

// Toggle API Key visibility
toggleApiKeyBtn.addEventListener('click', () => {
  const icon = toggleApiKeyBtn.querySelector('i');
  if (apiKeyInput.type === 'password') {
    apiKeyInput.type = 'text';
    icon.classList.remove('fa-eye');
    icon.classList.add('fa-eye-slash');
  } else {
    apiKeyInput.type = 'password';
    icon.classList.remove('fa-eye-slash');
    icon.classList.add('fa-eye');
  }
});

// Save API key on input change
apiKeyInput.addEventListener('change', () => {
  localStorage.setItem(LOCAL_STORAGE_KEY, apiKeyInput.value.trim());
});

// Dropzone interactions
dropzone.addEventListener('click', () => fileInput.click());
dropzone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropzone.classList.add('border-indigo-500', 'bg-indigo-50');
});
dropzone.addEventListener('dragleave', () => {
  dropzone.classList.remove('border-indigo-500', 'bg-indigo-50');
});
dropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropzone.classList.remove('border-indigo-500', 'bg-indigo-50');
  if (e.dataTransfer.files) {
    addFilesToQueue(e.dataTransfer.files);
  }
});

fileInput.addEventListener('change', () => {
  if (fileInput.files) {
    addFilesToQueue(fileInput.files);
  }
});

clearQueueBtn.addEventListener('click', () => {
  fileQueue = [];
  updateQueueUI();
});

processBtn.addEventListener('click', processTranscripts);
downloadBtn.addEventListener('click', downloadWordReport);

// ----------------------------------------------------------------
// Queue Handling
// ----------------------------------------------------------------

function addFilesToQueue(filesList) {
  for (let i = 0; i < filesList.length; i++) {
    const file = filesList[i];
    // Avoid duplicates in name
    if (!fileQueue.some(f => f.name === file.name)) {
      fileQueue.push(file);
    }
  }
  updateQueueUI();
}

function removeFileFromQueue(index) {
  fileQueue.splice(index, 1);
  updateQueueUI();
}

function updateQueueUI() {
  fileList.innerHTML = '';
  if (fileQueue.length === 0) {
    queueContainer.classList.add('hidden');
    processBtn.disabled = true;
    return;
  }

  queueContainer.classList.remove('hidden');
  processBtn.disabled = false;

  fileQueue.forEach((file, index) => {
    const li = document.createElement('li');
    li.className = 'flex items-center justify-between bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg text-xs';
    
    // Icon selection
    let iconClass = 'fa-file-lines text-slate-400';
    if (file.name.endsWith('.vtt')) iconClass = 'fa-file-audio text-blue-500';
    if (file.name.endsWith('.srt')) iconClass = 'fa-file-video text-violet-500';

    li.innerHTML = `
      <div class="flex items-center space-x-2 truncate">
        <i class="fa-solid ${iconClass}"></i>
        <span class="font-medium text-slate-700 truncate" title="${file.name}">${file.name}</span>
        <span class="text-slate-400">(${(file.size / 1024).toFixed(1)} KB)</span>
      </div>
      <button type="button" class="text-slate-400 hover:text-rose-600 transition-colors ml-2">
        <i class="fa-solid fa-trash-can"></i>
      </button>
    `;
    
    li.querySelector('button').addEventListener('click', () => removeFileFromQueue(index));
    fileList.appendChild(li);
  });
}

// ----------------------------------------------------------------
// Quick Load Samples helper
// ----------------------------------------------------------------

async function loadSample(sampleName) {
  try {
    const response = await fetch(`/samples/${sampleName}`);
    if (!response.ok) throw new Error('Sample file not found');
    const text = await response.text();
    
    // Convert text string to File object
    const blob = new Blob([text], { type: 'text/plain' });
    const file = new File([blob], sampleName, { type: 'text/plain' });
    
    addFilesToQueue([file]);
  } catch (error) {
    alert(`Failed to load sample: ${error.message}`);
  }
}

// ----------------------------------------------------------------
// Processing & Distillation REST logic
// ----------------------------------------------------------------

async function processTranscripts() {
  if (fileQueue.length === 0) return;

  // Show loader, hide welcome & dashboard
  welcomeContainer.classList.add('hidden');
  loader.classList.remove('hidden');
  dashboard.classList.add('hidden');

  const formData = new FormData();
  fileQueue.forEach(file => {
    formData.append('transcripts', file);
  });

  formData.append('goLiveDate', goLiveDateInput.value);
  if (extractionModeSelect.value === 'llm') {
    formData.append('apiKey', apiKeyInput.value.trim());
  }

  try {
    const response = await fetch('/api/upload-process', {
      method: 'POST',
      body: formData
    });

    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.error || 'Server processing error');
    }

    const data = await response.json();
    processedMeetings = data.meetings;

    renderDashboard(processedMeetings);
  } catch (error) {
    alert(`Error: ${error.message}`);
    // Revert back to screen states
    loader.classList.add('hidden');
    if (processedMeetings.length > 0) {
      dashboard.classList.remove('hidden');
    } else {
      welcomeContainer.classList.remove('hidden');
    }
  }
}

// ----------------------------------------------------------------
// Dashboard UI Rendering
// ----------------------------------------------------------------

function renderDashboard(meetings) {
  loader.classList.add('hidden');
  dashboard.classList.remove('hidden');

  // 1. Render problems list
  problemsList.innerHTML = '';
  let allProblems = [];
  meetings.forEach(m => {
    m.problems.forEach(p => {
      allProblems.push({ text: p, file: m.fileName });
    });
  });

  if (allProblems.length === 0) {
    problemsList.innerHTML = `
      <div class="bg-emerald-50 text-emerald-800 p-4 rounded-xl border border-emerald-200 text-sm flex items-center space-x-2">
        <i class="fa-solid fa-circle-check text-base text-emerald-600"></i>
        <span class="font-medium">All clear! No due date conflicts or missing details found.</span>
      </div>
    `;
  } else {
    allProblems.forEach(prob => {
      const alertDiv = document.createElement('div');
      alertDiv.className = 'bg-rose-50 text-rose-800 p-3 rounded-xl border border-rose-200 text-xs flex items-start space-x-2.5';
      alertDiv.innerHTML = `
        <i class="fa-solid fa-triangle-exclamation mt-0.5 text-sm text-rose-500"></i>
        <div>
          <span class="font-bold text-slate-700 bg-rose-100 px-1.5 py-0.5 rounded text-[10px] uppercase mr-1">${prob.file}</span>
          <span>${prob.text}</span>
        </div>
      `;
      problemsList.appendChild(alertDiv);
    });
  }

  // 2. Render summaries container
  summariesContainer.innerHTML = '';
  meetings.forEach((m, mIdx) => {
    const mCard = document.createElement('div');
    mCard.className = 'border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50';

    let topicsHtml = '';
    m.topics.forEach(topic => {
      let decisionsHtml = '';
      if (topic.decisions && topic.decisions.length > 0) {
        decisionsHtml = `
          <div class="mt-2">
            <span class="text-xs font-bold text-slate-600 block">Decisions Made:</span>
            <ul class="list-disc pl-4 text-xs text-slate-600 space-y-0.5 mt-1">
              ${topic.decisions.map(d => `<li>${d}</li>`).join('')}
            </ul>
          </div>
        `;
      }

      topicsHtml += `
        <div class="border-t border-slate-200 pt-3 mt-3 first:border-0 first:pt-0 first:mt-0">
          <h4 class="text-sm font-semibold text-slate-900 flex items-center space-x-1.5">
            <i class="fa-solid fa-tag text-indigo-400"></i>
            <span>${topic.name}</span>
          </h4>
          <p class="text-xs text-slate-500 mt-1 leading-relaxed">${topic.summary}</p>
          ${decisionsHtml}
        </div>
      `;
    });

    mCard.innerHTML = `
      <div class="flex justify-between items-start border-b border-slate-200 pb-3">
        <div>
          <h3 class="text-sm font-bold text-slate-950 flex items-center space-x-1.5">
            <i class="fa-solid fa-file-invoice text-indigo-500"></i>
            <span>${m.fileName}</span>
          </h3>
          <p class="text-xs text-slate-400 mt-0.5">Participants: ${m.participants.join(', ') || 'None'}</p>
        </div>
        <span class="text-xs bg-slate-200 text-slate-700 font-semibold px-2 py-0.5 rounded">Go-Live: ${m.goLiveDate}</span>
      </div>
      <div class="space-y-4 pt-2">
        ${topicsHtml}
      </div>
    `;
    summariesContainer.appendChild(mCard);
  });

  // 3. Render action items board (grouped by assignee)
  actionBoard.innerHTML = '';
  const groupedActions = {};
  meetings.forEach(m => {
    m.topics.forEach(t => {
      t.actionItems.forEach(ai => {
        const assignee = ai.assignee || 'Unassigned';
        if (!groupedActions[assignee]) {
          groupedActions[assignee] = [];
        }
        groupedActions[assignee].push({ ...ai, file: m.fileName, topic: t.name, goLive: m.goLiveDate });
      });
    });
  });

  const assignees = Object.keys(groupedActions);
  if (assignees.length === 0) {
    actionBoard.innerHTML = `
      <div class="md:col-span-2 text-center text-xs text-slate-400 py-8 bg-slate-100 rounded-xl">
        No action items found in transcripts.
      </div>
    `;
    return;
  }

  assignees.forEach(assignee => {
    const col = document.createElement('div');
    col.className = 'bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-3';
    
    let isUnassigned = assignee === 'Unassigned';
    
    col.innerHTML = `
      <div class="flex justify-between items-center border-b border-slate-200 pb-2">
        <span class="text-sm font-bold ${isUnassigned ? 'text-amber-600' : 'text-slate-800'} flex items-center space-x-1.5">
          <i class="fa-solid ${isUnassigned ? 'fa-user-slash' : 'fa-user-check'}"></i>
          <span>${assignee}</span>
        </span>
        <span class="text-xs bg-slate-200 text-slate-600 font-bold px-1.5 py-0.5 rounded-full">${groupedActions[assignee].length} Tasks</span>
      </div>
      <ul class="space-y-2">
        ${groupedActions[assignee].map(act => {
          let dateClass = 'text-slate-500';
          let borderClass = 'border-slate-200 bg-white';
          
          if (act.dueDate && act.goLive) {
            const due = new Date(act.dueDate).getTime();
            const goLive = new Date(act.goLive).getTime();
            if (!isNaN(due) && !isNaN(goLive) && due > goLive) {
              dateClass = 'text-rose-600 font-bold';
              borderClass = 'border-rose-300 bg-rose-50/50';
            }
          }
          if (isUnassigned) {
            borderClass = 'border-amber-300 bg-amber-50/50';
          }

          return `
            <li class="border ${borderClass} p-3 rounded-lg text-xs space-y-1.5 shadow-sm">
              <p class="font-medium text-slate-800 leading-normal">${act.task}</p>
              <div class="flex items-center justify-between text-[10px]">
                <span class="text-slate-400 truncate max-w-[120px]" title="${act.file}">${act.file}</span>
                <span class="${dateClass} flex items-center space-x-1">
                  <i class="fa-solid fa-calendar-day text-[10px]"></i>
                  <span>${act.dueDate || 'No Date'}</span>
                </span>
              </div>
            </li>
          `;
        }).join('')}
      </ul>
    `;
    actionBoard.appendChild(col);
  });
}

// ----------------------------------------------------------------
// Export / Word exporter download trigger
// ----------------------------------------------------------------

async function downloadWordReport() {
  if (processedMeetings.length === 0) return;

  try {
    const response = await fetch('/api/export-docx', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ meetings: processedMeetings })
    });

    if (!response.ok) throw new Error('Failed to generate report');

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Meeting_Notes_Distilled_Report.docx';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  } catch (error) {
    alert(`Export failed: ${error.message}`);
  }
}
