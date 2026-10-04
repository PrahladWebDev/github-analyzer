import { View, Text, StyleSheet } from 'react-native';
import { colors, card } from '../theme';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
// Label every 6th hour (0, 6, 12, 18) plus 23 so the axis is readable at phone width.
const HOUR_LABELS = Array.from({ length: 24 }, (_, i) => (i % 6 === 0 || i === 23 ? String(i) : ''));

function MiniBars({ values, labels, color, barHeight = 90 }) {
  const max = Math.max(1, ...values);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: barHeight, gap: 2 }}>
      {values.map((v, i) => (
        <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
          <View
            style={{
              width: '100%',
              height: Math.max(2, (v / max) * (barHeight - 16)),
              backgroundColor: color,
              borderRadius: 4,
            }}
          />
          {labels && (
            // Fixed-width label so 2-digit hours / 3-letter days don't get truncated by a narrow bar.
            <Text style={styles.tinyLabel}>{labels[i]}</Text>
          )}
        </View>
      ))}
    </View>
  );
}

export default function CommitActivityChart({ commitTimes }) {
  if (!commitTimes || commitTimes.totalSampledPushes === 0) {
    return (
      <View style={card}>
        <Text style={styles.heading}>⏱️ Commit Rhythm</Text>
        <Text style={styles.muted}>Not enough sampled push activity to chart a rhythm yet.</Text>
      </View>
    );
  }

  const { hourBuckets, dayBuckets, nightOwlRatio, earlyBirdRatio, weekendRatio } = commitTimes;

  return (
    <View style={card}>
      <Text style={styles.heading}>⏱️ Commit Rhythm</Text>
      <Text style={styles.subnote}>
        Based on sampled recent push events · {nightOwlRatio}% night owl · {earlyBirdRatio}% early bird · {weekendRatio}% weekend
      </Text>

      <Text style={styles.sectionLabel}>By hour of day (UTC)</Text>
      <MiniBars values={hourBuckets} labels={HOUR_LABELS} color={colors.green2} barHeight={92} />

      <Text style={[styles.sectionLabel, { marginTop: 20 }]}>By day of week</Text>
      <MiniBars values={dayBuckets} labels={DAY_LABELS} color={colors.accent} barHeight={104} />
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { color: colors.text, fontWeight: '700', fontSize: 16, letterSpacing: -0.2 },
  muted: { color: colors.textMuted, fontSize: 13, marginTop: 6 },
  subnote: { color: colors.textFaint, fontSize: 11, lineHeight: 16, marginTop: 4, marginBottom: 16 },
  sectionLabel: { color: colors.textMuted, fontSize: 12, marginBottom: 10 },
  tinyLabel: { color: colors.textFaint, fontSize: 10, marginTop: 4, width: 28, textAlign: 'center' },
});
