export async function executeTransform(config, inputData) {
  const { expression } = config;

  if (!expression || typeof expression !== 'string') {
    throw new Error('Transform node requires an expression string');
  }

  const safeInput = inputData != null ? JSON.parse(JSON.stringify(inputData)) : {};

  const accessors = Object.keys(safeInput)
    .map((key) => `const ${key} = __input__["${key}"];`)
    .join('\n');

  const wrappedCode = `
    "use strict";
    ${accessors}
    return (${expression});
  `;

  try {
    const evaluator = new Function('__input__', wrappedCode);
    const transformed = evaluator(safeInput);
    return { transformed };
  } catch (evaluationError) {
    throw new Error(`Transform expression failed: ${evaluationError.message}`);
  }
}
