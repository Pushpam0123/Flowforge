// Refactored: added NotFoundError, added .catch() on async execution, removed unused parameter
import { getDatabase } from '../database.js';
import { getExecutor } from '../executors/index.js';
import { getWorkflowById } from './workflowService.js';
import { broadcast } from '../websocket.js';
import { NotFoundError } from '../errors.js';

export function listExecutions(workflowId) {
  const db = getDatabase();

  let query = 'SELECT * FROM executions';
  const params = [];

  if (workflowId) {
    query += ' WHERE workflow_id = ?';
    params.push(workflowId);
  }

  query += ' ORDER BY started_at DESC';
  return db.prepare(query).all(...params);
}

export function getExecutionById(executionId) {
  const db = getDatabase();
  const execution = db.prepare('SELECT * FROM executions WHERE id = ?').get(executionId);

  if (!execution) {
    throw new NotFoundError('Execution', executionId);
  }

  const steps = db.prepare(
    'SELECT * FROM execution_steps WHERE execution_id = ? ORDER BY started_at ASC'
  ).all(executionId);

  return {
    ...execution,
    steps: steps.map(deserializeStepData),
  };
}

export async function executeWorkflow(workflowId) {
  const workflow = getWorkflowById(workflowId);
  const { nodes, edges } = workflow;

  if (nodes.length === 0) {
    throw new Error('Cannot execute a workflow with no nodes');
  }

  const db = getDatabase();
  const executionId = crypto.randomUUID();
  const startedAt = new Date().toISOString();

  db.prepare(`
    INSERT INTO executions (id, workflow_id, status, started_at)
    VALUES (?, ?, 'running', ?)
  `).run(executionId, workflowId, startedAt);

  const sortedNodes = topologicalSort(nodes, edges);

  for (const node of sortedNodes) {
    db.prepare(`
      INSERT INTO execution_steps (id, execution_id, node_id, node_type, node_label, status)
      VALUES (?, ?, ?, ?, ?, 'pending')
    `).run(crypto.randomUUID(), executionId, node.id, node.type, node.label || node.type);
  }

  broadcast({
    event: 'execution:started',
    executionId,
    workflowId,
  });

  runExecutionAsync(executionId, sortedNodes, edges, db).catch((asyncError) => {
    console.error('Unhandled execution error:', asyncError);
    db.prepare('UPDATE executions SET status = ?, finished_at = ? WHERE id = ?')
      .run('failed', new Date().toISOString(), executionId);
    broadcast({ event: 'execution:failed', executionId, error: asyncError.message });
  });

  return { id: executionId, workflow_id: workflowId, status: 'running', started_at: startedAt };
}

async function runExecutionAsync(executionId, sortedNodes, edges, db) {
  const nodeOutputs = {};
  let executionFailed = false;

  for (const node of sortedNodes) {
    const step = db.prepare(
      'SELECT * FROM execution_steps WHERE execution_id = ? AND node_id = ?'
    ).get(executionId, node.id);

    if (executionFailed) {
      markStepSkipped(db, step.id, 'Previous step failed');
      broadcast({ event: 'step:skipped', executionId, stepId: step.id, nodeId: node.id, reason: 'Previous step failed' });
      continue;
    }

    const inputData = buildNodeInput(node.id, edges, nodeOutputs);

    if (node.type === 'conditional') {
      const skipReason = shouldSkipConditionalBranch(node, edges, nodeOutputs);
      if (skipReason) {
        markStepSkipped(db, step.id, skipReason);
        broadcast({ event: 'step:skipped', executionId, stepId: step.id, nodeId: node.id, reason: skipReason });
        continue;
      }
    }

    markStepRunning(db, step.id, inputData);
    broadcast({
      event: 'step:started',
      executionId,
      stepId: step.id,
      nodeId: node.id,
      nodeLabel: node.label || node.type,
    });

    try {
      const executor = getExecutor(node.type);
      const outputData = await executor(node.config || {}, inputData);
      nodeOutputs[node.id] = outputData;

      markStepCompleted(db, step.id, outputData);
      broadcast({
        event: 'step:completed',
        executionId,
        stepId: step.id,
        nodeId: node.id,
        output: outputData,
      });

      if (node.type === 'conditional') {
        markSkippedBranch(db, executionId, node, edges, outputData, nodeOutputs);
      }
    } catch (executorError) {
      markStepFailed(db, step.id, executorError.message);
      broadcast({
        event: 'step:failed',
        executionId,
        stepId: step.id,
        nodeId: node.id,
        error: executorError.message,
      });
      executionFailed = true;
    }
  }

  const finalStatus = executionFailed ? 'failed' : 'completed';
  db.prepare('UPDATE executions SET status = ?, finished_at = ? WHERE id = ?')
    .run(finalStatus, new Date().toISOString(), executionId);

  broadcast({
    event: executionFailed ? 'execution:failed' : 'execution:completed',
    executionId,
    status: finalStatus,
  });
}

