import { useState } from 'react';
import { getAIRoast } from '../api';
import { SectionTitle } from './Icon';

export default function AISummary({ username, summary, loadingSummary }) {
  const [roast, setRoast] = useState(null);
  const [loadingRoast, setLoadingRoast] = useState(false);
  const [error, setError] = useState(null);

  async function handleRoast() {
    setLoadingRoast(true);
    setError(null);
    try {
      const text = await getAIRoast(username);
      setRoast(text);
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not generate a roast right now.');
    } finally {
      setLoadingRoast(false);
    }
  }

  return (
    <div className="card h-full">
      <SectionTitle icon="ai">AI summary</SectionTitle>
      {loadingSummary && <div className="space-y-2" aria-label="Generating summary"><div className="skeleton h-3 w-full" /><div className="skeleton h-3 w-11/12" /><div className="skeleton h-3 w-4/5" /></div>}
      {!loadingSummary && summary && (
        <p className="text-gray-300 text-sm whitespace-pre-line leading-relaxed">{summary}</p>
      )}
      {!loadingSummary && !summary && (
        <p className="text-gray-500 text-sm">Summary unavailable — check the Gemini API key in the backend .env.</p>
      )}

      <div className="mt-4 pt-4 border-t border-border">
        <button
          onClick={handleRoast}
          disabled={loadingRoast}
          className="btn-soft disabled:opacity-50"
        >
          {loadingRoast ? 'Roasting…' : 'Roast this profile (just for fun)'}
        </button>
        {roast && <p className="text-gray-300 text-sm mt-3 italic">"{roast}"</p>}
        {error && <p className="text-danger text-sm mt-2">{error}</p>}
      </div>
    </div>
  );
}
