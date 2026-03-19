import { getDatabase } from '../database.js';
import { NotFoundError, ValidationError } from '../errors.js';

const VALID_NODE_TYPES = new Set(['http_request', 'delay', 'conditional', 'transform']);

function validateWorkflowPayload(payload) {
  const errors = {};

  if (!payload.name || typeof payload.name !== 'string' || payload.name.trim().length === 0) {
    errors.name = 'Workflow name is required';
  }

  if (payload.nodes !== undefined) {
    if (!Array.isArray(payload.nodes)) {
      errors.nodes = 'Nodes must be an array';
    } else {
      for (const node of payload.nodes) {
        if (!node.id || !node.type || !node.position) {
          errors.nodes = 'Each node must have id, type, and position';
          break;
        }
        if (!VALID_NODE_TYPES.has(node.type)) {
          errors.nodes = `Invalid node type: '${node.type}'`;
          break;
        }
      }
    }
  }

  if (payload.edges !== undefined && !Array.isArray(payload.edges)) {
    errors.edges = 'Edges must be an array';
  }

  if (Object.keys(errors).length > 0) {
    throw new ValidationError('Invalid workflow data', errors);
  }
}

export function listWorkflows() {
  const db = getDatabase();
  const rows = db.prepare(`
    SELECT id, name, description, created_at, updated_at
    FROM workflows
    ORDER BY updated_at DESC
  `).all();

  return rows;
}

export function getWorkflowById(workflowId) {
  const db = getDatabase();
  const row = db.prepare('SELECT * FROM workflows WHERE id = ?').get(workflowId);

  if (!row) {
    throw new NotFoundError('Workflow', workflowId);
  }

  return {
    ...row,
    nodes: JSON.parse(row.nodes),
    edges: JSON.parse(row.edges),
  };
}

export function createWorkflow(payload) {
  validateWorkflowPayload(payload);

  const db = getDatabase();
  const now = new Date().toISOString();
  const workflowId = crypto.randomUUID();

  const workflow = {
    id: workflowId,
    name: payload.name.trim(),
    description: (payload.description || '').trim(),
    nodes: JSON.stringify(payload.nodes || []),
    edges: JSON.stringify(payload.edges || []),
    created_at: now,
    updated_at: now,
  };

  db.prepare(`
    INSERT INTO workflows (id, name, description, nodes, edges, created_at, updated_at)
    VALUES (@id, @name, @description, @nodes, @edges, @created_at, @updated_at)
  `).run(workflow);

  return {
    ...workflow,
    nodes: JSON.parse(workflow.nodes),
    edges: JSON.parse(workflow.edges),
  };
}

export function updateWorkflow(workflowId, payload) {
  const db = getDatabase();
  const existing = db.prepare('SELECT * FROM workflows WHERE id = ?').get(workflowId);

  if (!existing) {
    throw new NotFoundError('Workflow', workflowId);
  }

  const merged = {
    name: payload.name !== undefined ? payload.name : existing.name,
    description: payload.description !== undefined ? payload.description : existing.description,
    nodes: payload.nodes !== undefined ? payload.nodes : JSON.parse(existing.nodes),
    edges: payload.edges !== undefined ? payload.edges : JSON.parse(existing.edges),
  };

  validateWorkflowPayload(merged);

  const now = new Date().toISOString();

  db.prepare(`
    UPDATE workflows
    SET name = ?, description = ?, nodes = ?, edges = ?, updated_at = ?
    WHERE id = ?
  `).run(
    merged.name.trim(),
    (merged.description || '').trim(),
    JSON.stringify(merged.nodes),
    JSON.stringify(merged.edges),
    now,
    workflowId
  );

  return getWorkflowById(workflowId);
}

export function deleteWorkflow(workflowId) {
  const db = getDatabase();
  const existing = db.prepare('SELECT id FROM workflows WHERE id = ?').get(workflowId);

  if (!existing) {
    throw new NotFoundError('Workflow', workflowId);
  }

  db.prepare('DELETE FROM execution_steps WHERE execution_id IN (SELECT id FROM executions WHERE workflow_id = ?)').run(workflowId);
  db.prepare('DELETE FROM executions WHERE workflow_id = ?').run(workflowId);
  db.prepare('DELETE FROM workflows WHERE id = ?').run(workflowId);
}
