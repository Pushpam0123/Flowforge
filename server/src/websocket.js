import { WebSocketServer } from 'ws';

let wssInstance;
const connectedClients = new Set();

export function initializeWebSocket(httpServer) {
  wssInstance = new WebSocketServer({ server: httpServer, path: '/ws' });

  wssInstance.on('connection', (socket) => {
    connectedClients.add(socket);

    socket.on('close', () => {
      connectedClients.delete(socket);
    });

    socket.on('error', () => {
      connectedClients.delete(socket);
    });
  });

  return wssInstance;
}

export function broadcast(message) {
  const serialized = JSON.stringify(message);

  for (const client of connectedClients) {
    if (client.readyState === 1) {
      client.send(serialized);
    }
  }
}

export function getConnectedClientCount() {
  return connectedClients.size;
}
