const MAX_DELAY_MS = 30000;

export async function executeDelay(config, _inputData) {
  const { durationMs = 1000 } = config;

  const clampedDuration = Math.min(Math.max(0, Number(durationMs)), MAX_DELAY_MS);

  await new Promise((resolve) => setTimeout(resolve, clampedDuration));

  return {
    delayed: true,
    durationMs: clampedDuration,
  };
}
