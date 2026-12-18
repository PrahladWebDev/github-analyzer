// "Sign in with GitHub": the token lives only in this browser (localStorage)
// and is sent to our own backend in the X-GitHub-Token header.
const KEY = 'gpa:gh-token';
export const AUTH_EVENT = 'gpa-auth-change';

export function getToken() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(KEY, token);
    else localStorage.removeItem(KEY);
  } catch {
    /* storage blocked — sign-in just won't persist */
  }
  window.dispatchEvent(new Event(AUTH_EVENT));
}

// After the OAuth redirect the token arrives in the URL fragment. Save it and
// clean the address bar so it is never copied or shared by accident.
export function captureTokenFromUrl() {
  const hash = window.location.hash || '';
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const token = params.get('gh_token');
  const error = params.get('auth_error');
  if (token || error) {
    if (token) setToken(token);
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
  }
  return { token, error };
}

export function loginUrl() {
  return `/api/auth/github/login?next=${encodeURIComponent(window.location.pathname)}`;
}
