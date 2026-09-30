import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { getAIRoast, extractErrorMessage } from '../api';
import { colors, card } from '../theme';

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
      setError(extractErrorMessage(err) || 'Could not generate a roast right now.');
    } finally {
      setLoadingRoast(false);
    }
  }

  return (
    <View style={card}>
      <Text style={styles.heading}>🤖 AI Personality Summary</Text>
      {loadingSummary && <Text style={styles.muted}>Generating summary…</Text>}
      {!loadingSummary && !!summary && <Text style={styles.body}>{summary}</Text>}
      {!loadingSummary && !summary && (
        <Text style={styles.muted}>Summary unavailable — check the Gemini API key in the backend .env.</Text>
      )}

      <View style={styles.roastSection}>
        <TouchableOpacity style={styles.roastBtn} onPress={handleRoast} disabled={loadingRoast}>
          <Text style={styles.roastBtnText}>
            {loadingRoast ? 'Roasting…' : '🔥 Generate a light-hearted AI roast (optional)'}
          </Text>
        </TouchableOpacity>
        {!!roast && <Text style={styles.roastText}>"{roast}"</Text>}
        {!!error && <Text style={styles.error}>{error}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { color: colors.text, fontWeight: '700', fontSize: 16, letterSpacing: -0.2, marginBottom: 10 },
  muted: { color: colors.textMuted, fontSize: 13 },
  body: { color: colors.text, fontSize: 14, lineHeight: 22 },
  roastSection: { marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.border },
  roastBtn: {
    backgroundColor: colors.inset, borderColor: colors.border, borderWidth: 1,
    borderRadius: 999, paddingVertical: 9, paddingHorizontal: 14, alignSelf: 'flex-start',
  },
  roastBtnText: { color: colors.text, fontSize: 13 },
  roastText: { color: colors.text, fontSize: 14, lineHeight: 21, fontStyle: 'italic', marginTop: 10 },
  error: { color: colors.red, fontSize: 13, marginTop: 8 },
});
