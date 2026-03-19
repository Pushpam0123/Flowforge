import { executeHttpRequest } from './httpExecutor.js';
import { executeDelay } from './delayExecutor.js';
import { executeConditional } from './conditionalExecutor.js';
import { executeTransform } from './transformExecutor.js';

const EXECUTOR_MAP = {
  http_request: executeHttpRequest,
  delay: executeDelay,
  conditional: executeConditional,
  transform: executeTransform,
};

export function getExecutor(nodeType) {
  const executor = EXECUTOR_MAP[nodeType];
  if (!executor) {
    throw new Error(`No executor registered for node type: '${nodeType}'`);
  }
  return executor;
}

export function getSupportedNodeTypes() {
  return Object.keys(EXECUTOR_MAP);
}