function topologicalSort(nodes, edges) {
  const nodeMap = new Map(nodes.map((node) => [node.id, node]));
  const inDegree = new Map(nodes.map((node) => [node.id, 0]));
  const adjacencyList = new Map(nodes.map((node) => [node.id, []]));

  for (const edge of edges) {
    if (adjacencyList.has(edge.source) && inDegree.has(edge.target)) {
      adjacencyList.get(edge.source).push(edge.target);
      inDegree.set(edge.target, inDegree.get(edge.target) + 1);
    }
  }

  const queue = [];
  for (const [nodeId, degree] of inDegree) {
    if (degree === 0) queue.push(nodeId);
  }

  const sorted = [];
  while (queue.length > 0) {
    const currentId = queue.shift();
    sorted.push(nodeMap.get(currentId));

    for (const neighborId of adjacencyList.get(currentId) || []) {
      const newDegree = inDegree.get(neighborId) - 1;
      inDegree.set(neighborId, newDegree);
      if (newDegree === 0) queue.push(neighborId);
    }
  }

  if (sorted.length !== nodes.length) {
    throw new Error('Workflow contains a cycle — cannot execute');
  }

  return sorted;
}

function buildNodeInput(nodeId, edges, nodeOutputs) {
  const incomingEdges = edges.filter((edge) => edge.target === nodeId);

  if (incomingEdges.length === 0) return {};
  if (incomingEdges.length === 1) return nodeOutputs[incomingEdges[0].source] || {};

  const mergedInput = {};
  for (const edge of incomingEdges) {
    const sourceOutput = nodeOutputs[edge.source];
    if (sourceOutput && typeof sourceOutput === 'object') {
      Object.assign(mergedInput, sourceOutput);
    }
  }
  return mergedInput;
}

function shouldSkipConditionalBranch(node, edges, nodeOutputs) {
  const incomingEdges = edges.filter((edge) => edge.target === node.id);
  for (const edge of incomingEdges) {
    const sourceNode = edge.source;
    if (nodeOutputs[sourceNode] === undefined) {
      return 'Input node was skipped';
    }
  }
  return null;
}

function markSkippedBranch(db, executionId, conditionalNode, edges, outputData, nodeOutputs) {
  const skippedBranch = outputData.branch === 'true' ? 'false' : 'true';
  const outgoingEdges = edges.filter((edge) => edge.source === conditionalNode.id);

  for (const edge of outgoingEdges) {
    if (edge.label === skippedBranch || edge.sourcePort === skippedBranch) {
      const descendantIds = collectDescendants(edge.target, edges, new Set());
      for (const descendantId of descendantIds) {
        nodeOutputs[descendantId] = undefined;
        const step = db.prepare(
          'SELECT id, status FROM execution_steps WHERE execution_id = ? AND node_id = ?'
        ).get(executionId, descendantId);

        if (step && step.status === 'pending') {
          markStepSkipped(db, step.id, `Conditional branch '${skippedBranch}' — skipped`);
          broadcast({ event: 'step:skipped', executionId, stepId: step.id, nodeId: descendantId, reason: `Branch '${skippedBranch}' not taken` });
        }
      }
    }
  }
}

function collectDescendants(nodeId, edges, visited) {
  if (visited.has(nodeId)) return visited;
  visited.add(nodeId);

  const outgoing = edges.filter((edge) => edge.source === nodeId);
  for (const edge of outgoing) {
    collectDescendants(edge.target, edges, visited);
  }

  return visited;
}

function markStepRunning(db, stepId, inputData) {
  db.prepare(
    'UPDATE execution_steps SET status = ?, input = ?, started_at = ? WHERE id = ?'
  ).run('running', JSON.stringify(inputData), new Date().toISOString(), stepId);
}

function markStepCompleted(db, stepId, outputData) {
  db.prepare(
    'UPDATE execution_steps SET status = ?, output = ?, finished_at = ? WHERE id = ?'
  ).run('completed', JSON.stringify(outputData), new Date().toISOString(), stepId);
}

function markStepFailed(db, stepId, errorMessage) {
  db.prepare(
    'UPDATE execution_steps SET status = ?, error = ?, finished_at = ? WHERE id = ?'
  ).run('failed', errorMessage, new Date().toISOString(), stepId);
}

function markStepSkipped(db, stepId, reason) {
  db.prepare(
    'UPDATE execution_steps SET status = ?, error = ?, finished_at = ? WHERE id = ?'
  ).run('skipped', reason, new Date().toISOString(), stepId);
}

function deserializeStepData(step) {
  return {
    ...step,
    input: step.input ? JSON.parse(step.input) : null,
    output: step.output ? JSON.parse(step.output) : null,
  };
}
