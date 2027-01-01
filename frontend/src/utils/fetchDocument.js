import { setCredentials } from '../features/auth/authSlice.js';

const baseUrl = import.meta.env.VITE_API_BASE_URL || '/api/v1';

function readCookie(name) {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : null;
}

export async function fetchDocumentWithReauth(path, { accessToken, csrfToken, dispatch } = {}) {
  const doFetch = (token) => {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    return fetch(`${baseUrl}${path}`, {
      credentials: 'include',
      headers,
    });
  };

  let res = await doFetch(accessToken);

  if (res.status === 401) {
    const csrf = csrfToken || readCookie('tg_csrf_token');
    const refreshHeaders = {};
    if (csrf) refreshHeaders['X-CSRF-Token'] = csrf;

    const refreshRes = await fetch(`${baseUrl}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: refreshHeaders,
    });

    if (refreshRes.ok) {
      const refreshJson = await refreshRes.json().catch(() => null);
      const nextToken = refreshJson?.data?.accessToken;
      if (nextToken) {
        if (dispatch && refreshJson?.data) {
          dispatch(setCredentials(refreshJson.data));
        }
        res = await doFetch(nextToken);
      }
    }
  }

  if (!res.ok) {
    const errJson = await res.json().catch(() => null);
    throw new Error(errJson?.message || 'Unable to generate document');
  }

  return res.text();
}
