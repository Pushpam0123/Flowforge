const NODE_TYPE_DEFINITIONS = {
  http_request: { label: 'HTTP Request', icon: '🌐', color: 'var(--color-node-http)', description: 'Make API calls' },
  delay: { label: 'Delay', icon: '⏱️', color: 'var(--color-node-delay)', description: 'Wait a duration' },
  conditional: { label: 'Conditional', icon: '🔀', color: 'var(--color-node-conditional)', description: 'Branch on condition' },
  transform: { label: 'Transform', icon: '🔄', color: 'var(--color-node-transform)', description: 'Transform data' },
};

class WorkflowStore {
  constructor() {
    this.currentWorkflowId = null;
    this.workflowName = 'Untitled Workflow';
    this.workflowDescription = '';
    this.nodes = [];
    this.edges = [];
    this.selectedNodeId = null;
    this.executionState = {};
    this.listeners = new Map();
    this.isDirty = false;
  }

  on(eventName, handler) {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, []);
    }
    this.listeners.get(eventName).push(handler);
  }

  emit(eventName, payload) {
    const handlers = this.listeners.get(eventName) || [];
    for (const handler of handlers) {
      handler(payload);
    }
  }

  resetWorkflow() {
    this.currentWorkflowId = null;
    this.workflowName = 'Untitled Workflow';
    this.workflowDescription = '';
    this.nodes = [];
    this.edges = [];
    this.selectedNodeId = null;
    this.executionState = {};
    this.isDirty = false;
    this.emit('workflow:reset');
  }

  loadWorkflow(workflow) {
    this.currentWorkflowId = workflow.id;
    this.workflowName = workflow.name;
    this.workflowDescription = workflow.description || '';
    this.nodes = workflow.nodes || [];
    this.edges = workflow.edges || [];
    this.selectedNodeId = null;
    this.executionState = {};
    this.isDirty = false;
    this.emit('workflow:loaded', workflow);
  }

  setWorkflowName(name) {
    this.workflowName = name;
    this.isDirty = true;
  }

  addNode(nodeData) {
    this.nodes.push(nodeData);
    this.isDirty = true;
    this.emit('node:added', nodeData);
  }

  updateNode(nodeId, updates) {
    const nodeIndex = this.nodes.findIndex((node) => node.id === nodeId);
    if (nodeIndex === -1) return;
    this.nodes[nodeIndex] = { ...this.nodes[nodeIndex], ...updates };
    this.isDirty = true;
    this.emit('node:updated', this.nodes[nodeIndex]);
  }

  removeNode(nodeId) {
    this.nodes = this.nodes.filter((node) => node.id !== nodeId);
    this.edges = this.edges.filter((edge) => edge.source !== nodeId && edge.target !== nodeId);

    if (this.selectedNodeId === nodeId) {
      this.selectedNodeId = null;
      this.emit('node:deselected');
    }

    this.isDirty = true;
    this.emit('node:removed', nodeId);
  }

  selectNode(nodeId) {
    this.selectedNodeId = nodeId;
    this.emit('node:selected', this.getNodeById(nodeId));
  }

  deselectNode() {
    this.selectedNodeId = null;
    this.emit('node:deselected');
  }

  getNodeById(nodeId) {
    return this.nodes.find((node) => node.id === nodeId) || null;
  }

  addEdge(edgeData) {
    const edgeExists = this.edges.some(
      (edge) => edge.source === edgeData.source && edge.target === edgeData.target
        && edge.sourcePort === edgeData.sourcePort
    );
    if (edgeExists) return;

    const wouldCreateSelfLoop = edgeData.source === edgeData.target;
    if (wouldCreateSelfLoop) return;

    this.edges.push(edgeData);
    this.isDirty = true;
    this.emit('edge:added', edgeData);
  }

  removeEdge(edgeId) {
    this.edges = this.edges.filter((edge) => edge.id !== edgeId);
    this.isDirty = true;
    this.emit('edge:removed', edgeId);
  }

  updateNodePosition(nodeId, positionX, positionY) {
    const node = this.getNodeById(nodeId);
    if (!node) return;
    node.position = { x: positionX, y: positionY };
    this.isDirty = true;
    this.emit('node:moved', node);
  }

  setNodeExecutionStatus(nodeId, status) {
    this.executionState[nodeId] = status;
    this.emit('execution:node-status', { nodeId, status });
  }

  clearExecutionState() {
    this.executionState = {};
    this.emit('execution:cleared');
  }

  serializeWorkflow() {
    return {
      name: this.workflowName,
      description: this.workflowDescription,
      nodes: this.nodes,
      edges: this.edges,
    };
  }

  getNodeTypeDefinition(nodeType) {
    return NODE_TYPE_DEFINITIONS[nodeType] || null;
  }

  getAllNodeTypeDefinitions() {
    return NODE_TYPE_DEFINITIONS;
  }
}

export const workflowStore = new WorkflowStore();
export default workflowStore;
