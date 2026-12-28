import { functionBaseUrl } from '@neon/env';

export async function invokeNeonFunction(slug, path = '', init = {}) {
  const baseUrl = functionBaseUrl(slug);
  const normalizedPath = path ? `/${path.replace(/^\/+/, '')}` : '/';
  const url = `${baseUrl}${normalizedPath}`;
  const res = await fetch(url, {
    ...init,
    cache: 'no-store',
  });
  const body = await res.text();
  return {
    ok: res.ok,
    status: res.status,
    slug,
    url,
    body,
  };
}
