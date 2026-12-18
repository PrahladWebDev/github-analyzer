import axios from 'axios';
import { getToken, setToken } from './auth';

const client = axios.create({ baseURL: '/api' });

client.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers['X-GitHub-Token'] = token;
  return config;
});

// The backend flags a token GitHub no longer accepts; sign the visitor out.
function dropInvalidToken(res) {
  if (res?.headers?.['x-github-token-invalid'] === '1' && getToken()) setToken(null);
}
client.interceptors.response.use(
  (res) => {
    dropInvalidToken(res);
    return res;
  },
  (err) => {
    dropInvalidToken(err.response);
    return Promise.reject(err);
  }
);

export async function analyzeUser(username, { deep = false } = {}) {
  const { data } = await client.get(`/github/analyze/${username}`, { params: { deep } });
  return data;
}

export async function compareUsers(userA, userB) {
  const { data } = await client.get(`/github/compare/${userA}/${userB}`);
  return data;
}

export async function getRepoCheckup(owner, repo) {
  const { data } = await client.get(`/github/repo/${owner}/${encodeURIComponent(repo)}/checkup`);
  return data;
}

export async function analyzeOrg(org) {
  const { data } = await client.get(`/github/org/${org}`);
  return data;
}

export async function analyzeBatch(users) {
  const { data } = await client.get('/github/batch', { params: { users: users.join(',') } });
  return data.rows;
}

export async function getAISummary(username) {
  const { data } = await client.get(`/ai/summary/${username}`);
  return data.summary;
}

export async function getAIRoast(username) {
  const { data } = await client.get(`/ai/roast/${username}`);
  return data.roast;
}

export async function getCompareVerdict(userA, userB) {
  const { data } = await client.get(`/ai/compare-verdict/${userA}/${userB}`);
  return data.verdict;
}

export async function getAuthConfig() {
  const { data } = await client.get('/auth/config');
  return data;
}

export async function getMe() {
  const { data } = await client.get('/auth/me');
  return data;
}

export async function logout() {
  try {
    await client.post('/auth/logout');
  } catch {
    /* sign out locally regardless */
  }
  setToken(null);
}

export function extractErrorMessage(err) {
  return err?.response?.data?.error || err.message || 'Something went wrong';
}
