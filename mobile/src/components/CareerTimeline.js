import { View, Text, TouchableOpacity, Linking, StyleSheet, Platform } from 'react-native';
import { colors, card } from '../theme';

function buildMilestones({ profile, timeline, topRepos, stats }) {
  const milestones = [];

  if (profile?.createdAt) {
    milestones.push({ date: profile.createdAt, icon: '🎉', title: 'Joined GitHub', detail: `@${profile.login}` });
  }

  if (timeline?.firstRepo) {
    milestones.push({
      date: timeline.firstRepo.createdAt, icon: '📦', title: 'First public repo',
      detail: timeline.firstRepo.name, url: timeline.firstRepo.url,
    });
  }

  const firstRepoName = timeline?.firstRepo?.name;
  const dated = (topRepos || [])
    .filter((r) => r.createdAt && r.name !== firstRepoName)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  const tookOff = dated.find((r) => r.stars >= 20);
  if (tookOff) {
    milestones.push({
      date: tookOff.createdAt, icon: '🚀', title: 'Created a repo that took off',
      detail: `${tookOff.name} · ⭐ ${tookOff.stars}`, url: tookOff.url,
    });
  }

  const mostStarred = [...(topRepos || [])].sort((a, b) => b.stars - a.stars)[0];
  if (mostStarred && mostStarred.createdAt && mostStarred.name !== tookOff?.name && mostStarred.name !== firstRepoName) {
    milestones.push({
      date: mostStarred.createdAt, icon: '⭐', title: 'Created their most-starred repo',
      detail: `${mostStarred.name} · ⭐ ${mostStarred.stars}`, url: mostStarred.url,
    });
  }

  milestones.push({
    date: new Date().toISOString(), icon: '📈', title: 'Today',
    detail: `${stats?.totalRepos ?? 0} repos · ⭐ ${stats?.totalStars ?? 0} stars total`,
  });

  return milestones.filter((m) => m.date).sort((a, b) => new Date(a.date) - new Date(b.date));
}

export default function CareerTimeline({ profile, timeline, topRepos, stats }) {
  const milestones = buildMilestones({ profile, timeline, topRepos, stats });
  if (milestones.length < 2) return null;

  return (
    <View style={card}>
      <Text style={styles.heading}>🛤️ Career Timeline</Text>
      <View style={{ marginTop: 6 }}>
        {milestones.map((m, i) => (
          <View key={`${m.title}-${i}`} style={styles.item}>
            {/* Dot + vertical rail, same look as the web timeline */}
            <View style={styles.railCol}>
              <View style={styles.dot} />
              {i < milestones.length - 1 && <View style={styles.rail} />}
            </View>
            <View style={styles.content}>
              <View style={styles.titleRow}>
                <Text style={styles.year}>{new Date(m.date).getFullYear()}</Text>
                <Text style={styles.title}>{m.icon} {m.title}</Text>
              </View>
              {!!m.detail && (
                m.url ? (
                  <TouchableOpacity onPress={() => Linking.openURL(m.url)}>
                    <Text style={[styles.detail, { color: colors.accent }]}>{m.detail}</Text>
                  </TouchableOpacity>
                ) : (
                  <Text style={styles.detail}>{m.detail}</Text>
                )
              )}
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const mono = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

const styles = StyleSheet.create({
  heading: { color: colors.text, fontWeight: '700', fontSize: 16, letterSpacing: -0.2, marginBottom: 8 },
  item: { flexDirection: 'row', gap: 12 },
  railCol: { width: 12, alignItems: 'center' },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.accent, borderWidth: 2, borderColor: colors.inset, marginTop: 3 },
  rail: { flex: 1, width: 2, backgroundColor: colors.border, marginTop: 2 },
  content: { flex: 1, paddingBottom: 20 },
  titleRow: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 8, alignItems: 'baseline' },
  year: { color: colors.textFaint, fontSize: 12, fontFamily: mono },
  title: { color: colors.text, fontSize: 14, fontWeight: '600', flexShrink: 1 },
  detail: { color: colors.textMuted, fontSize: 12, lineHeight: 18, marginTop: 3 },
});
