import { describe, test, expect } from '@jest/globals';

const { executeDelay } = await import('../executors/delayExecutor.js');
const { executeConditional } = await import('../executors/conditionalExecutor.js');
const { executeTransform } = await import('../executors/transformExecutor.js');
const { getExecutor, getSupportedNodeTypes } = await import('../executors/index.js');

describe('delayExecutor', () => {
  test('resolves after specified duration', async () => {
    const startTime = Date.now();
    const output = await executeDelay({ durationMs: 50 }, {});
    const elapsed = Date.now() - startTime;

    expect(output.delayed).toBe(true);
    expect(output.durationMs).toBe(50);
    expect(elapsed).toBeGreaterThanOrEqual(40);
  });

  test('clamps negative duration to zero', async () => {
    const output = await executeDelay({ durationMs: -500 }, {});
    expect(output.durationMs).toBe(0);
    expect(output.delayed).toBe(true);
  });
});

describe('conditionalExecutor', () => {
  test('evaluates truthy expression', async () => {
    const output = await executeConditional(
      { expression: 'statusCode === 200' },
      { statusCode: 200 }
    );
    expect(output.branch).toBe('true');
  });

  test('evaluates falsy expression', async () => {
    const output = await executeConditional(
      { expression: 'statusCode >= 400' },
      { statusCode: 200 }
    );
    expect(output.branch).toBe('false');
  });

  test('throws on missing expression', async () => {
    await expect(executeConditional({}, {})).rejects.toThrow(/requires an expression/);
  });
});

describe('transformExecutor', () => {
  test('applies transformation expression', async () => {
    const output = await executeTransform(
      { expression: '({ doubled: body.length * 2 })' },
      { body: [1, 2, 3] }
    );
    expect(output.transformed.doubled).toBe(6);
  });

  test('throws on invalid expression', async () => {
    await expect(
      executeTransform({ expression: 'throw new Error("boom")' }, {})
    ).rejects.toThrow();
  });
});

describe('executor registry', () => {
  test('returns executor for all supported types', () => {
    const supportedTypes = getSupportedNodeTypes();
    expect(supportedTypes).toContain('http_request');
    expect(supportedTypes).toContain('delay');
    expect(supportedTypes).toContain('conditional');
    expect(supportedTypes).toContain('transform');

    for (const nodeType of supportedTypes) {
      expect(typeof getExecutor(nodeType)).toBe('function');
    }
  });

  test('throws for unknown node type', () => {
    expect(() => getExecutor('nonexistent')).toThrow(/No executor registered/);
  });
});
