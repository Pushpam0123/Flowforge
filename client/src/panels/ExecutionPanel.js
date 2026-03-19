import wsClient from '../services/websocketClient.js';
import workflowStore from '../state/WorkflowStore.js';

const executionPanel = document.getElementById('execution-panel');
const executionLog = document.getElementById('execution-log');
const toggleBtn = document.getElementById('btn-toggle-execution');
const panelHeader = document.getElementById('execution-panel-header');

export function initExecutionPanel() {
  panelHeader.addEventListener('click', () => {
    executionPanel.classList.toggle('panel--collapsed');
  });

  wsClient.on('execution:started', (messageData) => {
    expandPanel();
    workflowStore.clearExecutionState();
    appendLogEntry('info', `Workflow execution started (${messageData.executionId.slice(0, 8)})`);
  });

  wsClient.on('step:started', (messageData) => {
    workflowStore.setNodeExecutionStatus(messageData.nodeId, 'running');
    appendLogEntry('started', `▶ Running: ${messageData.nodeLabel || messageData.nodeId}`);
  });

  wsClient.on('step:completed', (messageData) => {
    workflowStore.setNodeExecutionStatus(messageData.nodeId, 'completed');
    const outputPreview = messageData.output ? truncateJson(JSON.stringify(messageData.output)) : '—';
    appendLogEntry('completed', `✓ Completed: ${messageData.nodeId.slice(0, 8)} → ${outputPreview}`);
  });

  wsClient.on('step:failed', (messageData) => {
    workflowStore.setNodeExecutionStatus(messageData.nodeId, 'failed');
    appendLogEntry('failed', `✗ Failed: ${messageData.nodeId.slice(0, 8)} — ${messageData.error}`);
  });

  wsClient.on('step:skipped', (messageData) => {
    workflowStore.setNodeExecutionStatus(messageData.nodeId, 'skipped');
    appendLogEntry('skipped', `⊘ Skipped: ${messageData.nodeId.slice(0, 8)} — ${messageData.reason}`);
  });

  wsClient.on('execution:completed', () => {
    appendLogEntry('completed', '✓ Workflow execution completed successfully');
  });

  wsClient.on('execution:failed', () => {
    appendLogEntry('failed', '✗ Workflow execution failed');
  });
}

function expandPanel() {
  executionPanel.classList.remove('panel--collapsed');
}

function appendLogEntry(level, message) {
  const entry = document.createElement('div');
  entry.classList.add('log-entry', `log-entry--${level}`);

  const timestamp = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });

  entry.innerHTML = `
    <span class="log-timestamp">${timestamp}</span>
    <span class="log-status-dot log-status-dot--${level}"></span>
    <span class="log-message">${escapeHtml(message)}</span>
  `;

  executionLog.appendChild(entry);
  executionLog.scrollTop = executionLog.scrollHeight;
}

export function clearExecutionLog() {
  executionLog.innerHTML = '';
}

function truncateJson(jsonString) {
  return jsonString.length > 80 ? jsonString.slice(0, 80) + '…' : jsonString;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
