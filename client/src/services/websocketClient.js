const RECONNECT_DELAY_MS = 3000;
const MAX_RECONNECT_ATTEMPTS = 10;

class WebSocketClient {
  constructor() {
    this.socket = null;
    this.handlers = new Map();
    this.reconnectAttempts = 0;
    this.shouldReconnect = true;
  }

  connect() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    this.socket = new WebSocket(wsUrl);

    this.socket.addEventListener('open', () => {
      this.reconnectAttempts = 0;
      this.dispatch('connection', { connected: true });
    });

    this.socket.addEventListener('message', (messageEvent) => {
      try {
        const parsed = JSON.parse(messageEvent.data);
        if (parsed.event) {
          this.dispatch(parsed.event, parsed);
        }
      } catch (_parseError) {
        /* discard malformed messages */
      }
    });

    this.socket.addEventListener('close', () => {
      this.dispatch('connection', { connected: false });
      this.attemptReconnect();
    });

    this.socket.addEventListener('error', () => {
      this.socket.close();
    });
  }

  attemptReconnect() {
    if (!this.shouldReconnect || this.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) return;
    this.reconnectAttempts++;
    setTimeout(() => this.connect(), RECONNECT_DELAY_MS);
  }

  on(eventName, handler) {
    if (!this.handlers.has(eventName)) {
      this.handlers.set(eventName, []);
    }
    this.handlers.get(eventName).push(handler);
  }

  dispatch(eventName, payload) {
    const eventHandlers = this.handlers.get(eventName) || [];
    for (const handler of eventHandlers) {
      handler(payload);
    }
  }

  disconnect() {
    this.shouldReconnect = false;
    if (this.socket) {
      this.socket.close();
    }
  }
}

export const wsClient = new WebSocketClient();
export default wsClient;
