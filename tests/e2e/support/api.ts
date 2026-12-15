const API = 'http://127.0.0.1:8080';
const AUTH = `Basic ${Buffer.from('demo:password').toString('base64')}`;

export async function api(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`${API}${path}`, {
    ...init,
    headers: {
      Authorization: AUTH,
      Accept: 'application/hal+json',
      'Content-Type': 'application/json',
      ...init.headers,
    },
  });
}

export async function findEvents(title: string): Promise<{ uri: string; title: string }[]> {
  const res = await api(`/events/search/findByTitleContainingIgnoreCase?keyword=${encodeURIComponent(title)}`);
  if (!res.ok) {
    throw new Error(`Could not search for event "${title}" (${res.status})`);
  }

  const body = await res.json() as { _embedded?: { events?: { uri: string; title: string }[] } };
  return (body._embedded?.events ?? []).filter((event) => event.title === title);
}
