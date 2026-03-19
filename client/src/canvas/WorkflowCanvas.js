import workflowStore from '../state/WorkflowStore.js';
import { createCanvasNode, setCanvasNodeStatus, updateCanvasNodeLabel, updateCanvasNodeSummary } from './CanvasNode.js';
import { EdgeRenderer } from './EdgeRenderer.js';
import { DragManager } from './DragManager.js';

export class WorkflowCanvas {
  constructor(canvasElement, edgeLayerSvg, paletteElement) {
    this.canvasElement = canvasElement;
    this.edgeLayerSvg = edgeLayerSvg;
    this.nodeElements = new Map();

    this.edgeRenderer = new EdgeRenderer(edgeLayerSvg);
    this.dragManager = new DragManager(canvasElement, this.edgeRenderer);
    this.dragManager.initPaletteDrop(paletteElement);

    this.initGridBackground();
    this.bindStoreEvents();
    this.bindCanvasEvents();
  }

  initGridBackground() {
    const grid = document.createElement('div');
    grid.classList.add('canvas-grid');
    this.canvasElement.parentElement.prepend(grid);
  }

  bindStoreEvents() {
    workflowStore.on('node:added', (nodeData) => this.renderNode(nodeData));
    workflowStore.on('node:removed', (nodeId) => this.removeNodeElement(nodeId));
    workflowStore.on('node:selected', (nodeData) => this.highlightSelectedNode(nodeData?.id));
    workflowStore.on('node:deselected', () => this.highlightSelectedNode(null));
    workflowStore.on('node:updated', (nodeData) => this.updateNodeElement(nodeData));
    workflowStore.on('node:moved', () => {});

    workflowStore.on('edge:added', (edgeData) => {
      this.edgeRenderer.addEdge(edgeData, this.canvasElement);
    });
    workflowStore.on('edge:removed', (edgeId) => {
      this.edgeRenderer.removeEdge(edgeId);
    });

    workflowStore.on('workflow:loaded', () => this.renderFullWorkflow());
    workflowStore.on('workflow:reset', () => this.clearCanvas());

    workflowStore.on('execution:node-status', ({ nodeId, status }) => {
      const nodeEl = this.nodeElements.get(nodeId);
      if (nodeEl) setCanvasNodeStatus(nodeEl, status);
    });

    workflowStore.on('execution:cleared', () => {
      for (const [_id, nodeEl] of this.nodeElements) {
        setCanvasNodeStatus(nodeEl, null);
      }
      this.edgeRenderer.clearAllStatuses();
    });

    this.edgeLayerSvg.addEventListener('edge:remove-request', (customEvent) => {
      workflowStore.removeEdge(customEvent.detail.edgeId);
    });
  }

  bindCanvasEvents() {
    this.canvasElement.addEventListener('mousedown', (mouseDownEvent) => {
      const portElement = mouseDownEvent.target.closest('.node-port:not(.node-port--input)');
      if (portElement) {
        mouseDownEvent.preventDefault();
        const nodeId = portElement.dataset.nodeId;
        const portType = portElement.dataset.port;
        const portRect = portElement.getBoundingClientRect();
        const canvasRect = this.canvasElement.getBoundingClientRect();
        const startX = portRect.left + portRect.width / 2 - canvasRect.left;
        const startY = portRect.top + portRect.height / 2 - canvasRect.top;
        this.dragManager.startEdgeDraw(nodeId, portType, startX, startY);
        return;
      }

      const nodeElement = mouseDownEvent.target.closest('.canvas-node');
      if (nodeElement) {
        this.dragManager.startNodeDrag(nodeElement, mouseDownEvent);
        return;
      }

      workflowStore.deselectNode();
    });
  }

  renderNode(nodeData) {
    const nodeElement = createCanvasNode(nodeData);
    this.canvasElement.appendChild(nodeElement);
    this.nodeElements.set(nodeData.id, nodeElement);
  }

  removeNodeElement(nodeId) {
    const nodeElement = this.nodeElements.get(nodeId);
    if (nodeElement) {
      nodeElement.remove();
      this.nodeElements.delete(nodeId);
    }
  }

  updateNodeElement(nodeData) {
    const nodeElement = this.nodeElements.get(nodeData.id);
    if (!nodeElement) return;
    updateCanvasNodeLabel(nodeElement, nodeData.label || nodeData.type);
    updateCanvasNodeSummary(nodeElement, nodeData);
  }

  highlightSelectedNode(selectedId) {
    for (const [nodeId, nodeEl] of this.nodeElements) {
      nodeEl.classList.toggle('canvas-node--selected', nodeId === selectedId);
    }
  }

  renderFullWorkflow() {
    this.clearCanvas();

    for (const nodeData of workflowStore.nodes) {
      this.renderNode(nodeData);
    }

    requestAnimationFrame(() => {
      for (const edgeData of workflowStore.edges) {
        this.edgeRenderer.addEdge(edgeData, this.canvasElement);
      }
    });
  }

  clearCanvas() {
    for (const [_id, nodeEl] of this.nodeElements) {
      nodeEl.remove();
    }
    this.nodeElements.clear();
    this.edgeRenderer.clearAll();
  }
}
