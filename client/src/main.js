import './styles/index.css';
import './styles/canvas.css';
import './styles/panels.css';
import './styles/components.css';

import { WorkflowCanvas } from './canvas/WorkflowCanvas.js';
import { initNodePalette } from './panels/NodePalette.js';
import { initConfigPanel } from './panels/ConfigPanel.js';
import { initExecutionPanel } from './panels/ExecutionPanel.js';
import { initToolbar } from './panels/Toolbar.js';
import wsClient from './services/websocketClient.js';

function bootstrap() {
  const canvasElement = document.getElementById('canvas');
  const edgeLayerSvg = document.getElementById('edge-layer');
  const paletteElement = document.getElementById('node-palette');
  const connectionBadge = document.getElementById('connection-status');

  initNodePalette();
  new WorkflowCanvas(canvasElement, edgeLayerSvg, paletteElement);
  initConfigPanel();
  initExecutionPanel();
  initToolbar();

  wsClient.on('connection', ({ connected }) => {
    connectionBadge.textContent = connected ? 'Connected' : 'Disconnected';
    connectionBadge.className = `connection-badge connection-badge--${connected ? 'connected' : 'disconnected'}`;
  });

  wsClient.connect();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
