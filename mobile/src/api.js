import axios from 'axios';

// IMPORTANT: the web app used a relative '/api' path because Vite proxied it
// to the backend during dev and both were on the same domain in prod. A
// mobile app has no "same origin" to piggyback on, so this MUST be a full,
// public URL to wherever you deploy the existing `backend/` folder
// (e.g. your VPS, same as your other apps: https://api.yourdomain.com).
const BASE_URL = 'https://ghanalyzer.prahladsingh.in';

// The web app is served from the same domain as the API, so profile share links use it too.
export const WEB_BASE_URL = BASE_URL;

const client = axios.create({ baseURL: BASE_URL, timeout: 20000 });

export async function analyzeUser(username, { deep = false } = {}) {
  const { data } = await client.get(`/api/github/analyze/${username}`, { params: { deep } });
  return data;
}

export async function compareUsers(userA, userB) {
  const { data } = await client.get(`/api/github/compare/${userA}/${userB}`);
  return data;
}

export async function getAISummary(username) {
  const { data } = await client.get(`/api/ai/summary/${username}`);
  return data.summary;
}

export async function getAIRoast(username) {
  const { data } = await client.get(`/api/ai/roast/${username}`);
  return data.roast;
}

export async function getCompareVerdict(userA, userB) {
  const { data } = await client.get(`/api/ai/compare-verdict/${userA}/${userB}`);
  return data.verdict;
}

export function extractErrorMessage(err) {
  return err?.response?.data?.error || err.message || 'Something went wrong';
}
