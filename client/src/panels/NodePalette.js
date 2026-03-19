import workflowStore from '../state/WorkflowStore.js';

export function initNodePalette() {
  const container = document.getElementById('palette-nodes');
  const nodeTypes = workflowStore.getAllNodeTypeDefinitions();

  for (const [typeKey, typeDef] of Object.entries(nodeTypes)) {
    const paletteNode = document.createElement('div');
    paletteNode.classList.add('palette-node');
    paletteNode.dataset.nodeType = typeKey;
    paletteNode.draggable = true;

    paletteNode.innerHTML = `
      <span class="palette-node-icon" style="background: ${typeDef.color}">${typeDef.icon}</span>
      <div class="palette-node-info">
        <span class="palette-node-name">${typeDef.label}</span>
        <span class="palette-node-desc">${typeDef.description}</span>
      </div>
    `;

    container.appendChild(paletteNode);
  }
}
