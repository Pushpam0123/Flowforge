import { jest } from '@jest/globals';
import Database from 'better-sqlite3';

let db;

function createTestDatabase() {
  db = new Database(':memory:');
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS workflows (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      nodes TEXT NOT NULL DEFAULT '[]',
      edges TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS executions (
      id TEXT PRIMARY KEY,
      workflow_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      started_at TEXT NOT NULL,
      finished_at TEXT,
      FOREIGN KEY (workflow_id) REFERENCES workflows(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS execution_steps (
      id TEXT PRIMARY KEY,
      execution_id TEXT NOT NULL,
      node_id TEXT NOT NULL,
      node_type TEXT NOT NULL,
      node_label TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      input TEXT,
      output TEXT,
      error TEXT,
      started_at TEXT,
      finished_at TEXT,
      FOREIGN KEY (execution_id) REFERENCES executions(id) ON DELETE CASCADE
    );
  `);

  return db;
}

function mockGetDatabase() {
  return db;
}

jest.unstable_mockModule('../database.js', () => ({
  getDatabase: mockGetDatabase,
  initializeDatabase: jest.fn(),
  closeDatabase: jest.fn(),
}));

const { listWorkflows, getWorkflowById, createWorkflow, updateWorkflow, deleteWorkflow } = await import('../services/workflowService.js');

describe('workflowService', () => {
  beforeEach(() => {
    createTestDatabase();
  });

  afterEach(() => {
    if (db) db.close();
  });

  describe('createWorkflow', () => {
    test('creates a workflow with valid payload', () => {
      const workflow = createWorkflow({
        name: 'Test Workflow',
        description: 'A test',
        nodes: [{ id: 'n1', type: 'http_request', label: 'Fetch', position: { x: 0, y: 0 }, config: {} }],
        edges: [],
      });

      expect(workflow.id).toBeDefined();
      expect(workflow.name).toBe('Test Workflow');
      expect(workflow.nodes).toHaveLength(1);
    });

    test('rejects workflow without a name', () => {
      expect(() => createWorkflow({ name: '' })).toThrow();
    });

    test('rejects workflow with invalid node type', () => {
      expect(() => createWorkflow({
        name: 'Bad',
        nodes: [{ id: 'n1', type: 'unknown_type', label: 'X', position: { x: 0, y: 0 } }],
      })).toThrow();
    });
  });

  describe('listWorkflows', () => {
    test('returns all saved workflows', () => {
      createWorkflow({ name: 'First' });
      createWorkflow({ name: 'Second' });
      const workflows = listWorkflows();
      expect(workflows).toHaveLength(2);
      const names = workflows.map((w) => w.name);
      expect(names).toContain('First');
      expect(names).toContain('Second');
    });
  });

  describe('getWorkflowById', () => {
    test('returns workflow with parsed nodes and edges', () => {
      const created = createWorkflow({
        name: 'Fetch Users',
        nodes: [{ id: 'n1', type: 'http_request', label: 'GET', position: { x: 10, y: 20 } }],
        edges: [],
      });

      const fetched = getWorkflowById(created.id);
      expect(fetched.name).toBe('Fetch Users');
      expect(fetched.nodes).toBeInstanceOf(Array);
      expect(fetched.nodes[0].position.x).toBe(10);
    });

    test('throws NotFoundError for unknown id', () => {
      expect(() => getWorkflowById('nonexistent')).toThrow(/not found/);
    });
  });

  describe('updateWorkflow', () => {
    test('updates name and preserves existing fields', () => {
      const created = createWorkflow({ name: 'Original', description: 'Desc' });
      const updated = updateWorkflow(created.id, { name: 'Renamed' });
      expect(updated.name).toBe('Renamed');
      expect(updated.description).toBe('Desc');
    });
  });

  describe('deleteWorkflow', () => {
    test('removes workflow and its executions', () => {
      const created = createWorkflow({ name: 'Deletable' });
      deleteWorkflow(created.id);
      expect(() => getWorkflowById(created.id)).toThrow(/not found/);
    });

    test('throws NotFoundError for unknown id', () => {
      expect(() => deleteWorkflow('nonexistent')).toThrow(/not found/);
    });
  });
});
