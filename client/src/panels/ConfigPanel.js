import workflowStore from '../state/WorkflowStore.js';

const configPanelElement = document.getElementById('config-panel');
const configPanelTitle = document.getElementById('config-panel-title');
const configPanelBody = document.getElementById('config-panel-body');
const closeConfigBtn = document.getElementById('btn-close-config');
const deleteNodeBtn = document.getElementById('btn-delete-node');

let activeNodeId = null;

export function initConfigPanel() {
  workflowStore.on('node:selected', (nodeData) => {
    if (!nodeData) return;
    activeNodeId = nodeData.id;
    renderConfigForm(nodeData);
    configPanelElement.classList.remove('panel--hidden');
  });

  workflowStore.on('node:deselected', () => {
    activeNodeId = null;
    configPanelElement.classList.add('panel--hidden');
  });

  closeConfigBtn.addEventListener('click', () => {
    workflowStore.deselectNode();
  });

  deleteNodeBtn.addEventListener('click', () => {
    if (activeNodeId) {
      workflowStore.removeNode(activeNodeId);
    }
  });
}

function renderConfigForm(nodeData) {
  const typeDef = workflowStore.getNodeTypeDefinition(nodeData.type);
  configPanelTitle.textContent = typeDef ? typeDef.label : nodeData.type;
  configPanelBody.innerHTML = '';

  configPanelBody.appendChild(createTextField('Label', nodeData.label || '', (newLabel) => {
    workflowStore.updateNode(nodeData.id, { label: newLabel });
  }));

  const config = nodeData.config || {};

  switch (nodeData.type) {
    case 'http_request':
      renderHttpRequestConfig(nodeData.id, config);
      break;
    case 'delay':
      renderDelayConfig(nodeData.id, config);
      break;
    case 'conditional':
      renderConditionalConfig(nodeData.id, config);
      break;
    case 'transform':
      renderTransformConfig(nodeData.id, config);
      break;
  }
}

function renderHttpRequestConfig(nodeId, config) {
  configPanelBody.appendChild(createSelectField('Method', config.method || 'GET', ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], (selectedMethod) => {
    updateNodeConfig(nodeId, { method: selectedMethod });
  }));

  configPanelBody.appendChild(createTextField('URL', config.url || '', (newUrl) => {
    updateNodeConfig(nodeId, { url: newUrl });
  }));

  configPanelBody.appendChild(createTextAreaField('Headers (JSON)', JSON.stringify(config.headers || {}, null, 2), (headersJson) => {
    try {
      const parsed = JSON.parse(headersJson);
      updateNodeConfig(nodeId, { headers: parsed });
    } catch (_jsonError) {
      /* user is still typing */
    }
  }));

  configPanelBody.appendChild(createTextAreaField('Body', config.body || '', (newBody) => {
    updateNodeConfig(nodeId, { body: newBody });
  }));
}

function renderDelayConfig(nodeId, config) {
  configPanelBody.appendChild(createTextField('Duration (ms)', String(config.durationMs || 1000), (durationStr) => {
    const parsedDuration = parseInt(durationStr, 10);
    if (!isNaN(parsedDuration) && parsedDuration >= 0) {
      updateNodeConfig(nodeId, { durationMs: parsedDuration });
    }
  }));
}

function renderConditionalConfig(nodeId, config) {
  configPanelBody.appendChild(createTextAreaField(
    'Expression',
    config.expression || '',
    (newExpression) => {
      updateNodeConfig(nodeId, { expression: newExpression });
    },
    'e.g. statusCode === 200'
  ));
}

function renderTransformConfig(nodeId, config) {
  configPanelBody.appendChild(createTextAreaField(
    'Expression',
    config.expression || '',
    (newExpression) => {
      updateNodeConfig(nodeId, { expression: newExpression });
    },
    'e.g. body.map(u => u.name)'
  ));
}

function updateNodeConfig(nodeId, configUpdates) {
  const currentNode = workflowStore.getNodeById(nodeId);
  if (!currentNode) return;
  const mergedConfig = { ...currentNode.config, ...configUpdates };
  workflowStore.updateNode(nodeId, { config: mergedConfig });
}

function createTextField(labelText, initialValue, onChange) {
  const field = document.createElement('div');
  field.classList.add('config-field');

  const label = document.createElement('label');
  label.classList.add('config-label');
  label.textContent = labelText;

  const input = document.createElement('input');
  input.type = 'text';
  input.classList.add('config-input');
  input.value = initialValue;
  input.addEventListener('input', () => onChange(input.value));

  field.appendChild(label);
  field.appendChild(input);
  return field;
}

function createTextAreaField(labelText, initialValue, onChange, placeholder = '') {
  const field = document.createElement('div');
  field.classList.add('config-field');

  const label = document.createElement('label');
  label.classList.add('config-label');
  label.textContent = labelText;

  const textarea = document.createElement('textarea');
  textarea.classList.add('config-textarea');
  textarea.value = initialValue;
  textarea.placeholder = placeholder;
  textarea.rows = 4;
  textarea.addEventListener('input', () => onChange(textarea.value));

  field.appendChild(label);
  field.appendChild(textarea);
  return field;
}

function createSelectField(labelText, initialValue, options, onChange) {
  const field = document.createElement('div');
  field.classList.add('config-field');

  const label = document.createElement('label');
  label.classList.add('config-label');
  label.textContent = labelText;

  const select = document.createElement('select');
  select.classList.add('config-select');

  for (const optionValue of options) {
    const option = document.createElement('option');
    option.value = optionValue;
    option.textContent = optionValue;
    if (optionValue === initialValue) option.selected = true;
    select.appendChild(option);
  }

  select.addEventListener('change', () => onChange(select.value));

  field.appendChild(label);
  field.appendChild(select);
  return field;
}
