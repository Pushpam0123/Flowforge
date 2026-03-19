import workflowStore from '../state/WorkflowStore.js';
import { saveNewWorkflow, updateExistingWorkflow, fetchWorkflows, fetchWorkflow, deleteWorkflowById, triggerExecution } from '../services/apiClient.js';
import { clearExecutionLog } from './ExecutionPanel.js';

const workflowNameInput = document.getElementById('workflow-name-input');
const btnNew = document.getElementById('btn-new-workflow');
const btnSave = document.getElementById('btn-save-workflow');
const btnExecute = document.getElementById('btn-execute-workflow');
const btnOpenList = document.getElementById('btn-open-workflows');
const modalOverlay = document.getElementById('workflow-list-modal');
const modalBody = document.getElementById('workflow-list-body');
const btnCloseModal = document.getElementById('btn-close-modal');

export function initToolbar() {
  workflowNameInput.value = workflowStore.workflowName;

  workflowNameInput.addEventListener('input', () => {
    workflowStore.setWorkflowName(workflowNameInput.value);
  });

  workflowStore.on('workflow:loaded', () => {
    workflowNameInput.value = workflowStore.workflowName;
  });

  workflowStore.on('workflow:reset', () => {
    workflowNameInput.value = workflowStore.workflowName;
  });

  btnNew.addEventListener('click', () => {
    workflowStore.resetWorkflow();
    clearExecutionLog();
    flashButton(btnNew, 'Created!');
    workflowNameInput.focus();
    workflowNameInput.select();
  });

  btnSave.addEventListener('click', handleSave);
  btnExecute.addEventListener('click', handleExecute);
  btnOpenList.addEventListener('click', handleOpenWorkflowList);
  btnCloseModal.addEventListener('click', closeModal);

  modalOverlay.addEventListener('click', (clickEvent) => {
    if (clickEvent.target === modalOverlay) closeModal();
  });
}

async function handleSave() {
  const workflowData = workflowStore.serializeWorkflow();

  if (!workflowData.name || workflowData.name.trim() === '') {
    workflowData.name = 'Untitled Workflow';
    workflowStore.setWorkflowName(workflowData.name);
    workflowNameInput.value = workflowData.name;
  }

  try {
    if (workflowStore.currentWorkflowId) {
      const { workflow } = await updateExistingWorkflow(workflowStore.currentWorkflowId, workflowData);
      workflowStore.currentWorkflowId = workflow.id;
      workflowStore.isDirty = false;
      flashButton(btnSave, 'Saved!');
    } else {
      const { workflow } = await saveNewWorkflow(workflowData);
      workflowStore.currentWorkflowId = workflow.id;
      workflowStore.isDirty = false;
      flashButton(btnSave, 'Saved!');
    }
  } catch (saveError) {
    flashButton(btnSave, 'Error!', true);
    console.error('Save failed:', saveError);
  }
}

async function handleExecute() {
  if (workflowStore.nodes.length === 0) {
    flashButton(btnExecute, 'No nodes!', true);
    return;
  }

  if (workflowStore.isDirty || !workflowStore.currentWorkflowId) {
    await handleSave();
  }

  if (!workflowStore.currentWorkflowId) return;

  try {
    workflowStore.clearExecutionState();
    await triggerExecution(workflowStore.currentWorkflowId);
  } catch (executeError) {
    flashButton(btnExecute, 'Error!', true);
    console.error('Execution failed:', executeError);
  }
}

async function handleOpenWorkflowList() {
  modalBody.innerHTML = '<div class="empty-state">Loading...</div>';
  openModal();

  try {
    const { workflows } = await fetchWorkflows();

    if (workflows.length === 0) {
      modalBody.innerHTML = '<div class="empty-state">No saved workflows yet. Create one!</div>';
      return;
    }

    modalBody.innerHTML = '';
    for (const workflowSummary of workflows) {
      const listItem = document.createElement('div');
      listItem.classList.add('workflow-list-item');

      const updatedDate = new Date(workflowSummary.updated_at).toLocaleDateString('en-US', {
        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
      });

      listItem.innerHTML = `
        <div class="workflow-list-item-info">
          <span class="workflow-list-item-name">${escapeHtml(workflowSummary.name)}</span>
          <span class="workflow-list-item-date">Updated ${updatedDate}</span>
        </div>
        <div class="workflow-list-item-actions">
          <button class="workflow-list-delete-btn" data-delete-id="${workflowSummary.id}">Delete</button>
        </div>
      `;

      listItem.addEventListener('click', async (clickEvent) => {
        if (clickEvent.target.closest('.workflow-list-delete-btn')) return;
        await loadWorkflow(workflowSummary.id);
        closeModal();
      });

      const deleteBtn = listItem.querySelector('.workflow-list-delete-btn');
      deleteBtn.addEventListener('click', async (deleteEvent) => {
        deleteEvent.stopPropagation();
        await deleteWorkflowById(workflowSummary.id);
        listItem.remove();
        if (workflowStore.currentWorkflowId === workflowSummary.id) {
          workflowStore.resetWorkflow();
        }
        if (modalBody.children.length === 0) {
          modalBody.innerHTML = '<div class="empty-state">No saved workflows yet. Create one!</div>';
        }
      });

      modalBody.appendChild(listItem);
    }
  } catch (fetchError) {
    modalBody.innerHTML = `<div class="empty-state">Failed to load workflows: ${fetchError.message}</div>`;
  }
}

async function loadWorkflow(workflowId) {
  try {
    const { workflow } = await fetchWorkflow(workflowId);
    workflowStore.loadWorkflow(workflow);
    clearExecutionLog();
  } catch (loadError) {
    console.error('Failed to load workflow:', loadError);
  }
}

function openModal() {
  modalOverlay.classList.remove('modal--hidden');
}

function closeModal() {
  modalOverlay.classList.add('modal--hidden');
}

function flashButton(buttonElement, message, isError = false) {
  const originalHtml = buttonElement.innerHTML;
  buttonElement.innerHTML = `<span>${message}</span>`;
  if (isError) buttonElement.style.borderColor = 'var(--color-danger)';

  setTimeout(() => {
    buttonElement.innerHTML = originalHtml;
    buttonElement.style.borderColor = '';
  }, 1500);
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
