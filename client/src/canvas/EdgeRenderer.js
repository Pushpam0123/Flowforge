const SVG_NS = 'http://www.w3.org/2000/svg';

export class EdgeRenderer {
  constructor(svgLayer) {
    this.svgLayer = svgLayer;
    this.edgePaths = new Map();
    this.pendingEdgePath = null;
  }

  addEdge(edgeData, canvasElement) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.classList.add('edge-path');
    path.dataset.edgeId = edgeData.id;

    path.addEventListener('dblclick', (dblClickEvent) => {
      dblClickEvent.stopPropagation();
      const removeEvent = new CustomEvent('edge:remove-request', { detail: { edgeId: edgeData.id } });
      this.svgLayer.dispatchEvent(removeEvent);
    });

    this.svgLayer.appendChild(path);
    this.edgePaths.set(edgeData.id, { path, edgeData });
    this.updateEdgePosition(edgeData, canvasElement);
  }

  updateEdgePosition(edgeData, canvasElement) {
    const entry = this.edgePaths.get(edgeData.id);
    if (!entry) return;

    const sourcePort = canvasElement.querySelector(
      `[data-node-id="${edgeData.source}"][data-port="${edgeData.sourcePort || 'output'}"]`
    );
    const targetPort = canvasElement.querySelector(
      `[data-node-id="${edgeData.target}"][data-port="${edgeData.targetPort || 'input'}"]`
    );

    if (!sourcePort || !targetPort) return;

    const canvasRect = canvasElement.getBoundingClientRect();
    const sourceRect = sourcePort.getBoundingClientRect();
    const targetRect = targetPort.getBoundingClientRect();

    const sourceX = sourceRect.left + sourceRect.width / 2 - canvasRect.left;
    const sourceY = sourceRect.top + sourceRect.height / 2 - canvasRect.top;
    const targetX = targetRect.left + targetRect.width / 2 - canvasRect.left;
    const targetY = targetRect.top + targetRect.height / 2 - canvasRect.top;

    const pathD = computeCurvePath(sourceX, sourceY, targetX, targetY, edgeData.sourcePort);
    entry.path.setAttribute('d', pathD);
  }

  removeEdge(edgeId) {
    const entry = this.edgePaths.get(edgeId);
    if (entry) {
      entry.path.remove();
      this.edgePaths.delete(edgeId);
    }
  }

  updateAllEdgePositions(canvasElement) {
    for (const [_edgeId, entry] of this.edgePaths) {
      this.updateEdgePosition(entry.edgeData, canvasElement);
    }
  }

  setEdgeStatus(edgeId, status) {
    const entry = this.edgePaths.get(edgeId);
    if (!entry) return;
    entry.path.classList.remove('edge-path--active', 'edge-path--completed');
    if (status === 'running') entry.path.classList.add('edge-path--active');
    if (status === 'completed') entry.path.classList.add('edge-path--completed');
  }

  clearAllStatuses() {
    for (const [_edgeId, entry] of this.edgePaths) {
      entry.path.classList.remove('edge-path--active', 'edge-path--completed');
    }
  }

  showPendingEdge(sourceX, sourceY, mouseX, mouseY) {
    if (!this.pendingEdgePath) {
      this.pendingEdgePath = document.createElementNS(SVG_NS, 'path');
      this.pendingEdgePath.classList.add('edge-path');
      this.pendingEdgePath.style.strokeDasharray = '6 4';
      this.pendingEdgePath.style.opacity = '0.6';
      this.svgLayer.appendChild(this.pendingEdgePath);
    }

    const pathD = computeCurvePath(sourceX, sourceY, mouseX, mouseY, 'output');
    this.pendingEdgePath.setAttribute('d', pathD);
  }

  hidePendingEdge() {
    if (this.pendingEdgePath) {
      this.pendingEdgePath.remove();
      this.pendingEdgePath = null;
    }
  }

  clearAll() {
    for (const [_edgeId, entry] of this.edgePaths) {
      entry.path.remove();
    }
    this.edgePaths.clear();
    this.hidePendingEdge();
  }
}

function computeCurvePath(sourceX, sourceY, targetX, targetY, sourcePort) {
  const isBottomPort = sourcePort === 'true' || sourcePort === 'false';

  if (isBottomPort) {
    const deltaY = Math.abs(targetY - sourceY);
    const controlOffset = Math.max(40, deltaY * 0.5);
    return `M ${sourceX} ${sourceY} C ${sourceX} ${sourceY + controlOffset}, ${targetX} ${targetY - controlOffset}, ${targetX} ${targetY}`;
  }

  const deltaX = targetX - sourceX;
  const controlOffset = Math.max(50, Math.abs(deltaX) * 0.4);
  return `M ${sourceX} ${sourceY} C ${sourceX + controlOffset} ${sourceY}, ${targetX - controlOffset} ${targetY}, ${targetX} ${targetY}`;
}
