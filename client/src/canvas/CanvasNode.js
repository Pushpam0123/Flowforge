import workflowStore from '../state/WorkflowStore.js';

const NODE_TYPE_ICONS = {
  http_request: '🌐',
  delay: '⏱️',
  conditional: '🔀',
  transform: '🔄',
};

const NODE_TYPE_COLORS = {
  http_request: 'var(--color-node-http)',
  delay: 'var(--color-node-delay)',
  conditional: 'var(--color-node-conditional)',
  transform: 'var(--color-node-transform)',
};

export function createCanvasNode(nodeData) {
  const nodeElement = document.createElement('div');
  nodeElement.classList.add('canvas-node');
  nodeElement.dataset.nodeId = nodeData.id;
  nodeElement.style.left = `${nodeData.position.x}px`;
  nodeElement.style.top = `${nodeData.position.y}px`;

  const typeColor = NODE_TYPE_COLORS[nodeData.type] || 'var(--color-border)';

  nodeElement.innerHTML = `
    <div class="node-ports">
      ${nodeData.type !== 'conditional'
        ? '<div class="node-port node-port--input" data-port="input" data-node-id="' + nodeData.id + '"></div>'
        : '<div class="node-port node-port--input" data-port="input" data-node-id="' + nodeData.id + '"></div>'}
      ${nodeData.type === 'conditional'
        ? `<div class="node-port node-port--true" data-port="true" data-node-id="${nodeData.id}" title="True branch"></div>
           <div class="node-port node-port--false" data-port="false" data-node-id="${nodeData.id}" title="False branch"></div>`
        : `<div class="node-port node-port--output" data-port="output" data-node-id="${nodeData.id}"></div>`}
    </div>
    <div class="node-header">
      <span class="node-type-badge" style="background: ${typeColor}">${NODE_TYPE_ICONS[nodeData.type] || '⚙️'}</span>
      <span class="node-label">${escapeHtml(nodeData.label || nodeData.type)}</span>
    </div>
    <div class="node-body">${getNodeSummary(nodeData)}</div>
  `;

  nodeElement.addEventListener('click', (clickEvent) => {
    clickEvent.stopPropagation();
    workflowStore.selectNode(nodeData.id);
  });

  return nodeElement;
}

export function updateCanvasNodeLabel(nodeElement, label) {
  const labelSpan = nodeElement.querySelector('.node-label');
  if (labelSpan) labelSpan.textContent = label;
}

export function updateCanvasNodeSummary(nodeElement, nodeData) {
  const bodyDiv = nodeElement.querySelector('.node-body');
  if (bodyDiv) bodyDiv.textContent = getNodeSummary(nodeData);
}

export function setCanvasNodeStatus(nodeElement, status) {
  nodeElement.classList.remove('canvas-node--running', 'canvas-node--completed', 'canvas-node--failed', 'canvas-node--skipped');
  if (status) {
    nodeElement.classList.add(`canvas-node--${status}`);
  }
}

function getNodeSummary(nodeData) {
  const config = nodeData.config || {};
  switch (nodeData.type) {
    case 'http_request':
      return `${config.method || 'GET'} ${config.url || '—'}`;
    case 'delay':
      return `${config.durationMs || 1000}ms`;
    case 'conditional':
      return config.expression || 'no expression';
    case 'transform':
      return config.expression || 'no expression';
    default:
      return '';
  }
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
