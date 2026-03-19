// Refactored: added try/catch error forwarding to all route handlers
import { Router } from 'express';
import {
  listWorkflows,
  getWorkflowById,
  createWorkflow,
  updateWorkflow,
  deleteWorkflow,
} from '../services/workflowService.js';

const workflowRouter = Router();

workflowRouter.get('/', (_req, res, next) => {
  try {
    const workflows = listWorkflows();
    res.json({ workflows });
  } catch (routeError) {
    next(routeError);
  }
});

workflowRouter.get('/:id', (req, res, next) => {
  try {
    const workflow = getWorkflowById(req.params.id);
    res.json({ workflow });
  } catch (routeError) {
    next(routeError);
  }
});

workflowRouter.post('/', (req, res, next) => {
  try {
    const workflow = createWorkflow(req.body);
    res.status(201).json({ workflow });
  } catch (routeError) {
    next(routeError);
  }
});

workflowRouter.put('/:id', (req, res, next) => {
  try {
    const workflow = updateWorkflow(req.params.id, req.body);
    res.json({ workflow });
  } catch (routeError) {
    next(routeError);
  }
});

workflowRouter.delete('/:id', (req, res, next) => {
  try {
    deleteWorkflow(req.params.id);
    res.json({ deleted: true });
  } catch (routeError) {
    next(routeError);
  }
});

export default workflowRouter;
