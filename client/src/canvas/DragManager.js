import workflowStore from '../state/WorkflowStore.js';

export class DragManager {
  constructor(canvasElement, edgeRenderer) {
    this.canvasElement = canvasElement;
    this.edgeRenderer = edgeRenderer;

    this.draggingNode = null;
    this.dragOffset = { x: 0, y: 0 };
    this.drawingEdge = null;

    this.onMouseMove = this.onMouseMove.bind(this);
    this.onMouseUp = this.onMouseUp.bind(this);

    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('mouseup', this.onMouseUp);
  }

  startNodeDrag(nodeElement, mouseEvent) {
    this.draggingNode = nodeElement;
    const nodeRect = nodeElement.getBoundingClientRect();
    this.dragOffset.x = mouseEvent.clientX - nodeRect.left;
    this.dragOffset.y = mouseEvent.clientY - nodeRect.top;
    nodeElement.style.cursor = 'grabbing';
    nodeElement.style.zIndex = '100';
  }

  startEdgeDraw(sourceNodeId, sourcePort, startX, startY) {
    this.drawingEdge = {
      sourceNodeId,
      sourcePort,
      startX,
      startY,
    };
  }

  onMouseMove(moveEvent) {
    if (this.draggingNode) {
      const canvasRect = this.canvasElement.getBoundingClientRect();
      const newX = moveEvent.clientX - canvasRect.left - this.dragOffset.x;
      const newY = moveEvent.clientY - canvasRect.top - this.dragOffset.y;

      this.draggingNode.style.left = `${newX}px`;
      this.draggingNode.style.top = `${newY}px`;

      const nodeId = this.draggingNode.dataset.nodeId;
      workflowStore.updateNodePosition(nodeId, newX, newY);

      this.edgeRenderer.updateAllEdgePositions(this.canvasElement);
    }

    if (this.drawingEdge) {
      const canvasRect = this.canvasElement.getBoundingClientRect();
      const mouseX = moveEvent.clientX - canvasRect.left;
      const mouseY = moveEvent.clientY - canvasRect.top;
      this.edgeRenderer.showPendingEdge(this.drawingEdge.startX, this.drawingEdge.startY, mouseX, mouseY);
    }
  }

  onMouseUp(upEvent) {
    if (this.draggingNode) {
      this.draggingNode.style.cursor = 'grab';
      this.draggingNode.style.zIndex = '';
      this.draggingNode = null;
    }

    if (this.drawingEdge) {
      this.edgeRenderer.hidePendingEdge();

      const targetPort = upEvent.target.closest('.node-port--input');
      if (targetPort) {
        const targetNodeId = targetPort.dataset.nodeId;
        const edgeId = `edge-${crypto.randomUUID().slice(0, 8)}`;

        workflowStore.addEdge({
          id: edgeId,
          source: this.drawingEdge.sourceNodeId,
          target: targetNodeId,
          sourcePort: this.drawingEdge.sourcePort,
          targetPort: 'input',
        });
      }

      this.drawingEdge = null;
    }
  }

  initPaletteDrop(paletteElement) {
    paletteElement.addEventListener('dragstart', (dragEvent) => {
      const paletteNode = dragEvent.target.closest('.palette-node');
      if (!paletteNode) return;
      dragEvent.dataTransfer.setData('text/plain', paletteNode.dataset.nodeType);
      dragEvent.dataTransfer.effectAllowed = 'copy';
    });

    this.canvasElement.addEventListener('dragover', (dragOverEvent) => {
      dragOverEvent.preventDefault();
      dragOverEvent.dataTransfer.dropEffect = 'copy';
    });

    this.canvasElement.addEventListener('drop', (dropEvent) => {
      dropEvent.preventDefault();
      const nodeType = dropEvent.dataTransfer.getData('text/plain');
      if (!nodeType) return;

      const canvasRect = this.canvasElement.getBoundingClientRect();
      const dropX = dropEvent.clientX - canvasRect.left;
      const dropY = dropEvent.clientY - canvasRect.top;
      const typeDef = workflowStore.getNodeTypeDefinition(nodeType);

      const newNode = {
        id: `node-${crypto.randomUUID().slice(0, 8)}`,
        type: nodeType,
        label: typeDef ? typeDef.label : nodeType,
        position: { x: dropX - 80, y: dropY - 30 },
        config: getDefaultConfig(nodeType),
      };

      workflowStore.addNode(newNode);
    });
  }
}

function getDefaultConfig(nodeType) {
  switch (nodeType) {
    case 'http_request':
      return { method: 'GET', url: '', headers: {}, body: '' };
    case 'delay':
      return { durationMs: 1000 };
    case 'conditional':
      return { expression: '' };
    case 'transform':
      return { expression: '' };
    default:
      return {};
  }
}
