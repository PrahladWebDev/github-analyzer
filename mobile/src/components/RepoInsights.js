import { View, Text, TouchableOpacity, Linking, StyleSheet } from 'react-native';
import { colors, card } from '../theme';

const DAY_MS = 1000 * 60 * 60 * 24;

function getRepoTags(repo) {
  const tags = [];
  const daysSinceUpdate = (Date.now() - new Date(repo.updatedAt).getTime()) / DAY_MS;

  if (repo.description && repo.description.trim().length > 40) tags.push({ icon: '📖', label: 'Well documented' });
  if (repo.stars >= 100) tags.push({ icon: '🚀', label: 'Popular' });
  else if (repo.stars >= 20) tags.push({ icon: '⭐', label: 'Gaining traction' });
  if (daysSinceUpdate <= 30) tags.push({ icon: '⚡', label: 'Actively maintained' });
  else if (daysSinceUpdate >= 365) tags.push({ icon: '🕸️', label: 'Stale' });
  if (repo.forks > 0 && repo.forks >= repo.stars && repo.stars > 0) tags.push({ icon: '🍴', label: 'Fork magnet' });

  return tags;
}

function healthColor(score) {
  if (score >= 80) return colors.accent2;
  if (score >= 60) return colors.cyan;
  if (score >= 40) return colors.yellow;
  return colors.red;
}

function HealthBadge({ health }) {
  if (!health) return null;
  return (
    <View style={[styles.healthBadge, { borderColor: healthColor(health.score) }]}>
      <Text style={[styles.healthText, { color: healthColor(health.score) }]}>Health {health.score}/100</Text>
    </View>
  );
}

export default function RepoInsights({ repos, timeline }) {
  return (
    <View style={card}>
      <Text style={styles.heading}>⭐ Top Repositories</Text>
      <View style={{ gap: 12 }}>
        {repos.map((r) => {
          const tags = getRepoTags(r);
          const contributors = r.health?.contributors;
          const releases = r.health?.releases;
          return (
            <TouchableOpacity key={r.fullName} activeOpacity={0.75} style={styles.repoCard} onPress={() => Linking.openURL(r.url)}>
              {/* Name gets its own full-width line so long names wrap instead of
                  colliding with the language / health badges. */}
              <Text style={styles.repoName}>{r.name}</Text>
              <View style={styles.repoBadges}>
                {!!r.language && <Text style={styles.repoLang}>{r.language}</Text>}
                <HealthBadge health={r.health} />
              </View>
              {!!r.description && <Text style={styles.repoDesc}>{r.description}</Text>}
              <View style={styles.metaRow}>
                <Text style={styles.meta}>⭐ {r.stars}</Text>
                <Text style={styles.meta}>🍴 {r.forks}</Text>
                {!!r.health && (
                  <Text style={styles.meta}>👥 {contributors ?? '?'} contributor{contributors === 1 ? '' : 's'}</Text>
                )}
                {!!r.health && (
                  <Text style={styles.meta}>🏷️ {releases} release{releases === 1 ? '' : 's'}</Text>
                )}
                <Text style={styles.meta}>Updated {new Date(r.updatedAt).toLocaleDateString()}</Text>
              </View>
              {tags.length > 0 && (
                <View style={styles.tagRow}>
                  {tags.map((t) => (
                    <View key={t.label} style={styles.tag}>
                      <Text style={styles.tagText}>{t.icon} {t.label}</Text>
                    </View>
                  ))}
                </View>
              )}
            </TouchableOpacity>
          );
        })}
        {repos.length === 0 && <Text style={styles.muted}>No public repositories found.</Text>}
      </View>
      {!!timeline?.firstRepo && (
        <Text style={styles.firstRepo}>
          First repo:{' '}
          <Text style={styles.firstRepoLink} onPress={() => Linking.openURL(timeline.firstRepo.url)}>
            {timeline.firstRepo.name}
          </Text>{' '}
          ({new Date(timeline.firstRepo.createdAt).toLocaleDateString()})
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { color: colors.text, fontWeight: '700', fontSize: 16, letterSpacing: -0.2, marginBottom: 12 },
  muted: { color: colors.textMuted, fontSize: 13 },
  repoCard: { backgroundColor: colors.inset, borderColor: colors.border, borderWidth: 1, borderRadius: 16, padding: 14 },
  repoName: { color: colors.text, fontWeight: '700', fontSize: 15, lineHeight: 21 },
  repoBadges: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 6 },
  repoLang: { color: colors.textMuted, fontSize: 12 },
  healthBadge: { borderWidth: 1, borderRadius: 999, paddingVertical: 2, paddingHorizontal: 8 },
  healthText: { fontSize: 11, fontWeight: '700' },
  repoDesc: { color: colors.textMuted, fontSize: 13, lineHeight: 19, marginTop: 8 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4, marginTop: 10 },
  meta: { color: colors.textFaint, fontSize: 12 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  tag: { backgroundColor: colors.panel, borderColor: colors.border, borderWidth: 1, borderRadius: 999, paddingVertical: 3, paddingHorizontal: 9 },
  tagText: { color: colors.textMuted, fontSize: 11 },
  firstRepo: { color: colors.textFaint, fontSize: 12, marginTop: 16 },
  firstRepoLink: { color: colors.accent, fontWeight: '600' },
});
