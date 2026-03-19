const BASE_URL = '/api';

async function request(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const config = {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  };

  if (config.body && typeof config.body === 'object') {
    config.body = JSON.stringify(config.body);
  }

  const response = await fetch(url, config);

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    const errorMessage = errorBody.error || `Request failed: ${response.status}`;
    throw new Error(errorMessage);
  }

  return response.json();
}

export function fetchWorkflows() {
  return request('/workflows');
}

export function fetchWorkflow(workflowId) {
  return request(`/workflows/${workflowId}`);
}

export function saveNewWorkflow(workflowData) {
  return request('/workflows', {
    method: 'POST',
    body: workflowData,
  });
}

export function updateExistingWorkflow(workflowId, workflowData) {
  return request(`/workflows/${workflowId}`, {
    method: 'PUT',
    body: workflowData,
  });
}

export function deleteWorkflowById(workflowId) {
  return request(`/workflows/${workflowId}`, {
    method: 'DELETE',
  });
}

export function triggerExecution(workflowId) {
  return request(`/workflows/${workflowId}/execute`, {
    method: 'POST',
  });
}

export function fetchExecutions(workflowId) {
  const query = workflowId ? `?workflow_id=${workflowId}` : '';
  return request(`/executions${query}`);
}

export function fetchExecution(executionId) {
  return request(`/executions/${executionId}`);
}
