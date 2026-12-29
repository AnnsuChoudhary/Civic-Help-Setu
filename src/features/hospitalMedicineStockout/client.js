const endpoint = '/api/hospital-medicine-stockout';

export async function requestRegister({ body, token, signal, id, queue = false } = {}) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal?.aborted) cancel();
  signal?.addEventListener('abort', cancel);
  const timeout = setTimeout(cancel, 8000);
  try {
    const suffix = id ? '?id=' + encodeURIComponent(id) : queue ? '?queue=1' : '';
    const response = await fetch(endpoint + suffix, {
      method: body ? 'POST' : 'GET', cache: 'no-store', signal: controller.signal,
      headers: { ...(body && { 'Content-Type': 'application/json' }), ...(token && { Authorization: 'Bearer ' + token }) },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) throw Error(response.status === 409 ? 'The record changed. Refresh and review it again.' : 'Register unavailable. Please retry.');
    return await response.json();
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', cancel);
  }
}

export function readDetail(id, signal) {
  return requestRegister({ id, signal });
}

export function downloadText(name, content) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
