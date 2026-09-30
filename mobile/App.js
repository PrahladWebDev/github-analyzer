import { useRef, useState } from 'react';
import {
  SafeAreaView, ScrollView, View, Text, TextInput, TouchableOpacity,
  StyleSheet, StatusBar, ActivityIndicator,
} from 'react-native';
import { analyzeUser, getAISummary, extractErrorMessage } from './src/api';
import { colors, softShadow } from './src/theme';

import GradientBackground from './src/components/GradientBackground';
import ProfileCard from './src/components/ProfileCard';
import BadgeList from './src/components/BadgeList';
import LanguageChart from './src/components/LanguageChart';
import CommitHeatmap from './src/components/CommitHeatmap';
import CommitActivityChart from './src/components/CommitActivityChart';
import PersonalityRadar from './src/components/PersonalityRadar';
import RepoInsights from './src/components/RepoInsights';
import CareerTimeline from './src/components/CareerTimeline';
import ScoreCard from './src/components/ScoreCard';
import TechEvolutionTimeline from './src/components/TechEvolutionTimeline';
import AISummary from './src/components/AISummary';
import CompareView from './src/components/CompareView';
import ShareExport from './src/components/ShareExport';
import ProgressLoader from './src/components/ProgressLoader';
import RecentSearches, { addRecentSearch } from './src/components/RecentSearches';

const SUGGESTED_USERS = ['torvalds', 'gaearon', 'sindresorhus', 'tj', 'JakeWharton'];

export default function App() {
  const [username, setUsername] = useState('');
  const [data, setData] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [error, setError] = useState(null);
  const [showCompare, setShowCompare] = useState(false);
  const [recentRefreshKey, setRecentRefreshKey] = useState(0);
  const reportRef = useRef(null);

  async function runSearch(name) {
    if (!name) return;
    setLoading(true);
    setError(null);
    setData(null);
    setSummary(null);

    try {
      const analysis = await analyzeUser(name);
      setData(analysis);
      await addRecentSearch(name);
      setRecentRefreshKey((k) => k + 1);

      setLoadingSummary(true);
      getAISummary(name).then(setSummary).catch(() => setSummary(null)).finally(() => setLoadingSummary(false));
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  function handleSearch() {
    runSearch(username.trim());
  }

  function handleRecentSelect(name) {
    setUsername(name);
    runSearch(name);
  }

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.base} />
      <GradientBackground />

      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.h1}>GitHub Analyzer</Text>
          <Text style={styles.h1sub}>Generate a developer personality report.</Text>
        </View>
        <TouchableOpacity style={styles.compareToggle} onPress={() => setShowCompare((v) => !v)}>
          <Text style={styles.compareToggleText}>{showCompare ? 'Back to analysis' : '⚔️ Compare'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {showCompare ? (
          <CompareView />
        ) : (
          <>
            <View style={styles.searchRow}>
              <TextInput
                value={username}
                onChangeText={setUsername}
                placeholder="e.g. torvalds"
                placeholderTextColor={colors.textFaint}
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.input}
                onSubmitEditing={handleSearch}
                returnKeyType="search"
              />
              <TouchableOpacity style={styles.searchBtn} onPress={handleSearch} disabled={loading}>
                {loading ? <ActivityIndicator color="#00121f" /> : <Text style={styles.searchBtnText}>Analyze</Text>}
              </TouchableOpacity>
            </View>

            {!username && !data && (
              <View style={styles.suggestRow}>
                {SUGGESTED_USERS.map((u) => (
                  <TouchableOpacity key={u} style={styles.suggestChip} onPress={() => handleRecentSelect(u)}>
                    <Text style={styles.suggestText}>{u}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <RecentSearches onSelect={handleRecentSelect} refreshKey={recentRefreshKey} />

            <ProgressLoader active={loading} label="Analyzing profile" />

            {!!error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {!!data && (
              <View style={styles.report} ref={reportRef} collapsable={false}>
                <ProfileCard profile={data.profile} stats={data.stats} />
                <ShareExport data={data} reportRef={reportRef} />
                <ScoreCard scorecard={data.scorecard} />
                <BadgeList badges={data.badges} stats={data.stats} />
                <AISummary username={data.profile.login} summary={summary} loadingSummary={loadingSummary} />
                <TechEvolutionTimeline techEvolution={data.techEvolution} />
                <CareerTimeline profile={data.profile} timeline={data.timeline} topRepos={data.topRepos} stats={data.stats} />
                <LanguageChart languages={data.languages} />
                <PersonalityRadar stats={data.stats} commitTimes={data.commitTimes} />
                <CommitHeatmap heatmap={data.heatmap} />
                <CommitActivityChart commitTimes={data.commitTimes} />
                <RepoInsights repos={data.topRepos} timeline={data.timeline} />
              </View>
            )}

            {!data && !loading && !error && (
              <View style={styles.emptyState}>
                <Text style={styles.emptyGlyph}>{'</>'}</Text>
                <Text style={styles.emptyTitle}>Read any developer's story</Text>
                <Text style={styles.emptyText}>Search a GitHub username above to get started.</Text>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.base },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8,
  },
  h1: { color: colors.text, fontSize: 28, fontWeight: '800', letterSpacing: -0.8 },
  h1sub: { color: colors.textMuted, fontSize: 13, marginTop: 3 },
  compareToggle: {
    backgroundColor: colors.panel, borderColor: colors.border, borderWidth: 1,
    borderRadius: 999, paddingVertical: 9, paddingHorizontal: 14, ...softShadow, shadowOpacity: 0.06, shadowRadius: 10,
  },
  compareToggleText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  scroll: { padding: 20, gap: 16, paddingBottom: 48 },
  searchRow: {
    flexDirection: 'row', alignItems: 'center', gap: 6, padding: 6,
    backgroundColor: colors.panel, borderColor: colors.border, borderWidth: 1,
    borderRadius: 999, ...softShadow,
  },
  input: { flex: 1, paddingHorizontal: 14, paddingVertical: 10, color: colors.text, fontSize: 15 },
  searchBtn: {
    backgroundColor: colors.accent, borderRadius: 999, minWidth: 92, paddingVertical: 12,
    paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center',
  },
  searchBtnText: { color: colors.onAccent, fontWeight: '700', fontSize: 14 },
  suggestRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  suggestChip: {
    backgroundColor: colors.panel, borderColor: colors.border, borderWidth: 1,
    borderRadius: 999, paddingVertical: 7, paddingHorizontal: 13,
  },
  suggestText: { color: colors.textMuted, fontSize: 12, fontWeight: '500' },
  report: { gap: 16, backgroundColor: colors.base, padding: 12, margin: -12 },
  errorBox: { backgroundColor: '#F8E4DD', borderColor: '#E9C2B7', borderWidth: 1, borderRadius: 16, padding: 14 },
  errorText: { color: '#9A4433', fontSize: 13, lineHeight: 19 },
  emptyState: { paddingVertical: 56, alignItems: 'center', gap: 6 },
  emptyGlyph: { color: colors.accent, fontSize: 30, fontWeight: '800', letterSpacing: -1, marginBottom: 6 },
  emptyTitle: { color: colors.text, fontSize: 17, fontWeight: '700' },
  emptyText: { color: colors.textMuted, fontSize: 13 },
});
