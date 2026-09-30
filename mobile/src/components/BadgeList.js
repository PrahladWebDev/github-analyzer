import { View, Text, StyleSheet } from 'react-native';
import { colors, card } from '../theme';

function MiniStat({ label, value }) {
  return (
    <View style={styles.mini}>
      <Text style={styles.miniValue}>{value}</Text>
      <Text style={styles.miniLabel}>{label}</Text>
    </View>
  );
}

export default function BadgeList({ badges, stats }) {
  return (
    <View style={card}>
      <Text style={styles.heading}>🔥 Coding Personality</Text>
      <View style={styles.badgeRow}>
        {badges.map((b) => (
          <View key={b.name} style={styles.badge}>
            <Text style={styles.badgeText}>{b.icon} {b.name}</Text>
          </View>
        ))}
      </View>
      <View style={styles.miniGrid}>
        <MiniStat label="Documentation Score" value={stats.documentationGrade} />
        <MiniStat label="Open Source Score" value={`${stats.openSourceScore}/100`} />
        <MiniStat label="Bug Fix Ratio" value={stats.bugFixRatio != null ? `${stats.bugFixRatio}%` : 'n/a'} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { color: colors.text, fontWeight: '700', fontSize: 16, letterSpacing: -0.2, marginBottom: 10 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  badge: {
    backgroundColor: colors.inset, borderColor: colors.border, borderWidth: 1,
    borderRadius: 999, paddingVertical: 7, paddingHorizontal: 13,
  },
  badgeText: { color: colors.text, fontSize: 13 },
  miniGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  mini: {
    backgroundColor: colors.inset, borderColor: colors.border, borderWidth: 1,
    borderRadius: 14, paddingVertical: 10, paddingHorizontal: 10, minWidth: '30%', flexGrow: 1, alignItems: 'center',
  },
  miniValue: { color: colors.accent, fontWeight: '800', fontSize: 16 },
  miniLabel: { color: colors.textFaint, fontSize: 10, marginTop: 2, textAlign: 'center' },
});
