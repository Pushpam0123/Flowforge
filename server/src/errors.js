export class NotFoundError extends Error {
  constructor(resourceType, resourceId) {
    super(`${resourceType} with id '${resourceId}' not found`);
    this.name = 'NotFoundError';
    this.statusCode = 404;
    this.resourceType = resourceType;
    this.resourceId = resourceId;
  }
}

export class ValidationError extends Error {
  constructor(message, fieldErrors = {}) {
    super(message);
    this.name = 'ValidationError';
    this.statusCode = 400;
    this.fieldErrors = fieldErrors;
  }
}

export class ExecutionError extends Error {
  constructor(message, nodeId, nodeLabel) {
    super(message);
    this.name = 'ExecutionError';
    this.statusCode = 500;
    this.nodeId = nodeId;
    this.nodeLabel = nodeLabel;
  }
}
