import { Router } from 'express';
import { executeWorkflow, listExecutions, getExecutionById } from '../services/executionEngine.js';

const executionRouter = Router();

executionRouter.post('/workflows/:id/execute', async (req, res, next) => {
  try {
    const execution = await executeWorkflow(req.params.id);
    res.status(202).json({ execution });
  } catch (executionError) {
    next(executionError);
  }
});

executionRouter.get('/executions', (req, res) => {
  const workflowId = req.query.workflow_id || null;
  const executions = listExecutions(workflowId);
  res.json({ executions });
});

executionRouter.get('/executions/:id', (req, res) => {
  const execution = getExecutionById(req.params.id);
  res.json({ execution });
});

export default executionRouter;
