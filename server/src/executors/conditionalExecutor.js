export async function executeConditional(config, inputData) {
  const { expression } = config;

  if (!expression || typeof expression !== 'string') {
    throw new Error('Conditional node requires an expression string');
  }

  const evaluationResult = evaluateSafeExpression(expression, inputData);
  const branchTaken = Boolean(evaluationResult);

  return {
    expression,
    evaluationResult,
    branch: branchTaken ? 'true' : 'false',
  };
}

function evaluateSafeExpression(expression, context) {
  const safeContext = context != null ? JSON.parse(JSON.stringify(context)) : {};

  const accessors = Object.keys(safeContext)
    .map((key) => `const ${key} = __ctx__["${key}"];`)
    .join('\n');

  const wrappedCode = `
    "use strict";
    ${accessors}
    return (${expression});
  `;

  try {
    const evaluator = new Function('__ctx__', wrappedCode);
    return evaluator(safeContext);
  } catch (syntaxError) {
    throw new Error(`Expression evaluation failed: ${syntaxError.message}`);
  }
}
