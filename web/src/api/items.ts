import type { ItemsPage } from '../types/items';

function resolveApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim();
  if (configured) {
    return configured.replace(/\/$/, '');
  }

  // During local dev we rely on Vite's proxy (`vite.config.ts`) so same-origin calls work.
  return '';
}

function buildItemsUrl(baseUrl: string): URL {
  // `new URL('/items')` alone throws in browsers — a base is required for relative paths.
  if (baseUrl) {
    return new URL(`${baseUrl.replace(/\/$/, '')}/items`);
  }
  return new URL('/items', window.location.origin);
}

export async function fetchItemsPage(cursor?: string, limit = 20): Promise<ItemsPage> {
  const baseUrl = resolveApiBaseUrl();
  const url = buildItemsUrl(baseUrl);
  url.searchParams.set('limit', String(limit));
  if (cursor) {
    url.searchParams.set('cursor', cursor);
  }

  const response = await fetch(url.toString(), {
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Request failed (${response.status})`);
  }

  return (await response.json()) as ItemsPage;
}
