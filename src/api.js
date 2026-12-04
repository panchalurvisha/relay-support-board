export async function request(path, { method = 'GET', body, signal } = {}) {
  const timeout = AbortSignal.timeout(15000);
  try {
    const response = await fetch(`/api/tickets${path}`, {
      method,
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    });
    if (response.status === 204) return;
    const data = await response.json();
    if (!response.ok) {
      const error = new Error(data?.error?.message || 'The request failed.');
      error.fields = data?.error?.fields;
      throw error;
    }
    return data;
  } catch (error) {
    if (signal?.aborted) throw error;
    if (timeout.aborted) throw new Error('The server took too long to respond. Check the board before retrying changes.');
    if (error instanceof TypeError || error instanceof SyntaxError) {
      throw new Error('Could not reach the ticket API. Try again.');
    }
    throw error;
  }
}
