import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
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
  // Web shows each badge's `detail` as a hover tooltip. There is no hover on
  // phones, so tapping a badge reveals the same text underneath instead.
  const [selected, setSelected] = useState(null);
  const active = badges.find((b) => b.name === selected);

  return (
    <View style={card}>
      <Text style={styles.heading}>🔥 Coding Personality</Text>
      <View style={styles.badgeRow}>
        {badges.map((b) => (
          <TouchableOpacity
            key={b.name}
            activeOpacity={0.7}
            style={[styles.badge, selected === b.name && styles.badgeActive]}
            onPress={() => setSelected((s) => (s === b.name ? null : b.name))}
          >
            <Text style={styles.badgeText}>{b.icon} {b.name}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {!!active?.detail && (
        <View style={styles.detailBox}>
          <Text style={styles.detailText}>{active.detail}</Text>
        </View>
      )}
      <View style={styles.miniGrid}>
        <MiniStat label="Documentation Score" value={stats.documentationGrade} />
        <MiniStat label="Open Source Score" value={`${stats.openSourceScore}/100`} />
        <MiniStat label="Bug Fix Ratio" value={stats.bugFixRatio != null ? `${stats.bugFixRatio}%` : 'n/a'} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { color: colors.text, fontWeight: '700', fontSize: 16, letterSpacing: -0.2, marginBottom: 12 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  badge: {
    backgroundColor: colors.inset, borderColor: colors.border, borderWidth: 1,
    borderRadius: 999, paddingVertical: 7, paddingHorizontal: 13,
  },
  badgeActive: { borderColor: colors.accent },
  badgeText: { color: colors.text, fontSize: 13 },
  detailBox: {
    backgroundColor: colors.inset, borderRadius: 14, padding: 12, marginBottom: 14,
    borderWidth: 1, borderColor: colors.border,
  },
  detailText: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
  // Two per row like the web's grid-cols-2; the third fills the last row.
  miniGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  mini: {
    backgroundColor: colors.inset, borderColor: colors.border, borderWidth: 1,
    borderRadius: 16, paddingVertical: 12, paddingHorizontal: 10,
    flexBasis: '47%', flexGrow: 1, alignItems: 'center',
  },
  miniValue: { color: colors.accent, fontWeight: '800', fontSize: 17 },
  miniLabel: { color: colors.textFaint, fontSize: 11, marginTop: 3, textAlign: 'center' },
});
