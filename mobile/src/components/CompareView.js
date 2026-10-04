import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { compareUsers, getCompareVerdict, extractErrorMessage } from '../api';
import { colors, card } from '../theme';
import ProgressLoader from './ProgressLoader';

const COMPARE_STEPS = [
  'Connecting to GitHub…',
  'Extracting data for both profiles…',
  'Crunching commit history…',
  'Scoring both scorecards…',
  'Deciding a winner…',
  'Wrapping things up…',
];

const ROWS = [
  { label: 'Overall Score', get: (d) => `${d.scorecard?.overall ?? 'n/a'}/100`, winner: (d) => d.scorecard?.overall ?? 0 },
  { label: 'Archetype', get: (d) => `${d.scorecard?.archetype?.icon || ''} ${d.scorecard?.archetype?.name || 'n/a'}` },
  { label: 'Contributions', hint: 'Sampled recent pushes (last ~90 days of public activity)', get: (d) => d.commitTimes.totalSampledPushes, winner: (d) => d.commitTimes.totalSampledPushes },
  { label: 'Repositories', get: (d) => d.stats.totalRepos, winner: (d) => d.stats.totalRepos },
  { label: 'Languages', get: (d) => d.languages.length, winner: (d) => d.languages.length },
  { label: 'Stars', get: (d) => d.stats.totalStars, winner: (d) => d.stats.totalStars },
  { label: 'Followers', get: (d) => d.profile.followers, winner: (d) => d.profile.followers },
  { label: '🧠 Code Quality', get: (d) => scoreOf(d, 'codeQuality'), winner: (d) => scoreOf(d, 'codeQuality') },
  { label: '🔥 Consistency', get: (d) => scoreOf(d, 'consistency'), winner: (d) => scoreOf(d, 'consistency') },
  { label: '📚 Learning', get: (d) => scoreOf(d, 'learning'), winner: (d) => scoreOf(d, 'learning') },
  { label: '🤝 Collaboration', get: (d) => scoreOf(d, 'collaboration'), winner: (d) => scoreOf(d, 'collaboration') },
  { label: '🚀 Activity', get: (d) => scoreOf(d, 'activity'), winner: (d) => scoreOf(d, 'activity') },
  { label: '🛠️ Complexity', get: (d) => scoreOf(d, 'complexity'), winner: (d) => scoreOf(d, 'complexity') },
];

function scoreOf(data, key) {
  return data.scorecard?.categories?.find((c) => c.key === key)?.score ?? 0;
}

