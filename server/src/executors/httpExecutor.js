// Refactored: added 10-second fetch timeout
const HTTP_TIMEOUT_MS = 10000;

export async function executeHttpRequest(config, inputData) {
  const { method = 'GET', url, headers = {}, body = '' } = config;

  if (!url) {
    throw new Error('HTTP Request node requires a URL');
  }

  const resolvedUrl = resolveTemplateStrings(url, inputData);
  const resolvedBody = body ? resolveTemplateStrings(body, inputData) : undefined;

  const fetchOptions = {
    method: method.toUpperCase(),
    headers: { 'Content-Type': 'application/json', ...headers },
    signal: AbortSignal.timeout(HTTP_TIMEOUT_MS),
  };

  if (['POST', 'PUT', 'PATCH'].includes(fetchOptions.method) && resolvedBody) {
    fetchOptions.body = resolvedBody;
  }

  const response = await fetch(resolvedUrl, fetchOptions);
  const contentType = response.headers.get('content-type') || '';

  let responseBody;
  if (contentType.includes('application/json')) {
    responseBody = await response.json();
  } else {
    responseBody = await response.text();
  }

  return {
    statusCode: response.status,
    headers: Object.fromEntries(response.headers.entries()),
    body: responseBody,
  };
}

function resolveTemplateStrings(template, context) {
  if (!context || typeof template !== 'string') return template;

  return template.replace(/\{\{(\w+(?:\.\w+)*)\}\}/g, (_match, path) => {
    const segments = path.split('.');
    let current = context;
    for (const segment of segments) {
      if (current == null || typeof current !== 'object') return _match;
      current = current[segment];
    }
    return current !== undefined ? String(current) : _match;
  });
}
