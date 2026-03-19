# ⚡ FlowForge

**Visual Workflow Automation Engine** — Design, connect, and execute multi-step automation pipelines from your browser.

![Node.js](https://img.shields.io/badge/Node.js-20+-339933?style=flat-square&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.x-000000?style=flat-square&logo=express)
![SQLite](https://img.shields.io/badge/SQLite-3-003B57?style=flat-square&logo=sqlite&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)

---

## What It Does

FlowForge is a lightweight, self-hosted workflow automation tool. Think mini-Zapier — but running locally, with a drag-and-drop canvas for building HTTP-based automation pipelines.

**Key Features:**
- 🖱️ **Drag & Drop Canvas** — Build workflows visually with 4 node types
- 🌐 **HTTP Requests** — Make API calls with template variable support
- 🔀 **Conditional Branching** — Route execution based on expression evaluation
- 🔄 **Data Transforms** — Apply JavaScript expressions to reshape data
- ⏱️ **Delays** — Add timed waits between steps
- ⚡ **Real-Time Execution** — Watch workflows run step-by-step via WebSocket
- 💾 **Persistent Storage** — Save and load workflows from SQLite
- 🎨 **Polished Dark UI** — Custom design system with CSS variables, no framework

---

## Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                       Browser (Vite)                        │
│  ┌─────────┐  ┌──────────┐  ┌──────────┐  ┌─────────────┐  │
│  │  Node   │  │ Workflow  │  │  Config  │  │  Execution  │  │
│  │ Palette │  │  Canvas   │  │  Panel   │  │    Panel    │  │
│  └─────────┘  └──────────┘  └──────────┘  └─────────────┘  │
│       │            │              │              ▲           │
│       └────────────┴──────┬───────┘              │           │
│                           │                 WebSocket        │
│                     REST API                     │           │
└───────────────────────────┼──────────────────────┼───────────┘
                            │                      │
┌───────────────────────────┼──────────────────────┼───────────┐
│                    Express Server                            │
│  ┌────────────┐  ┌────────────────┐  ┌───────────────────┐  │
│  │  Workflow   │  │   Execution    │  │    WebSocket      │  │
│  │  Routes     │  │    Engine      │  │    Broadcast      │  │
│  └──────┬─────┘  └───────┬────────┘  └───────────────────┘  │
│         │                │                                   │
│  ┌──────┴─────┐  ┌───────┴────────┐                         │
│  │  Workflow   │  │   Node         │                         │
│  │  Service    │  │   Executors    │                         │
│  └──────┬─────┘  │ HTTP│Delay│    │                         │
│         │        │ Cond│Trans│    │                         │
│         │        └────────────────┘                         │
│  ┌──────┴──────────────────────┐                            │
│  │        SQLite (WAL)         │                            │
│  └─────────────────────────────┘                            │
└──────────────────────────────────────────────────────────────┘
```

---

## Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Frontend | Vanilla JS + Vite | Zero-framework, fast HMR, tiny bundle (24KB JS) |
| Canvas | DOM nodes + SVG edges | Debuggable, CSS-styled, native events |
| Backend | Node.js + Express | Async-native, lightweight |
| Real-time | WebSocket (ws) | Raw protocol, no Socket.IO overhead |
| Database | SQLite (better-sqlite3) | Zero-config, embedded, synchronous API |
| Styling | Vanilla CSS + custom properties | Full design control, themeable |

---

## Getting Started

### Prerequisites

- **Node.js 20+** (built with 22.x)
- **npm 9+**

### Install

```bash
git clone https://github.com/your-username/flowforge.git
cd flowforge

# Install all dependencies
cd server && npm install && cd ..
cd client && npm install && cd ..
```

### Run Locally

```bash
# Terminal 1 — Start the server
cd server && npm run dev
# → http://localhost:3500

# Terminal 2 — Start the client
cd client && npm run dev
# → http://localhost:5173
```

Or use the root shortcut (requires `concurrently`):
```bash
npm install        # install root devDependencies
npm run dev        # starts both server and client
```

Open **http://localhost:5173** in your browser.

### Run Tests

```bash
cd server && npm test
```

### Build for Production

```bash
cd client && npm run build
```

---

## How to Use

1. **Drag nodes** from the left palette onto the canvas
2. **Connect nodes** by dragging from an output port (right side) to an input port (left side)
3. **Configure nodes** by clicking on them — the right panel shows type-specific settings
4. **Save** your workflow with the Save button
5. **Execute** with the Execute button — watch the execution log in the bottom panel
6. **Manage workflows** via the Open button to load or delete saved workflows

### Node Types

| Type | Purpose | Configuration |
|---|---|---|
| 🌐 HTTP Request | Make API calls | Method, URL, headers, body (supports `{{variable}}` templates) |
| ⏱️ Delay | Wait before proceeding | Duration in milliseconds (max 30s) |
| 🔀 Conditional | Branch based on data | JavaScript expression (e.g., `statusCode === 200`) |
| 🔄 Transform | Reshape data | JavaScript expression (e.g., `body.map(u => u.name)`) |

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/workflows` | List all workflows |
| `POST` | `/api/workflows` | Create a workflow |
| `GET` | `/api/workflows/:id` | Get workflow by ID |
| `PUT` | `/api/workflows/:id` | Update a workflow |
| `DELETE` | `/api/workflows/:id` | Delete a workflow |
| `POST` | `/api/workflows/:id/execute` | Execute a workflow |
| `GET` | `/api/executions` | List all executions |
| `GET` | `/api/executions/:id` | Get execution details + steps |

WebSocket endpoint: `ws://localhost:3500/ws`

---

## Project Structure

```
flowforge/
├── client/                    # Frontend (Vite + Vanilla JS)
│   ├── index.html             # App shell
│   └── src/
│       ├── main.js            # Entry point
│       ├── canvas/            # Workflow canvas components
│       │   ├── CanvasNode.js  # Node DOM rendering
│       │   ├── EdgeRenderer.js# SVG edge drawing
│       │   ├── DragManager.js # Drag interactions
│       │   └── WorkflowCanvas.js # Canvas orchestrator
│       ├── panels/            # UI panels
│       │   ├── NodePalette.js # Draggable node types
│       │   ├── ConfigPanel.js # Node configuration form
│       │   ├── ExecutionPanel.js # Real-time log
│       │   └── Toolbar.js     # Top bar actions
│       ├── services/          # API + WebSocket clients
│       ├── state/             # WorkflowStore (event-driven state)
│       └── styles/            # CSS design system (4 files)
├── server/                    # Backend (Node.js + Express)
│   └── src/
│       ├── app.js             # Express bootstrap
│       ├── database.js        # SQLite init + schema
│       ├── websocket.js       # WS server + broadcast
│       ├── errors.js          # Custom error classes
│       ├── routes/            # REST endpoint handlers
│       ├── services/          # Business logic + execution engine
│       ├── executors/         # Node type implementations
│       └── __tests__/         # Jest test suites
├── .github/workflows/ci.yml  # GitHub Actions CI
├── .gitignore
├── package.json               # Root scripts
└── README.md
```

---

## License

MIT