export default function CompareView() {
  const [userA, setUserA] = useState('');
  const [userB, setUserB] = useState('');
  const [result, setResult] = useState(null);
  const [verdict, setVerdict] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleCompare() {
    if (!userA || !userB) return;
    setLoading(true);
    setError(null);
    setResult(null);
    setVerdict(null);
    try {
      const data = await compareUsers(userA.trim(), userB.trim());
      setResult(data);
      getCompareVerdict(userA.trim(), userB.trim()).then(setVerdict).catch(() => setVerdict(null));
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  const overallA = result?.a?.scorecard?.overall ?? 0;
  const overallB = result?.b?.scorecard?.overall ?? 0;
  const isTie = result ? overallA === overallB : false;
  const aIsWinner = result ? overallA > overallB : false;
  const bIsWinner = result ? overallB > overallA : false;

  return (
    <View style={card}>
      <Text style={styles.heading}>⚔️ Compare Developers</Text>
      <View style={styles.formCol}>
        <TextInput
          value={userA} onChangeText={setUserA} placeholder="username-a"
          placeholderTextColor={colors.textFaint} style={styles.input}
          autoCapitalize="none" autoCorrect={false} returnKeyType="next"
        />
        <Text style={styles.vs}>vs</Text>
        <TextInput
          value={userB} onChangeText={setUserB} placeholder="username-b"
          placeholderTextColor={colors.textFaint} style={styles.input}
          autoCapitalize="none" autoCorrect={false} returnKeyType="go"
          onSubmitEditing={handleCompare}
        />
      </View>
      <TouchableOpacity style={styles.compareBtn} onPress={handleCompare} disabled={loading}>
        <Text style={styles.compareBtnText}>{loading ? 'Comparing…' : 'Compare'}</Text>
      </TouchableOpacity>

      <ProgressLoader active={loading} label="Comparing profiles" steps={COMPARE_STEPS} />
      {!!error && <Text style={styles.error}>{error}</Text>}

      {!!result && (
        <View style={{ marginTop: 16 }}>
          <View style={styles.avatarRow}>
            <View style={styles.avatarCol}>
              <Image source={{ uri: result.a.profile.avatarUrl }} style={styles.avatar} />
              <Text style={styles.avatarLabel}>@{result.a.profile.login}</Text>
              {!isTie && (
                <Text style={[styles.stamp, aIsWinner ? styles.winner : styles.loser]}>
                  {aIsWinner ? 'Winner' : 'Runner-up'}
                </Text>
              )}
            </View>
            <View style={styles.avatarCol}>
              <Image source={{ uri: result.b.profile.avatarUrl }} style={styles.avatar} />
              <Text style={styles.avatarLabel}>@{result.b.profile.login}</Text>
              {!isTie && (
                <Text style={[styles.stamp, bIsWinner ? styles.winner : styles.loser]}>
                  {bIsWinner ? 'Winner' : 'Runner-up'}
                </Text>
              )}
            </View>
          </View>

          <View style={styles.table}>
            <View style={styles.tableHead}>
              <Text style={[styles.rowLabel, styles.headText]}>Category</Text>
              <Text style={[styles.rowVal, styles.headText]} numberOfLines={1}>@{result.a.profile.login}</Text>
              <Text style={[styles.rowVal, styles.headText]} numberOfLines={1}>@{result.b.profile.login}</Text>
            </View>
            {ROWS.map((row) => {
              const valA = row.get(result.a);
              const valB = row.get(result.b);
              const numA = row.winner ? row.winner(result.a) : null;
              const numB = row.winner ? row.winner(result.b) : null;
              const aWins = row.winner && numA > numB;
              const bWins = row.winner && numB > numA;
              return (
                <View key={row.label} style={styles.tableRow}>
                  <Text style={styles.rowLabel}>{row.label}</Text>
                  <Text style={[styles.rowVal, aWins && styles.rowValWin]}>{String(valA)}</Text>
                  <Text style={[styles.rowVal, bWins && styles.rowValWin]}>{String(valB)}</Text>
                </View>
              );
            })}
          </View>

          <Text style={styles.hintNote}>Contributions = sampled recent pushes (last ~90 days of public activity).</Text>

          {!!verdict && <Text style={styles.verdict}>🤖 {verdict}</Text>}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { color: colors.text, fontWeight: '700', fontSize: 16, letterSpacing: -0.2, marginBottom: 10 },
  formCol: { gap: 8, marginBottom: 10 },
  input: {
    backgroundColor: colors.inset, borderColor: colors.border, borderWidth: 1,
    borderRadius: 999, paddingHorizontal: 16, paddingVertical: 12, color: colors.text, fontSize: 15,
  },
  vs: { color: colors.textFaint, fontSize: 13, textAlign: 'center' },
  compareBtn: { backgroundColor: colors.accent, borderRadius: 999, paddingVertical: 12, alignItems: 'center' },
  compareBtnText: { color: colors.onAccent, fontWeight: '700', fontSize: 13 },
  error: { color: colors.red, fontSize: 13, marginTop: 8 },
  avatarRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 14 },
  avatarCol: { alignItems: 'center', gap: 4, maxWidth: '45%' },
  avatar: { width: 60, height: 60, borderRadius: 30, borderWidth: 3, borderColor: colors.inset },
  avatarLabel: { color: colors.textMuted, fontSize: 11 },
  stamp: { fontSize: 11, fontWeight: '700', marginTop: 2, paddingVertical: 3, paddingHorizontal: 10, borderRadius: 999, overflow: 'hidden' },
  winner: { color: colors.accent, backgroundColor: '#E3ECD6' },
  loser: { color: colors.textMuted, backgroundColor: colors.inset },
  table: { borderTopWidth: 1, borderTopColor: colors.border },
  tableHead: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 6 },
  headText: { color: colors.textFaint, fontWeight: '600' },
  tableRow: {
    flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 10, gap: 6,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  rowLabel: { flex: 1.3, color: colors.textMuted, fontSize: 12, lineHeight: 17 },
  rowVal: { flex: 1, color: colors.text, fontSize: 12, lineHeight: 17 },
  rowValWin: { color: colors.accent2, fontWeight: '700' },
  hintNote: { color: colors.textFaint, fontSize: 11, lineHeight: 16, marginTop: 10 },
  verdict: {
    color: colors.text, fontSize: 13, lineHeight: 20, fontStyle: 'italic', marginTop: 14,
    paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.border,
  },
});
